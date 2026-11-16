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
        <h1 className="mb-3 text-[32px]">Ikke invitert ennå</h1>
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
        <p className="px-4 pt-2 text-center text-[12px] text-muted md:pb-0">
          Demomodus – eksempeldata som bare lagres i denne nettleseren. «Logg ut» under Min profil nullstiller.
        </p>
      )}
      <Nav isOrganizer={isOrganizer} />
      <Main>{children}</Main>
    </AppContext.Provider>
  );
}

/** Innholdet tones raskt inn ved hvert sidebytte. */
function Main({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <main key={pathname} className="animate-enter mx-auto w-full max-w-5xl px-4 pt-6 pb-36 md:px-6 md:pt-10 md:pb-20">
      {children}
    </main>
  );
}

function Loading() {
  return (
    <span role="status" aria-label="Laster" className="inline-block h-7 w-7 animate-[spin_0.8s_linear_infinite] rounded-full border-[2.5px] border-black/10 border-t-muted" />
  );
}

/** Felles ramme for innlogging og velkomst: rolig, luftig, med navnetrekk øverst. */
function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      {/* Fargerik solnedgang bak glasskortet */}
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="absolute -top-24 -left-20 h-[420px] w-[420px] rounded-full bg-[#ff9a62] opacity-60 blur-[90px]" />
        <div className="absolute top-10 -right-24 h-[460px] w-[460px] rounded-full bg-[#4aa8ff] opacity-55 blur-[100px]" />
        <div className="absolute -bottom-32 left-1/4 h-[420px] w-[520px] rounded-full bg-[#b58cff] opacity-40 blur-[110px]" />
        <div className="absolute bottom-10 -left-16 h-[260px] w-[260px] rounded-full bg-[#3fd3b0] opacity-35 blur-[80px]" />
      </div>
      <Wordmark className="animate-enter mb-8" />
      <div className="animate-pop flex w-full justify-center">{children}</div>
      <p className="mt-8 text-[12px] font-medium text-ink/55">Privat · kun for inviterte</p>
    </div>
  );
}

