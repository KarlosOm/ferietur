"use client";

import Link from "next/link";
import { useApp } from "@/components/AppContext";
import { formatDate, formatRange, timeAgo, todayIso } from "@/lib/dates";
import type { Availability, EventRow, House, Rating, Weight } from "@/lib/types";
import { useRows } from "@/lib/useRows";
import { describeParty, partyMembers, partySize } from "@/lib/party";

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
      <div className="mb-10 border-b border-line pb-8 md:mb-12 md:pb-10">
        <p className="eyebrow">Ciao, {profile.name.split(" ")[0]}</p>
        <h1 className="mt-3 text-5xl leading-[0.95] md:text-7xl">
          Italia-turen
        </h1>
        <p className="mt-4 max-w-xl font-serif text-xl text-muted italic md:text-2xl">Sol, sjø og lange kvelder – planlagt sammen.</p>
      </div>

      {(settings.chosen_start || chosenHouse) && (
        <div className="card mb-6 border-olive/40 bg-olive/[0.06]">
          <p className="eyebrow text-olive">Dette er bestemt</p>
          {settings.chosen_start && settings.chosen_end && (
            <p className="serif mt-1 text-3xl">{formatRange(settings.chosen_start, settings.chosen_end)}</p>
          )}
          {chosenHouse && (
            <p className="serif mt-1 text-3xl">
              <Link href="/hus" className="underline decoration-olive/40">{chosenHouse.name}</Link>
              {chosenHouse.location && <span className="text-base font-normal text-muted"> · {chosenHouse.location}</span>}
            </p>
          )}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-6 md:col-span-2">
          {loaded && todo.length > 0 && (
            <section className="card">
              <h2 className="mb-3 text-2xl">Din huskeliste</h2>
              <ul className="space-y-1.5">
                {todo.map((t) => (
                  <li key={t.href}>
                    <Link href={t.href} className="flex items-center gap-3 rounded-sm px-2 py-2 transition-colors hover:bg-cream">
                      <span className={`flex h-6 w-6 items-center justify-center rounded-full border text-xs ${t.done ? "border-olive bg-olive text-paper" : "border-muted/40"}`}>
                        {t.done ? "✓" : ""}
                      </span>
                      <span className={t.done ? "text-muted line-through" : ""}>{t.label}</span>
                      {!t.done && <span className="ml-auto text-terra">→</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="card">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-2xl">Siste nytt</h2>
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
                      <Link href={e.link} className="flex items-baseline gap-3 py-2.5 text-sm transition-colors hover:text-terra-dark">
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
            <section className="card border-sun/50">
              <h2 className="mb-2 text-2xl">Frister</h2>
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
            <h2 className="text-2xl">Deltagere</h2>
            <p className="mt-1 mb-3 text-sm text-muted">{profiles.length} påmeldte · {headcount} personer totalt</p>
            <ul className="divide-y divide-line text-sm">
              {profiles
                .filter((p) => !p.party_of || !profiles.some((h) => h.id === p.party_of))
                .map((p) => {
                  const with_ = partyMembers(profiles, p.id);
                  return (
                    <li key={p.id} className="py-2">
                      <div className="flex justify-between gap-3">
                        <span>
                          {nameOf(p.id)}
                          {p.id === userId && <span className="text-muted"> (deg)</span>}
                          {with_.length > 0 && (
                            <span className="text-muted">
                              {" "}
                              og {with_.map((m) => nameOf(m.id) + (m.id === userId ? " (deg)" : "")).join(", ")}
                            </span>
                          )}
                        </span>
                        <span className="shrink-0 text-muted">{p.party_of ? "–" : describeParty(partySize(p, profiles))}</span>
                      </div>
                    </li>
                  );
                })}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
