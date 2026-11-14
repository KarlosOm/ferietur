"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { configured, demo, supabase } from "@/lib/supabase";
import { useRows } from "@/lib/useRows";
import type { Profile, Settings } from "@/lib/types";
import { AppContext, type AppState } from "./AppContext";
import { ErrorNote } from "./ui";
import { Icon, type IconName } from "./icons";
import PartyPicker, { type PartyValue } from "./PartyPicker";
import { countHeads } from "@/lib/party";

const CODE_KEY = "italia-invitasjonskode";

/** Invitasjonskoden fra lenken (?kode=…). Huskes lokalt, i tilfelle e-postlenken åpnes uten koden i adressen. */
function pendingCode(): string | null {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("kode");
    if (fromUrl) {
      localStorage.setItem(CODE_KEY, fromUrl);
      return fromUrl;
    }
    return localStorage.getItem(CODE_KEY);
  } catch {
    return null;
  }
}

function clearCode() {
  try {
    localStorage.removeItem(CODE_KEY);
    if (new URLSearchParams(window.location.search).has("kode")) window.history.replaceState(null, "", window.location.pathname);
  } catch {
    // ignorer
  }
}

type Gate =
  | { state: "loading" }
  | { state: "signed-out" }
  | { state: "not-invited"; email: string; hadCode: boolean }
  | { state: "error"; message: string }
  | { state: "ready"; userId: string; email: string; isOrganizer: boolean; previousVisit: string };

export default function Shell({ children }: { children: ReactNode }) {
  const [gate, setGate] = useState<Gate>({ state: "loading" });
  const currentUser = useRef<string | null>(null);

  const enter = useCallback(async (userId: string, email: string) => {
    if (currentUser.current === userId) return;
    currentUser.current = userId;
    const [{ data: member, error: e1 }, { data: organizer }] = await Promise.all([
      supabase.rpc("is_member"),
      supabase.rpc("is_organizer"),
    ]);
    if (e1) {
      currentUser.current = null;
      setGate({ state: "error", message: e1.message });
      return;
    }
    if (!member) {
      // Kom brukeren via invitasjonslenken? Da legges e-posten til som deltager.
      const code = pendingCode();
      const { data: joined } = code ? await supabase.rpc("join_with_code", { p_code: code }) : { data: false };
      if (joined !== true) {
        setGate({ state: "not-invited", email, hadCode: Boolean(code) });
        return;
      }
    }
    clearCode();
    const { data: existing } = await supabase.from("profiles").select("last_seen").eq("id", userId).maybeSingle();
    const now = new Date().toISOString();
    let previousVisit = now;
    if (existing) {
      previousVisit = existing.last_seen;
      await supabase.from("profiles").update({ last_seen: now }).eq("id", userId);
    } else {
      const { error } = await supabase.from("profiles").insert({ id: userId, email: email.toLowerCase() });
      if (error) {
        currentUser.current = null;
        setGate({ state: "error", message: error.message });
        return;
      }
    }
    setGate({ state: "ready", userId, email, isOrganizer: Boolean(organizer), previousVisit });
  }, []);

  useEffect(() => {
    if (!configured) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      // Supabase-kall må ikke gjøres direkte inne i denne callbacken (kan låse), derfor setTimeout.
      setTimeout(() => {
        if (session?.user) enter(session.user.id, session.user.email ?? "");
        else {
          currentUser.current = null;
          setGate({ state: "signed-out" });
        }
      }, 0);
    });
    return () => data.subscription.unsubscribe();
  }, [enter]);

  if (!configured) return <SetupNeeded />;
  if (gate.state === "loading") return <Centered><Loading /></Centered>;
  if (gate.state === "signed-out") return <Login />;
  if (gate.state === "error")
    return (
      <Centered>
        <p className="mb-3">Noe gikk galt: {gate.message}</p>
        <button className="btn" onClick={() => location.reload()}>
          Prøv igjen
        </button>
      </Centered>
    );
  if (gate.state === "not-invited")
    return (
      <Centered>
        <h1 className="mb-3 text-4xl">Ikke invitert ennå</h1>
        <p className="mb-4 text-muted">
          {gate.hadCode
            ? `Invitasjonslenken du brukte er ikke gyldig lenger, så ${gate.email} ble ikke lagt til. Be arrangøren om en ny lenke.`
            : `${gate.email} står ikke på deltagerlisten. Be arrangøren legge deg til eller sende deg invitasjonslenken, og logg så inn på nytt.`}
        </p>
        <button className="btn" onClick={() => supabase.auth.signOut()}>
          Logg ut
        </button>
      </Centered>
    );
  return (
    <Loaded userId={gate.userId} isOrganizer={gate.isOrganizer} previousVisit={gate.previousVisit}>
      {children}
    </Loaded>
  );
}