function Wordmark({ className = "" }: { className?: string }) {
  return (
    <div className={`text-center ${className}`}>
      <p className="text-[15px] font-semibold text-ink/60">Ferieturen til</p>
      <p className="text-[56px] leading-none font-bold tracking-[-0.04em]">Italia</p>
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
      <h1 className="mb-3 text-[32px]">Nesten klar</h1>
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
      <div className="glass glass-thick w-full max-w-sm rounded-lg p-7 md:p-8">
        <h1 className="text-[32px] leading-tight">Velkommen</h1>
        <p className="mt-1.5 mb-6 text-[15px] leading-relaxed text-muted">Felles planlegging av turen – datoer, feriehus og alt det andre.</p>
        {invited && !sent && (
          <p className="mb-5 rounded-sm bg-olive/10 px-4 py-2.5 text-sm text-olive">
            Du er invitert. Skriv inn e-posten din, så får du en lenke som logger deg inn.
          </p>
        )}
        {sent ? (
          <div>
            <p className="text-[22px] font-semibold tracking-[-0.02em]">Sjekk e-posten din</p>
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
      <form onSubmit={submit} className="glass glass-thick w-full max-w-md space-y-5 rounded-lg p-7 md:p-8">
        <div>
          <p className="eyebrow">Første gang her</p>
          <h1 className="mt-0.5 text-[32px] leading-tight">Benvenuto</h1>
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

/**
 * Navigasjonen flyter over innholdet i liquid glass: en kapsel øverst på store skjermer
 * og en fanelinje nederst på mobil (som i iOS), med en glassdråpe som glir til valgt fane.
 */
function Nav({ isOrganizer }: { isOrganizer: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const more = isOrganizer ? [...MORE, ADMIN] : MORE;
  const active = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const moreActive = more.some((m) => active(m.href));
  const current = open ? MAIN.length : Math.max(0, MAIN.findIndex((m) => active(m.href)));
  const tabIndex = !open && moreActive ? MAIN.length : current;
  const onMain = open || moreActive || MAIN.some((m) => active(m.href));

  // Lukk menyen ved navigasjon og med Escape.
  const [shownFor, setShownFor] = useState(pathname);
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {/* Stor skjerm: flytende glasskapsel */}
      <header className="pointer-events-none sticky top-0 z-30 hidden px-6 pt-3 md:block">
        <div className="glass pointer-events-auto mx-auto flex max-w-5xl items-center gap-2 rounded-full py-1.5 pr-1.5 pl-5">
          <Link href="/" className="mr-auto shrink-0 text-[17px] font-semibold tracking-[-0.02em]">
            Italia
          </Link>
          <nav className="flex items-center gap-0.5">
            {MAIN.map((m) => (
              <TopLink key={m.href} href={m.href} active={active(m.href)}>
                {m.label}
              </TopLink>
            ))}
            <button
              type="button"
              aria-expanded={open}
              aria-haspopup="menu"
              onClick={() => setOpen((o) => !o)}
              className={`flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[14px] font-medium transition-[background-color,color] duration-150 ${
                open || moreActive ? "glass-pill text-ink" : "text-ink/70 hover:bg-black/[0.04] hover:text-ink"
              }`}
            >
              {moreActive && !open ? more.find((m) => active(m.href))?.label : "Mer"}
              <svg viewBox="0 0 12 12" aria-hidden className={`h-3 w-3 transition-transform duration-200 ${open ? "rotate-180" : ""}`}>
                <path d="M3 4.5 6 7.5l3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </nav>
        </div>
      </header>

      {/* Menyen «Mer» – et eget glassark (ikke inni et annet glass, så uskarpheten treffer siden bak). */}
      {open && (
        <>
          <div className="animate-fade fixed inset-0 z-30 bg-black/10" onClick={() => setOpen(false)} />
          <div className="pointer-events-none fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-40 md:inset-x-0 md:top-[4.4rem] md:bottom-auto md:mx-auto md:flex md:max-w-5xl md:justify-end md:px-6">
            <div
              role="menu"
              className="glass glass-thick animate-pop pointer-events-auto origin-bottom-right overflow-hidden rounded-[26px] p-1.5 md:w-72 md:origin-top-right"
            >
              {more.map((m) => (
                <Link
                  key={m.href}
                  role="menuitem"
                  href={m.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-[18px] px-3.5 py-3 text-[16px] transition-colors duration-100 active:bg-black/[0.08] md:py-2.5 md:text-[15px] ${
                    active(m.href) ? "glass-pill font-medium text-terra" : "hover:bg-black/[0.04]"
                  }`}
                >
                  <Icon name={m.icon} className="h-[22px] w-[22px]" />
                  <span className="flex-1">{m.label}</span>
                  <svg viewBox="0 0 8 14" aria-hidden className="h-3 w-2 text-muted/60">
                    <path d="m1 1 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Mobil: flytende fanelinje i glass */}
      <nav
        aria-label="Hovedmeny"
        className="glass fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 h-[66px] rounded-full p-1 md:hidden"
      >
        <div className="relative grid h-full grid-cols-5">
          <span
            aria-hidden
            className={`glass-pill absolute inset-y-0 left-0 w-1/5 rounded-full transition-[transform,opacity] duration-[380ms] ease-[var(--ease-spring)] ${onMain ? "opacity-100" : "opacity-0"}`}
            style={{ transform: `translateX(${tabIndex * 100}%)` }}
          />
          {MAIN.map((m) => (
            <Tab key={m.href} href={m.href} icon={m.icon} label={m.label} active={!open && active(m.href)} onClick={() => setOpen(false)} />
          ))}
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] font-medium transition-[color,transform] duration-150 active:scale-90 ${
              open || moreActive ? "text-terra" : "text-ink/75"
            }`}
          >
            <Icon name="menu" className="h-6 w-6" />
            Mer
          </button>
        </div>
      </nav>
    </>
  );
}

function TopLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded-full px-3.5 py-1.5 text-[14px] font-medium transition-[background-color,color] duration-150 ${
        active ? "glass-pill text-ink" : "text-ink/70 hover:bg-black/[0.04] hover:text-ink"
      }`}
    >
      {children}
    </Link>
  );
}

function Tab({ href, icon, label, active, onClick }: { href: string; icon: IconName; label: string; active: boolean; onClick: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] font-medium transition-[color,transform] duration-150 active:scale-90 ${
        active ? "text-terra" : "text-ink/75"
      }`}
    >
      <Icon name={icon} className={`h-6 w-6 ${active ? "stroke-[1.7]" : ""}`} />
      {label}
    </Link>
  );
}
