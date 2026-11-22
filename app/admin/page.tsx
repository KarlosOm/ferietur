"use client";

import { useState, type FormEvent } from "react";
import { useApp } from "@/components/AppContext";
import { Empty, ErrorNote, PageTitle } from "@/components/ui";
import { formatDate, formatRange } from "@/lib/dates";
import { sendNotification } from "@/lib/notify";
import { supabase } from "@/lib/supabase";
import type { Criterion, House, Invite, InviteLink, Settings } from "@/lib/types";
import { useRows } from "@/lib/useRows";
import { joinNames, partyGroups } from "@/lib/party";

export default function AdminPage() {
  const { isOrganizer, settings, profile, profiles } = useApp();
  const invites = useRows<Invite>("invites", "email");
  const houses = useRows<House>("houses", "name");
  const criteria = useRows<Criterion>("criteria", "sort");
  const inviteLink = useRows<InviteLink>("invite_link");
  const [copied, setCopied] = useState(false);
  const [s, setS] = useState<Settings>(settings);
  const [email, setEmail] = useState("");
  const [criterion, setCriterion] = useState("");
  const [pairA, setPairA] = useState("");
  const [pairB, setPairB] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOrganizer) return <Empty>Denne siden er bare for arrangøren.</Empty>;

  const fail = (e: { message: string } | null) => {
    setError(e?.message ?? null);
    return !e;
  };

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (s.period_start && s.period_end && s.period_start > s.period_end) return setError("Perioden slutter før den starter.");
    if (s.chosen_start && s.chosen_end && s.chosen_start > s.chosen_end) return setError("Valgt reise slutter før den starter.");
    const { id: _id, ...fields } = s;
    void _id;
    const { error } = await supabase.from("trip_settings").update(fields).eq("id", 1);
    if (!fail(error)) return;
    setMsg("Lagret ✓");

    // E-postvarsel om det som er nytt
    const who = profile.name;
    if (s.dates_deadline && s.dates_deadline !== settings.dates_deadline)
      sendNotification("frist", "Frist for datoer", `${who} har satt frist for å legge inn datoer: ${formatDate(s.dates_deadline)}.`, "/datoer");
    if (s.house_deadline && s.house_deadline !== settings.house_deadline)
      sendNotification("frist", "Frist for husavstemning", `${who} har satt frist for å stemme på hus: ${formatDate(s.house_deadline)}.`, "/hus");
    if (s.chosen_start && s.chosen_end && (s.chosen_start !== settings.chosen_start || s.chosen_end !== settings.chosen_end))
      sendNotification("valg", "Reisedatoene er bestemt", `Vi reiser ${formatRange(s.chosen_start, s.chosen_end)}.`, "/datoer");
    if (s.chosen_house && s.chosen_house !== settings.chosen_house) {
      const h = houses.rows.find((x) => x.id === s.chosen_house);
      sendNotification("valg", "Feriehuset er bestemt", `Vi skal bo i «${h?.name ?? "valgt hus"}».`, "/hus");
    }
  }

  async function addInvite(e: FormEvent) {
    e.preventDefault();
    const value = email.trim().toLowerCase();
    if (!value) return;
    const { error } = await supabase.from("invites").insert({ email: value });
    if (fail(error)) {
      setEmail("");
      invites.reload();
    }
  }

  async function removeInvite(inv: Invite) {
    if (inv.email === profile.email) return setError("Du kan ikke fjerne deg selv.");
    if (!confirm(`Fjerne ${inv.email}? Personen mister tilgangen, og datoer, stemmer og kommentarer fra vedkommende slettes.`)) return;
    // Profilen først, så personen ikke lenger teller med i antall, pris per person og beste perioder.
    const { error: profileError } = await supabase.from("profiles").delete().eq("email", inv.email);
    if (!fail(profileError)) return;
    const { error } = await supabase.from("invites").delete().eq("email", inv.email);
    if (fail(error)) invites.reload();
  }

  async function toggleOrganizer(inv: Invite) {
    if (inv.email === profile.email) return setError("Du kan ikke fjerne din egen arrangørrolle.");
    const { error } = await supabase.from("invites").update({ is_organizer: !inv.is_organizer }).eq("email", inv.email);
    if (fail(error)) invites.reload();
  }

  const link = inviteLink.rows[0];
  const base = (process.env.NEXT_PUBLIC_SITE_URL || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/$/, "");
  const linkUrl = link ? `${base}/?kode=${link.code}` : "";

  async function newLink() {
    if (link && !confirm("Lage ny lenke? Den gamle slutter å virke for dem som ikke har logget inn ennå.")) return;
    const bytes = crypto.getRandomValues(new Uint8Array(18));
    const code = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    const { error } = await supabase.from("invite_link").upsert({ id: 1, code, enabled: true });
    if (fail(error)) inviteLink.reload();
  }

  async function toggleLink() {
    if (!link) return;
    const { error } = await supabase.from("invite_link").update({ enabled: !link.enabled }).eq("id", 1);
    if (fail(error)) inviteLink.reload();
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(linkUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Kunne ikke kopiere – marker lenken og kopier den selv.");
    }
  }

  // Koble to deltagere sammen som par (eller legg en til i et eksisterende følge).
  async function pair(e: FormEvent) {
    e.preventDefault();
    if (!pairA || !pairB || pairA === pairB) return setError("Velg to forskjellige personer.");
    const { error } = await supabase.rpc("set_party", { p_user: pairA, p_party: pairB });
    if (fail(error)) {
      setPairA("");
      setPairB("");
    }
  }

  async function split(group: { id: string }[]) {
    for (const m of group.slice(1)) {
      const { error } = await supabase.rpc("set_party", { p_user: m.id, p_party: null });
      if (!fail(error)) return;
    }
  }

  async function addCriterion(e: FormEvent) {
    e.preventDefault();
    if (!criterion.trim()) return;
    const sort = Math.max(0, ...criteria.rows.map((c) => c.sort)) + 1;
    const { error } = await supabase.from("criteria").insert({ name: criterion.trim(), sort });
    if (fail(error)) {
      setCriterion("");
      criteria.reload();
    }
  }

  async function removeCriterion(c: Criterion) {
    if (!confirm(`Fjerne kriteriet «${c.name}»? Alle vekter og vurderinger for det slettes.`)) return;
    const { error } = await supabase.from("criteria").delete().eq("id", c.id);
    if (fail(error)) criteria.reload();
  }

  const date = (key: "period_start" | "period_end" | "dates_deadline" | "house_deadline" | "chosen_start" | "chosen_end", label: string) => (
    <div>
      <label className="label" htmlFor={key}>{label}</label>
      <input id={key} type="date" className="input" value={s[key] ?? ""} onChange={(e) => setS({ ...s, [key]: e.target.value || null })} />
    </div>
  );
  const joined = new Set(profiles.map((p) => p.email));

  return (
    <>
      <PageTitle eyebrow="Bak kulissene" title="Arrangør" intro="Inviter deltagere, sett frister og marker endelige valg." />
      <ErrorNote message={error} />
      <div className="mt-2 grid gap-4 md:grid-cols-2">
        <form onSubmit={saveSettings} className="card space-y-4">
          <div>
            <h2 className="mb-2 text-[22px]">Datoer</h2>
            <div className="grid grid-cols-2 gap-3">
              {date("period_start", "Aktuell periode fra")}
              {date("period_end", "til")}
              {date("dates_deadline", "Frist for å svare")}
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input type="checkbox" className="h-5 w-5 accent-terra" checked={s.dates_locked} onChange={(e) => setS({ ...s, dates_locked: e.target.checked })} />
                Lås datoer
              </label>
              {date("chosen_start", "Endelig valg: fra")}
              {date("chosen_end", "til")}
            </div>
          </div>
          <div>
            <h2 className="mb-2 text-[22px]">Feriehus</h2>
            <div className="grid grid-cols-2 gap-3">
              {date("house_deadline", "Frist for å stemme")}
              <label className="flex items-end gap-2 pb-2 text-sm">
                <input type="checkbox" className="h-5 w-5 accent-terra" checked={s.houses_locked} onChange={(e) => setS({ ...s, houses_locked: e.target.checked })} />
                Lås avstemning
              </label>
            </div>
            <label className="label mt-3" htmlFor="chosen_house">Endelig valg av hus</label>
            <select id="chosen_house" className="input" value={s.chosen_house ?? ""} onChange={(e) => setS({ ...s, chosen_house: e.target.value || null })}>
              <option value="">Ikke bestemt</option>
              {houses.rows.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <button className="btn btn-primary">Lagre innstillinger</button>
            {msg && <span className="text-sm text-olive">{msg}</span>}
          </div>
        </form>

        <div className="space-y-4">
          <section className="card">
            <h2 className="text-[22px]">Invitasjonslenke</h2>
            <p className="mb-3 text-sm text-muted">
              Del lenken i f.eks. Messenger. Den som åpner den og logger inn med e-posten sin, blir lagt til som deltager.
            </p>
            {inviteLink.error ? (
              <p className="text-sm text-muted">Invitasjonslenke er ikke satt opp i databasen ennå (kjør 0002_invitasjonslenke.sql).</p>
            ) : !link ? (
              <button className="btn btn-primary" onClick={newLink}>Lag invitasjonslenke</button>
            ) : (
              <>
                <input
                  readOnly
                  aria-label="Invitasjonslenke"
                  className={`input text-sm ${link.enabled ? "" : "text-muted line-through"}`}
                  value={linkUrl}
                  onFocus={(e) => e.target.select()}
                />
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {link.enabled && <button className="btn btn-primary btn-small" onClick={copyLink}>{copied ? "Kopiert ✓" : "Kopier lenke"}</button>}
                  <button className="btn btn-small" onClick={toggleLink}>{link.enabled ? "Slå av lenken" : "Slå på igjen"}</button>
                  <button className="btn btn-small" onClick={newLink}>Lag ny lenke</button>
                  <span className={`text-xs font-medium ${link.enabled ? "text-olive" : "text-danger"}`}>{link.enabled ? "Lenken er aktiv" : "Lenken er slått av"}</span>
                </div>
                <p className="mt-2 text-xs text-muted">
                  Alle som har lenken kan melde seg inn. Slå den av når alle er inne – de som allerede er med, beholder tilgangen.
                </p>
                {base.includes("localhost") && (
                  <p className="mt-2 rounded-sm bg-sun/[0.14] px-4 py-2.5 text-[#8a4b00] text-xs">Denne adressen virker bare på din maskin. Kopier lenken fra den publiserte siden før du deler den.</p>
                )}
              </>
            )}
          </section>

          <section className="card">
            <h2 className="mb-2 text-[22px]">Deltagere</h2>
            <ul className="mb-3 divide-y divide-line text-sm">
              {invites.rows.map((inv) => (
                <li key={inv.email} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="break-all">
                    {inv.email}
                    {inv.is_organizer && <span className="chip ml-2">Arrangør</span>}
                    {!joined.has(inv.email) && <span className="chip ml-2">Ikke logget inn ennå</span>}
                  </span>
                  <span className="flex gap-1">
                    <button className="btn btn-small" onClick={() => toggleOrganizer(inv)}>{inv.is_organizer ? "Fjern arrangør" : "Gjør til arrangør"}</button>
                    <button className="btn btn-small" onClick={() => removeInvite(inv)}>Fjern</button>
                  </span>
                </li>
              ))}
            </ul>
            <form onSubmit={addInvite} className="flex gap-2">
              <input type="email" required className="input" placeholder="e-post til ny deltager" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className="btn btn-primary">Inviter</button>
            </form>
            <p className="mt-2 text-xs text-muted">Invitasjonen gir tilgang – send selv lenken til nettsiden til vedkommende.</p>
          </section>

          <section className="card">
            <h2 className="text-[22px]">Par og følger</h2>
            <p className="mt-1 mb-3 text-sm text-muted">Koble sammen dem som reiser sammen, om de glemte å velge det selv.</p>
            {(() => {
              const named = profiles.filter((p) => p.name.trim());
              const groups = partyGroups(named).filter((g) => g.length > 1);
              return (
                <>
                  {groups.length > 0 && (
                    <ul className="mb-4 space-y-2 text-sm">
                      {groups.map((g) => (
                        <li key={g[0].id} className="flex items-center justify-between gap-3 rounded-[14px] bg-terra/[0.06] px-3 py-2.5">
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Avatars names={g.map((m) => m.name)} />
                            <span className="truncate font-medium">{joinNames(g.map((m) => m.name))}</span>
                          </span>
                          <button className="btn btn-small shrink-0" onClick={() => split(g)}>Del opp</button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <form onSubmit={pair} className="grid gap-2 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-center">
                    <select aria-label="Person" className="input" value={pairA} onChange={(e) => setPairA(e.target.value)}>
                      <option value="">Velg person</option>
                      {named.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    <span className="text-center text-sm text-muted">reiser med</span>
                    <select aria-label="Reiser med" className="input" value={pairB} onChange={(e) => setPairB(e.target.value)}>
                      <option value="">Velg person</option>
                      {named.filter((p) => p.id !== pairA).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                    <button className="btn btn-primary" disabled={!pairA || !pairB}>Koble sammen</button>
                  </form>
                  {named.length < profiles.length && (
                    <p className="mt-2 text-xs text-muted">Deltagere som ikke har fullført påmeldingen (mangler navn) vises ikke her.</p>
                  )}
                </>
              );
            })()}
          </section>

          <section className="card">
            <h2 className="mb-2 text-[22px]">Kriterier for hus</h2>
            <ul className="mb-3 space-y-1 text-sm">
              {criteria.rows.map((c) => (
                <li key={c.id} className="flex items-center justify-between">
                  {c.name}
                  <button className="text-xs text-muted hover:text-danger" onClick={() => removeCriterion(c)}>Fjern</button>
                </li>
              ))}
            </ul>
            <form onSubmit={addCriterion} className="flex gap-2">
              <input className="input" placeholder="Nytt kriterium" value={criterion} onChange={(e) => setCriterion(e.target.value)} />
              <button className="btn">Legg til</button>
            </form>
          </section>
        </div>
      </div>
    </>
  );
}

function Avatars({ names }: { names: string[] }) {
  return (
    <span className="flex shrink-0 -space-x-2">
      {names.map((n, i) => (
        <span key={i} className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-b from-[#5aa9ff] to-[#0071e3] text-[11px] font-semibold text-white ring-2 ring-[#f0f6fd]">
          {n.trim().slice(0, 1).toUpperCase()}
        </span>
      ))}
    </span>
  );
}
