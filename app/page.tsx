"use client";

import Link from "next/link";
import { useApp } from "@/components/AppContext";
import { formatDate, formatRange, timeAgo, todayIso } from "@/lib/dates";
import type { Availability, EventRow, House, Rating, Weight } from "@/lib/types";
import { useRows } from "@/lib/useRows";
import { joinNames, partyGroups } from "@/lib/party";

export default function HomePage() {
  const { profile, profiles, settings, userId, nameOf, previousVisit, headcount } = useApp();
  const events = useRows<EventRow>("events", "created_at", false);
  const availability = useRows<Availability>("availability");
  const ratings = useRows<Rating>("house_ratings");
  const weights = useRows<Weight>("criteria_weights");
  const houses = useRows<House>("houses");

  const chosenHouse = houses.rows.find((h) => h.id === settings.chosen_house);
  const todo = [
    { done: availability.rows.some((a) => a.user_id === userId), label: "Legg inn når du kan reise", href: "/datoer", skip: !settings.period_start || settings.dates_locked },
    { done: weights.rows.some((w) => w.user_id === userId), label: "Si hva som er viktig for deg", href: "/prioriteringer", skip: false },
    {
      done: houses.rows.length > 0 && houses.rows.every((h) => ratings.rows.some((r) => r.user_id === userId && r.house_id === h.id)),
      label: houses.rows.length ? "Gi stjerner til alle husene" : "Foreslå det første huset",
      href: "/hus",
      skip: settings.houses_locked,
    },
  ].filter((t) => !t.skip);
  const loaded = !availability.loading && !ratings.loading && !weights.loading && !houses.loading;
  const today = todayIso();
  const deadlines = [
    { label: "Frist for datoer", date: settings.dates_deadline, href: "/datoer", active: !settings.dates_locked },
    { label: "Frist for husavstemning", date: settings.house_deadline, href: "/hus", active: !settings.houses_locked },
  ].filter((d) => d.date && d.active && d.date >= today);
  const feed = events.rows.slice(0, 40);
  const newCount = feed.filter((e) => e.user_id !== userId && e.created_at > previousVisit).length;

  return (
    <>
      <div className="mb-8 md:mb-12">
        <p className="eyebrow">Ciao, {profile.name.split(" ")[0]}</p>
        <h1 className="mt-1 text-[44px] leading-[1.02] tracking-[-0.035em] md:text-[72px]">
          Italia-turen
        </h1>
        <p className="mt-3 max-w-xl text-[19px] leading-snug font-medium text-muted md:text-[24px]">Sol, sjø og lange kvelder – planlagt sammen.</p>
      </div>

      {(settings.chosen_start || chosenHouse) && (
        <div className="card mb-6 border-olive/20 bg-[linear-gradient(135deg,#f0faf2,#ffffff)]">
          <p className="eyebrow text-olive">Dette er bestemt</p>
          {settings.chosen_start && settings.chosen_end && (
            <p className="serif mt-1 text-[28px]">{formatRange(settings.chosen_start, settings.chosen_end)}</p>
          )}
          {chosenHouse && (
            <p className="serif mt-1 text-[28px]">
              <Link href="/hus" className="hover:underline">{chosenHouse.name}</Link>
              {chosenHouse.location && <span className="text-base font-normal text-muted"> · {chosenHouse.location}</span>}
            </p>
          )}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-6 md:col-span-2">
          {loaded && todo.length > 0 && (
            <section className="card">
              <h2 className="mb-3 text-[22px]">Din huskeliste</h2>
              <ul className="space-y-1.5">
                {todo.map((t) => (
                  <li key={t.href}>
                    <Link href={t.href} className="flex items-center gap-3 rounded-sm px-2 py-2.5 transition-[background-color,transform] duration-150 hover:bg-black/[0.035] active:scale-[0.985] active:bg-black/[0.06]">
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${t.done ? "bg-olive text-white" : "border-[1.5px] border-black/20"}`}>
                        {t.done ? "✓" : ""}
                      </span>
                      <span className={t.done ? "text-muted line-through" : ""}>{t.label}</span>
                      {!t.done && <span className="ml-auto text-muted/60">›</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-[22px]">Siste nytt</h2>
              {newCount > 0 && <span className="eyebrow">{newCount} nye siden sist</span>}
            </div>
            {feed.length === 0 ? (
              <p className="text-sm text-muted">Ingenting har skjedd ennå. Bli den første til å foreslå et hus!</p>
            ) : (
              <ul className="divide-y divide-line">
                {feed.map((e) => {
                  const isNew = e.user_id !== userId && e.created_at > previousVisit;
                  return (
                    <li key={e.id}>
                      <Link href={e.link} className="-mx-2 flex items-baseline gap-3 rounded-sm px-2 py-2.5 text-sm transition-colors duration-150 hover:bg-black/[0.03] active:bg-black/[0.06]">
                        <span className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${isNew ? "bg-terra" : "bg-transparent"}`} />
                        <span className="flex-1">
                          <span className="font-medium">{nameOf(e.user_id)}</span> {e.text}
                        </span>
                        <span className="shrink-0 text-xs text-muted">{timeAgo(e.created_at)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          {deadlines.length > 0 && (
            <section className="card">
              <h2 className="mb-2 text-[22px]">Frister</h2>
              <ul className="space-y-1.5 text-sm">
                {deadlines.map((d) => (
                  <li key={d.label}>
                    <Link href={d.href} className="flex justify-between hover:underline">
                      <span>{d.label}</span>
                      <span className="font-medium">{formatDate(d.date)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="card">
            <h2 className="text-[22px]">Deltagere</h2>
            <p className="mt-1 mb-3 text-sm text-muted">{headcount} påmeldte</p>
            <ul className="-mx-2 space-y-1 text-sm">
              {partyGroups(profiles).map((group) => (
                <li
                  key={group[0].id}
                  className={`flex items-center justify-between gap-3 rounded-[14px] px-2 py-2 ${group.length > 1 ? "bg-terra/[0.06]" : ""}`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="flex shrink-0 -space-x-2">
                      {group.map((m) => (
                        <span
                          key={m.id}
                          className={`flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-b text-[11px] font-semibold text-white ring-2 ${
                            group.length > 1 ? "from-[#5aa9ff] to-[#0071e3] ring-[#f0f6fd]" : "from-[#a5a5ab] to-[#86868b] ring-paper"
                          }`}
                        >
                          {nameOf(m.id).slice(0, 1).toUpperCase()}
                        </span>
                      ))}
                    </span>
                    <span className={`min-w-0 ${group.length > 1 ? "font-medium" : ""}`}>
                      {joinNames(group.map((m) => nameOf(m.id) + (m.id === userId ? " (deg)" : "")))}
                    </span>
                  </span>
                  {group.length > 1 && (
                    <span className="chip shrink-0 bg-terra/10 text-terra">
                      <svg viewBox="0 0 16 16" aria-hidden className="h-3 w-3">
                        <path d="M8 13.5S2.5 10.2 2.5 6.4A2.9 2.9 0 0 1 8 5a2.9 2.9 0 0 1 5.5 1.4c0 3.8-5.5 7.1-5.5 7.1Z" fill="currentColor" />
                      </svg>
                      {group.length === 2 ? "Par" : `${group.length} sammen`}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
