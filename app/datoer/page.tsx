"use client";

import { useMemo, useState } from "react";
import { useApp } from "@/components/AppContext";
import { Empty, ErrorNote, PageTitle } from "@/components/ui";
import { daysBetween, formatDate, formatRange, toDate } from "@/lib/dates";
import { bestWeeks } from "@/lib/scoring";
import { supabase } from "@/lib/supabase";
import type { Availability, Status } from "@/lib/types";
import { useRows } from "@/lib/useRows";

const NEXT: Record<string, Status | null> = { none: "kan", kan: "helst", helst: "ikke", ikke: null };
const STYLE: Record<Status, string> = {
  kan: "bg-olive/20 text-olive",
  helst: "bg-olive text-white",
  ikke: "bg-danger/10 text-danger line-through",
};
const WEEKDAYS = ["ma", "ti", "on", "to", "fr", "lø", "sø"];

export default function DatoerPage() {
  const { userId, settings, profiles, nameOf } = useApp();
  const { rows, setRows, reload } = useRows<Availability>("availability");
  const [view, setView] = useState<"mine" | "alle">("mine");
  const [length, setLength] = useState(7);
  const [error, setError] = useState<string | null>(null);
  const locked = settings.dates_locked;

  const { period_start: start, period_end: end } = settings;
  const months = useMemo(() => (start && end ? groupByMonth(start, end) : []), [start, end]);
  const mine = useMemo(() => new Map(rows.filter((r) => r.user_id === userId).map((r) => [r.day, r.status])), [rows, userId]);
  const perDay = useMemo(() => {
    const m = new Map<string, { can: string[]; no: string[] }>();
    for (const r of rows) {
      if (!m.has(r.day)) m.set(r.day, { can: [], no: [] });
      (r.status === "ikke" ? m.get(r.day)!.no : m.get(r.day)!.can).push(r.user_id);
    }
    return m;
  }, [rows]);
  const weeks = useMemo(() => (start && end ? bestWeeks(rows, start, end, length) : []), [rows, start, end, length]);
  const answered = useMemo(() => new Set(rows.map((r) => r.user_id)), [rows]);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  async function setDay(day: string, status: Status | null) {
    setError(null);
    setRows((prev) => {
      const rest = prev.filter((r) => !(r.user_id === userId && r.day === day));
      return status ? [...rest, { user_id: userId, day, status }] : rest;
    });
    const { error } = status
      ? await supabase.from("availability").upsert({ user_id: userId, day, status })
      : await supabase.from("availability").delete().eq("user_id", userId).eq("day", day);
    if (error) {
      setError("Kunne ikke lagre: " + error.message);
      reload();
    }
  }

  async function markAll(status: Status | null) {
    if (!start || !end) return;
    setError(null);
    const { error } = status
      ? await supabase.from("availability").upsert(daysBetween(start, end).map((day) => ({ user_id: userId, day, status })))
      : await supabase.from("availability").delete().eq("user_id", userId);
    if (error) setError("Kunne ikke lagre: " + error.message);
    reload();
  }

  if (!start || !end)
    return (
      <>
        <PageTitle eyebrow="Når reiser vi" title="Datoer" />
        <Empty>Arrangøren har ikke satt hvilken periode vi velger datoer innenfor ennå.</Empty>
      </>
    );

  return (
    <>
      <PageTitle
        eyebrow="Når reiser vi"
        title="Datoer"
        intro={`Marker når du kan være med mellom ${formatRange(start, end)}. Trykk på en dag for å bytte mellom kan → helst → kan ikke.`}
      />

      {settings.chosen_start && settings.chosen_end && (
        <div className="card mb-4 border-olive bg-olive/10">
          <p className="text-sm font-medium text-olive">Datoene er bestemt</p>
          <p className="serif text-[26px]">{formatRange(settings.chosen_start, settings.chosen_end)}</p>
        </div>
      )}
      {locked && <p className="mb-4 rounded-sm bg-sun/[0.14] px-4 py-2.5 text-[#8a4b00] text-sm">Avstemningen om datoer er låst av arrangøren.</p>}
      {!locked && settings.dates_deadline && (
        <p className="mb-4 rounded-sm bg-sun/[0.14] px-4 py-2.5 text-[#8a4b00] text-sm">Frist for å legge inn datoer: <b className="font-medium">{formatDate(settings.dates_deadline)}</b></p>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="segmented">
          {(["mine", "alle"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
              {v === "mine" ? "Mine datoer" : "Hele gruppen"}
            </button>
          ))}
        </div>
        {view === "mine" && !locked && (
          <>
            <button className="btn btn-small" onClick={() => markAll("kan")}>Kan hele perioden</button>
            <button className="btn btn-small" onClick={() => markAll(null)}>Nullstill</button>
          </>
        )}
      </div>
      <ErrorNote message={error} />

      <div className="mb-3 flex flex-wrap gap-2 text-xs">
        {view === "mine" ? (
          <>
            <span className={`chip ${STYLE.kan}`}>Kan</span>
            <span className={`chip ${STYLE.helst}`}>Helst</span>
            <span className={`chip ${STYLE.ikke}`}>Kan ikke</span>
            <span className="chip">Ikke svart</span>
          </>
        ) : (
          <span className="text-muted">Tallet viser hvor mange som kan. Mørkere grønn = flere. Trykk på en dag for detaljer.</span>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {months.map((month) => (
          <div key={month.key} className="card">
            <h2 className="mb-2 text-xl capitalize">{month.label}</h2>
            <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted">
              {WEEKDAYS.map((w) => (
                <div key={w}>{w}</div>
              ))}
              {Array.from({ length: month.offset }).map((_, i) => (
                <div key={"x" + i} />
              ))}
              {month.days.map((day) => {
                const num = Number(day.slice(8));
                if (view === "mine") {
                  const s = mine.get(day);
                  return (
                    <button
                      key={day}
                      disabled={locked}
                      onClick={() => setDay(day, NEXT[s ?? "none"])}
                      aria-label={`${formatDate(day)}: ${s ?? "ikke svart"}`}
                      className={`aspect-square rounded-full text-sm font-medium transition-[background-color,color,transform] duration-150 ease-[var(--ease-spring)] active:scale-90 ${s ? STYLE[s] : "bg-black/[0.035] text-ink hover:bg-black/[0.07]"}`}
                    >
                      {num}
                    </button>
                  );
                }
                const info = perDay.get(day);
                const can = info?.can.length ?? 0;
                const ratio = answered.size ? can / answered.size : 0;
                return (
                  <button
                    key={day}
                    onClick={() => setSelectedDay(day === selectedDay ? null : day)}
                    className={`flex aspect-square flex-col items-center justify-center rounded-[12px] text-ink transition-transform duration-150 active:scale-90 ${selectedDay === day ? "ring-2 ring-terra ring-offset-1" : ""}`}
                    style={{ backgroundColor: can ? `rgba(36,138,61,${0.12 + ratio * 0.78})` : "rgba(0,0,0,0.035)", color: ratio > 0.6 ? "#fff" : undefined }}
                  >
                    <span className="text-[11px] leading-none opacity-75">{num}</span>
                    <span className="text-sm leading-tight font-medium">{can || ""}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {view === "alle" && selectedDay && (
        <div className="card mt-4">
          <h2 className="text-xl">{formatDate(selectedDay, { weekday: "long", day: "numeric", month: "long" })}</h2>
          <p className="mt-1 text-sm"><b className="font-medium">Kan:</b> {perDay.get(selectedDay)?.can.map(nameOf).join(", ") || "ingen"}</p>
          <p className="text-sm"><b className="font-medium">Kan ikke:</b> {perDay.get(selectedDay)?.no.map(nameOf).join(", ") || "ingen"}</p>
        </div>
      )}

      <section className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[22px] font-medium">Beste perioder</h2>
          <label className="flex items-center gap-2 text-sm text-muted">
            Lengde
            <select className="input w-auto py-1" value={length} onChange={(e) => setLength(Number(e.target.value))}>
              {[5, 7, 10, 14].map((n) => (
                <option key={n} value={n}>{n} dager</option>
              ))}
            </select>
          </label>
        </div>
        {weeks.length === 0 ? (
          <Empty>Ingen perioder på {length} dager der noen kan alle dagene ennå.</Empty>
        ) : (
          <ol className="space-y-2">
            {weeks.map((w, i) => (
              <li key={w.start} className="card flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium">{i + 1}. {formatRange(w.start, w.end)}</p>
                  <p className="text-sm text-muted">{w.canAll.map(nameOf).join(", ")}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="font-medium text-olive">{w.canAll.length} av {profiles.length} kan</p>
                  {w.preferred > 0 && <p className="text-muted">{w.preferred} «helst»-dager</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-3 text-sm text-muted">
          Har svart: {profiles.filter((p) => answered.has(p.id)).map((p) => nameOf(p.id)).join(", ") || "ingen ennå"}
          {profiles.some((p) => !answered.has(p.id)) && <> · Mangler: {profiles.filter((p) => !answered.has(p.id)).map((p) => nameOf(p.id)).join(", ")}</>}
        </p>
      </section>
    </>
  );
}

function groupByMonth(start: string, end: string) {
  const months: { key: string; label: string; offset: number; days: string[] }[] = [];
  for (const day of daysBetween(start, end)) {
    const key = day.slice(0, 7);
    let m = months[months.length - 1];
    if (!m || m.key !== key) {
      const d = toDate(day);
      m = {
        key,
        label: d.toLocaleDateString("nb-NO", { month: "long", year: "numeric", timeZone: "UTC" }),
        offset: (d.getUTCDay() + 6) % 7,
        days: [],
      };
      months.push(m);
    }
    m.days.push(day);
  }
  return months;
}