function Loaded({
  userId,
  isOrganizer,
  previousVisit,
  children,
}: {
  userId: string;
  isOrganizer: boolean;
  previousVisit: string;
  children: ReactNode;
}) {
  const profiles = useRows<Profile>("profiles", "name");
  const settings = useRows<Settings>("trip_settings");

  const value = useMemo<AppState | null>(() => {
    const profile = profiles.rows.find((p) => p.id === userId);
    const s = settings.rows[0];
    if (!profile || !s) return null;
    const names = new Map(profiles.rows.map((p) => [p.id, p.name || p.email.split("@")[0]]));
    return {
      userId,
      profile,
      profiles: profiles.rows,
      settings: s,
      isOrganizer,
      previousVisit,
      nameOf: (id) => (id && names.get(id)) || "Noen",
      headcount: countHeads(profiles.rows),
    };
  }, [profiles.rows, settings.rows, userId, isOrganizer, previousVisit]);

  if (profiles.error || settings.error)
    return <Centered>Kunne ikke hente data: {profiles.error || settings.error}</Centered>;
  if (!value) return <Centered><Loading /></Centered>;
  if (!value.profile.name.trim()) return <Welcome profile={value.profile} profiles={value.profiles} onDone={profiles.reload} />;

  return (
    <AppContext.Provider value={value}>
      {demo && (
        <p className="bg-ink px-4 py-1.5 text-center text-[11px] tracking-[0.08em] text-paper/80">
          Demomodus – eksempeldata som bare lagres i denne nettleseren. «Logg ut» under Min profil nullstiller.
        </p>
      )}
      <Nav isOrganizer={isOrganizer} />
      <main className="mx-auto w-full max-w-5xl px-4 pt-8 pb-32 md:px-6 md:pt-12 md:pb-20">{children}</main>
    </AppContext.Provider>
  );
}

function Loading() {
  return <p className="font-serif text-2xl text-muted italic">Et øyeblikk …</p>;
}

/** Felles ramme for innlogging og velkomst: rolig, luftig, med navnetrekk øverst. */
function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <Wordmark className="mb-10" />
      {children}
      <p className="mt-10 text-[11px] tracking-[0.2em] text-muted uppercase">Privat · kun for inviterte</p>
    </div>
  );
}

function Wordmark({ className = "" }: { className?: string }) {
  return (
    <div className={`text-center ${className}`}>
      <p className="text-[10px] tracking-[0.35em] text-terra uppercase">Ferieturen til</p>
      <p className="mt-1 font-serif text-4xl leading-none italic">Italia</p>
    </div>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md text-center">{children}</div>
    </div>
  );
}

function SetupNeeded() {
  return (
    <Centered>
      <h1 className="mb-3 text-4xl">Nesten klar</h1>
      <p className="text-muted">
        Nettsiden mangler kobling til databasen. Følg stegene i <code>OPPSETT.md</code> og fyll ut{" "}
        <code>.env.local</code>, og start siden på nytt.
      </p>
    </Centered>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invited, setInvited] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leser adressen etter montering (finnes ikke på serveren)
    setInvited(Boolean(pendingCode()));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    // Koden følger med tilbake fra e-postlenken, også om den åpnes i en annen nettleser enn denne.
    const code = pendingCode();
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: window.location.origin + (code ? `/?kode=${encodeURIComponent(code)}` : "") },
    });
    setBusy(false);
    if (error) setError("Kunne ikke sende lenken: " + error.message);
    else setSent(true);
  }

  return (
    <Stage>
      <div className="card w-full max-w-sm p-7 md:p-9">
        <h1 className="text-4xl leading-tight">Velkommen</h1>
        <p className="mt-2 mb-6 text-[15px] leading-relaxed text-muted">Felles planlegging av turen – datoer, feriehus og alt det andre.</p>
        {invited && !sent && (
          <p className="mb-5 border-l-2 border-olive bg-olive/[0.07] px-4 py-2.5 text-sm text-olive">
            Du er invitert. Skriv inn e-posten din, så får du en lenke som logger deg inn.
          </p>
        )}
        {sent ? (
          <div>
            <p className="font-serif text-2xl">Sjekk e-posten din</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Vi har sendt en innloggingslenke til {email}. Åpne den på denne enheten, så er du inne.
            </p>
            <button className="btn mt-6" onClick={() => setSent(false)}>
              Bruk en annen e-post
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label" htmlFor="email">
                E-postadresse
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                className="input"
                placeholder="deg@eksempel.no"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <ErrorNote message={error} />
            <button className="btn btn-primary w-full" disabled={busy}>
              {busy ? "Sender …" : "Send meg innloggingslenke"}
            </button>
            <p className="text-center text-xs text-muted">Ingen passord – bare en lenke på e-post.</p>
          </form>
        )}
      </div>
    </Stage>
  );
}

function Welcome({ profile, profiles, onDone }: { profile: Profile; profiles: Profile[]; onDone: () => void }) {
  const [name, setName] = useState("");
  const [party, setParty] = useState<PartyValue>({ partyOf: null, adults: Math.max(1, profile.adults), children: profile.children });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({ name: name.trim(), party_of: party.partyOf, adults: party.adults, children: party.children })
      .eq("id", profile.id);
    setBusy(false);
    if (error) setError(error.message);
    else onDone();
  }

  return (
    <Stage>
      <form onSubmit={submit} className="card w-full max-w-md space-y-5 p-7 md:p-9">
        <div>
          <p className="eyebrow">Første gang her</p>
          <h1 className="mt-1 text-4xl leading-tight">Benvenuto</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">Fortell kort hvem du er, så de andre kjenner deg igjen.</p>
        </div>
        <div>
          <label className="label" htmlFor="name">
            Navnet ditt
          </label>
          <input id="name" className="input" required autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <PartyPicker me={profile.id} profiles={profiles} value={party} onChange={setParty} />
        <ErrorNote message={error} />
        <button className="btn btn-primary w-full" disabled={busy}>
          {busy ? "Lagrer …" : "Kom i gang"}
        </button>
      </form>
    </Stage>
  );
}

type NavItem = { href: string; label: string; icon: IconName };

const MAIN: NavItem[] = [
  { href: "/", label: "Hjem", icon: "home" },
  { href: "/datoer", label: "Datoer", icon: "calendar" },
  { href: "/hus", label: "Hus", icon: "house" },
  { href: "/diskusjon", label: "Prat", icon: "chat" },
];
const MORE: NavItem[] = [
  { href: "/prioriteringer", label: "Hva er viktig", icon: "scale" },
  { href: "/budsjett", label: "Budsjett", icon: "wallet" },
  { href: "/reise", label: "Reise og rom", icon: "plane" },
  { href: "/aktiviteter", label: "Aktiviteter", icon: "glass" },
  { href: "/oppgaver", label: "Oppgaver", icon: "check" },
  { href: "/profil", label: "Min profil", icon: "user" },
];
const ADMIN: NavItem = { href: "/admin", label: "Arrangør", icon: "key" };

function Nav({ isOrganizer }: { isOrganizer: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const more = isOrganizer ? [...MORE, ADMIN] : MORE;
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const moreActive = more.some((m) => active(m.href));

  return (
    <>
      {/* Desktop */}
      <header className="sticky top-0 z-20 hidden border-b border-line bg-cream/85 backdrop-blur-md md:block">
        <div className="mx-auto flex max-w-5xl items-center gap-6 px-6 py-4">
          <Link href="/" className="shrink-0 font-serif text-2xl leading-none italic">
            Italia
          </Link>
          <nav className="flex flex-1 items-center justify-end gap-x-4 gap-y-1 overflow-x-auto whitespace-nowrap lg:gap-x-5">
            {[...MAIN, ...more].map((m) => (
              <Link
                key={m.href}
                href={m.href}
                className={`border-b py-1 text-[11px] tracking-[0.14em] uppercase transition-colors ${
                  active(m.href) ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {m.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {/* Mobil */}
      {open && (
        <div className="fixed inset-0 z-30 bg-ink/25 backdrop-blur-[2px] md:hidden" onClick={() => setOpen(false)}>
          <div
            className="absolute inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {more.map((m, i) => (
              <Link
                key={m.href}
                href={m.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-4 py-4 text-sm ${active(m.href) ? "bg-ink text-paper" : "bg-paper text-ink"} ${
                  i === more.length - 1 && more.length % 2 ? "col-span-2" : ""
                }`}
              >
                <Icon name={m.icon} />
                {m.label}
              </Link>
            ))}
          </div>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        {MAIN.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            onClick={() => setOpen(false)}
            className={`flex flex-col items-center gap-1 pt-2.5 pb-2 text-[10px] tracking-[0.12em] uppercase ${active(m.href) ? "text-ink" : "text-muted"}`}
          >
            <Icon name={m.icon} className={`h-[22px] w-[22px] ${active(m.href) ? "stroke-[1.6]" : ""}`} />
            {m.label}
          </Link>
        ))}
        <button
          onClick={() => setOpen((o) => !o)}
          className={`flex flex-col items-center gap-1 pt-2.5 pb-2 text-[10px] tracking-[0.12em] uppercase ${moreActive || open ? "text-ink" : "text-muted"}`}
        >
          <Icon name="menu" className="h-[22px] w-[22px]" />
          Mer
        </button>
      </nav>
    </>
  );
}
