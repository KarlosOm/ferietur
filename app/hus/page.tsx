"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useApp } from "@/components/AppContext";
import CommentThread from "@/components/CommentThread";
import Gallery from "@/components/Gallery";
import { Empty, ErrorNote, PageTitle, Stars, kr } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { geocode } from "@/lib/geocode";
import { sendNotification } from "@/lib/notify";
import { averageWeights, groupScore } from "@/lib/scoring";
import { supabase } from "@/lib/supabase";
import type { Comment, Criterion, CriterionScore, House, Rating, Weight } from "@/lib/types";
import { useRows } from "@/lib/useRows";
import type { MapHouse } from "@/components/HouseMap";

const HouseMap = dynamic(() => import("@/components/HouseMap"), {
  ssr: false,
  loading: () => <div className="h-[380px] animate-pulse rounded-md bg-black/[0.04] md:h-[460px]" />,
});

type Sort = "nummer" | "stjerner" | "score" | "pris" | "nyeste";

/** Prisen per person regnes alltid for hele gruppen på 8, uansett hvor mange som har registrert seg. */
const GROUP_SIZE = 8;

function safeUrl(url: string | null): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

/** Alle bildene til et hus: galleriet om det finnes, ellers det ene bildet. */
function houseImages(h: House): string[] {
  const list = (h.images ?? []).map(safeUrl).filter((u): u is string => !!u);
  const main = safeUrl(h.image_url);
  return list.length ? list : main ? [main] : [];
}

export default function HusPage() {
  const { userId, settings, profiles, isOrganizer, nameOf } = useApp();
  const houses = useRows<House>("houses", "created_at", false);
  const ratings = useRows<Rating>("house_ratings");
  const criteria = useRows<Criterion>("criteria", "sort");
  const weights = useRows<Weight>("criteria_weights");
  const scores = useRows<CriterionScore>("house_criteria_scores");
  const comments = useRows<Comment>("comments");
  const [budgetMin, setBudgetMin] = useState<number | null>(null);
  const [sort, setSort] = useState<Sort>("nummer");
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<House | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [looked, setLooked] = useState<Record<string, { lat: number; lng: number } | null>>({});
  const locked = settings.houses_locked;
  // Husker hvor langt ned i listen man var, så «Alle hus» tar en tilbake dit.
  const listScroll = useRef<number | null>(null);

  function open(id: string) {
    listScroll.current = window.scrollY;
    setSelected(id);
  }

  // Et hus åpnes alltid øverst (med bildet); tilbake til listen gir samme posisjon som før.
  useLayoutEffect(() => {
    if (selected) window.scrollTo({ top: 0, behavior: "instant" });
    else if (listScroll.current != null) {
      window.scrollTo({ top: listScroll.current, behavior: "instant" });
      listScroll.current = null;
    }
  }, [selected]);

  // Hus uten koordinater (lagt inn før kartet fantes): slå opp stedsnavnet og lagre det om man kan.
  useEffect(() => {
    let alive = true;
    for (const h of houses.rows) {
      if (h.lat != null || !h.location || h.id in looked) continue;
      geocode(h.location).then(async (p) => {
        if (!alive) return;
        setLooked((prev) => ({ ...prev, [h.id]: p ? { lat: p.lat, lng: p.lng } : null }));
        if (p && (h.created_by === userId || isOrganizer)) {
          await supabase.from("houses").update({ lat: p.lat, lng: p.lng }).eq("id", h.id);
        }
      });
    }
    return () => {
      alive = false;
    };
  }, [houses.rows, looked, userId, isOrganizer]);

  useEffect(() => {
    supabase.rpc("budget_range").then(({ data }) => setBudgetMin(data?.[0]?.min_amount ?? null));
  }, []);

  const avgW = useMemo(() => averageWeights(criteria.rows, weights.rows), [criteria.rows, weights.rows]);

  const list = useMemo(() => {
    // Husnummeret følger presentasjonen. Hus uten nummer får de neste ledige, i rekkefølgen de ble lagt inn.
    let next = Math.max(0, ...houses.rows.map((h) => h.number ?? 0));
    const numbers = new Map(
      [...houses.rows]
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((h) => [h.id, h.number ?? ++next]),
    );
    const items = houses.rows.map((h) => {
      const rs = ratings.rows.filter((r) => r.house_id === h.id);
      return {
        house: h,
        num: numbers.get(h.id) ?? 0,
        avg: rs.length ? rs.reduce((s, r) => s + r.stars, 0) / rs.length : 0,
        votes: rs.length,
        mine: rs.find((r) => r.user_id === userId)?.stars ?? 0,
        score: groupScore(h.id, avgW, scores.rows),
        comments: comments.rows.filter((c) => c.house_id === h.id).length,
        perPerson: h.price_week != null ? h.price_week / GROUP_SIZE : null,
      };
    });
    items.sort((a, b) => {
      if (sort === "nummer") return a.num - b.num;
      if (sort === "stjerner") return b.avg - a.avg || b.votes - a.votes;
      if (sort === "score") return (b.score ?? -1) - (a.score ?? -1);
      if (sort === "pris") return (a.house.price_week ?? Infinity) - (b.house.price_week ?? Infinity);
      return b.house.created_at.localeCompare(a.house.created_at);
    });
    return items;
  }, [houses.rows, ratings.rows, scores.rows, comments.rows, avgW, userId, sort]);

  const coords = (h: House) => (h.lat != null && h.lng != null ? { lat: h.lat, lng: h.lng } : (looked[h.id] ?? null));
  const pins: MapHouse[] = list.flatMap((item) => {
    const c = coords(item.house);
    return c
      ? [{
          id: item.house.id,
          n: item.num,
          name: item.house.name,
          location: item.house.location,
          lat: c.lat,
          lng: c.lng,
          proposer: nameOf(item.house.created_by),
          chosen: settings.chosen_house === item.house.id,
          image: safeUrl(item.house.image_url),
          price: item.house.price_week != null ? kr(item.house.price_week) + " / uke" : null,
        }]
      : [];
  });
  const offMap = list.filter((item) => !coords(item.house));

  // Stemmer og poeng vises med en gang (optimistisk); hentes på nytt bare om lagringen feiler.
  async function rate(houseId: string, stars: number) {
    setError(null);
    ratings.setRows((prev) => [
      ...prev.filter((r) => !(r.user_id === userId && r.house_id === houseId)),
      ...(stars ? [{ user_id: userId, house_id: houseId, stars }] : []),
    ]);
    const { error } = stars
      ? await supabase.from("house_ratings").upsert({ user_id: userId, house_id: houseId, stars })
      : await supabase.from("house_ratings").delete().eq("user_id", userId).eq("house_id", houseId);
    if (error) {
      setError("Kunne ikke lagre stemmen: " + error.message);
      ratings.reload();
    }
  }

  async function setScore(houseId: string, criterionId: string, score: number) {
    scores.setRows((prev) => [
      ...prev.filter((x) => !(x.house_id === houseId && x.criterion_id === criterionId)),
      ...(score ? [{ house_id: houseId, criterion_id: criterionId, score }] : []),
    ]);
    const { error } = score
      ? await supabase.from("house_criteria_scores").upsert({ house_id: houseId, criterion_id: criterionId, score })
      : await supabase.from("house_criteria_scores").delete().eq("house_id", houseId).eq("criterion_id", criterionId);
    if (error) {
      setError(error.message);
      scores.reload();
    }
  }

  async function remove(h: House) {
    if (!confirm(`Slette «${h.name}» med alle stemmer og kommentarer?`)) return;
    const { error } = await supabase.from("houses").delete().eq("id", h.id);
    if (error) setError(error.message);
    else {
      setSelected(null);
      houses.reload();
    }
  }

  const current = list.find((i) => i.house.id === selected);

  if (editing)
    return (
      <HouseForm
        house={editing === "new" ? null : editing}
        onClose={(saved) => {
          setEditing(null);
          if (saved) houses.reload();
        }}
      />
    );

  if (current) {
    const h = current.house;
    const link = safeUrl(h.url);
    const gallery = houseImages(h);
    const img = gallery[0] ?? null;
    const canEdit = h.created_by === userId || isOrganizer;
    const pin = pins.find((p) => p.id === h.id);
    return (
      <>
        <button className="btn btn-small mb-5" onClick={() => setSelected(null)}>← Alle hus</button>
        {/* Mobil: bilde, tekst, kart under hverandre. PC: bilde og kart side om side over teksten. */}
        <div className="grid md:grid-cols-2 md:gap-4">
          {img && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt="" referrerPolicy="no-referrer" className="h-64 w-full rounded-t-md object-cover md:h-[440px] md:rounded-md" />
          )}
          {pin && (
            <div className={`order-3 mt-4 md:order-none md:mt-0 ${img ? "" : "md:col-span-2"}`}>
              <HouseMap houses={[pin]} activeId={h.id} className="h-[260px] md:h-[440px]" />
            </div>
          )}
          <div className={`card order-2 p-5 md:order-none md:col-span-2 md:mt-4 md:rounded-md md:p-8 ${img ? "rounded-t-none" : ""}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                {settings.chosen_house === h.id && <span className="chip mb-2 bg-olive text-white">Endelig valg</span>}
                <p className="eyebrow">Hus {current.num} · {h.location || "Sted ikke oppgitt"}</p>
                <h1 className="mt-1 text-[32px] leading-tight md:text-[44px]">{h.name}</h1>
                <Proposer name={nameOf(h.created_by)} when={h.created_at} />
              </div>
              {canEdit && (
                <div className="flex gap-2">
                  <button className="btn btn-small" onClick={() => setEditing(h)}>Rediger</button>
                  <button className="btn btn-small" onClick={() => remove(h)}>Slett</button>
                </div>
              )}
            </div>
            <Facts item={current} budgetMin={budgetMin} />
            {h.description && <p className="mt-5 max-w-3xl text-[17px] leading-relaxed whitespace-pre-wrap text-ink/85">{h.description}</p>}
            {link && (
              <a href={link} target="_blank" rel="noopener noreferrer" className="btn mt-5">
                Se annonsen ↗
              </a>
            )}
          </div>
        </div>

        {gallery.length > 1 && (
          <div className="card mt-4">
            <h2 className="mb-3 text-[22px]">Bilder <span className="text-base font-normal text-muted">· {gallery.length}</span></h2>
            <Gallery images={gallery} name={h.name} />
          </div>
        )}

        <ErrorNote message={error} />

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="card">
            <h2 className="text-[22px]">Din stemme</h2>
            <div className="mt-2 flex items-center gap-3">
              {locked ? <Stars value={current.mine} size="text-3xl" /> : <Stars value={current.mine} onChange={(v) => rate(h.id, v)} size="text-3xl" />}
              {locked && <span className="text-sm text-muted">Avstemningen er låst</span>}
            </div>
            <h3 className="label mt-5">Alle stemmer · {current.votes} av {profiles.length}</h3>
            <ul className="divide-y divide-line text-sm">
              {ratings.rows.filter((r) => r.house_id === h.id).map((r) => (
                <li key={r.user_id} className="flex items-center justify-between py-1.5">
                  {nameOf(r.user_id)} <Stars value={r.stars} size="text-base" />
                </li>
              ))}
              {current.votes === 0 && <li className="py-1.5 text-muted">Ingen har stemt ennå.</li>}
            </ul>
          </div>

          <div className="card">
            <h2 className="text-[22px]">Hvor godt treffer huset?</h2>
            <p className="mt-1 mb-3 text-sm text-muted">
              Felles vurdering fra 1 (dårlig) til 5 (veldig bra) per kriterium. Sammen med det gruppen vektlegger gir dette
              gruppescoren{current.score != null && <> – nå <b className="font-medium text-olive">{current.score} %</b></>}.
            </p>
            <ul className="space-y-1.5">
              {criteria.rows.map((c) => {
                const s = scores.rows.find((x) => x.house_id === h.id && x.criterion_id === c.id)?.score ?? 0;
                return (
                  <li key={c.id} className="flex items-center justify-between gap-2 text-sm">
                    <span>{c.name}</span>
                    <span className="inline-flex gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          onClick={() => setScore(h.id, c.id, n === s ? 0 : n)}
                          aria-label={`${c.name}: ${n}`}
                          className={`h-8 w-8 rounded-full text-xs font-semibold transition-[background-color,color,transform] duration-150 active:scale-90 ${n <= s ? "bg-olive text-white" : "bg-black/[0.05] text-muted hover:bg-black/[0.09]"}`}
                        >
                          {n}
                        </button>
                      ))}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="card mt-4">
          <h2 className="mb-3 text-[22px]">Kommentarer</h2>
          <CommentThread houseId={h.id} placeholder={`Hva synes du om ${h.name}?`} />
        </div>
      </>
    );
  }

  return (
    <>
      <PageTitle
        eyebrow="Hvor skal vi bo"
        title="Feriehus"
        intro="Foreslå hus, gi stjerner og diskuter. Gruppescoren viser hvor godt huset treffer det gruppen har sagt er viktig."
        action={<button className="btn btn-primary" onClick={() => setEditing("new")}>Foreslå hus</button>}
      />
      {locked && <Notice>Husavstemningen er låst av arrangøren.</Notice>}
      {!locked && settings.house_deadline && (
        <Notice>Frist for å stemme på hus: <b className="font-medium">{formatDate(settings.house_deadline)}</b></Notice>
      )}
      <ErrorNote message={error || houses.error} />

      {list.length > 0 && (
        <section className="mb-8">
          <HouseMap houses={pins} activeId={hovered} onSelect={open} />
          <p className="mt-2 text-xs text-muted">
            Tallene på kartet hører til husene under. Trykk på en nål for å se hvem som foreslo huset.
            {offMap.length > 0 && <> Ikke på kartet ennå: {offMap.map((i) => i.house.name).join(", ")}.</>}
          </p>
        </section>
      )}

      {list.length > 1 && (
        <label className="mb-4 flex items-center gap-3 text-sm text-muted">
          <span className="label mb-0">Sorter etter</span>
          <select className="input w-auto py-1.5" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="nummer">Husnummer</option>
            <option value="stjerner">Flest stjerner</option>
            <option value="score">Gruppescore</option>
            <option value="pris">Lavest pris</option>
            <option value="nyeste">Nyeste</option>
          </select>
        </label>
      )}

      {!houses.loading && list.length === 0 && <Empty>Ingen hus er foreslått ennå. Fant du et fint sted? Legg det inn!</Empty>}

      <div className="grid gap-5 sm:grid-cols-2">
        {list.map((item) => {
          const h = item.house;
          const img = houseImages(h)[0] ?? null;
          return (
            <article
              key={h.id}
              className="card group flex flex-col overflow-hidden p-0 transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgba(0,0,0,0.04),0_20px_40px_-16px_rgba(0,0,0,0.22)]"
              onMouseEnter={() => setHovered(h.id)}
              onMouseLeave={() => setHovered(null)}
            >
              <button onClick={() => open(h.id)} className="pressable text-left">
                <div className="relative overflow-hidden">
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="" referrerPolicy="no-referrer" className="h-48 w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]" />
                  ) : (
                    <div className="flex h-48 items-center justify-center bg-gradient-to-br from-[#ffe7d1] to-[#d9ecff] text-[28px] font-semibold tracking-[-0.03em] text-ink/40">Villa</div>
                  )}
                  <span className={`absolute top-3 left-3 flex h-8 w-8 items-center justify-center glass rounded-full text-[13px] font-semibold ${settings.chosen_house === h.id ? "text-olive" : "text-ink"}`}>
                    {item.num}
                  </span>
                </div>
                <div className="px-5 pt-4">
                  {settings.chosen_house === h.id && <span className="chip mb-2 bg-olive text-white">Endelig valg</span>}
                  <p className="eyebrow">{h.location || "Sted ikke oppgitt"}</p>
                  <h2 className="mt-0.5 text-[21px] leading-snug">{h.name}</h2>
                  <Proposer name={nameOf(h.created_by)} />
                  <Facts item={item} budgetMin={budgetMin} compact />
                </div>
              </button>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-black/[0.06] px-5 py-3">
                <div>
                  <p className="label mb-0.5">Din stemme</p>
                  {locked ? <Stars value={item.mine} /> : <Stars value={item.mine} onChange={(v) => rate(h.id, v)} />}
                </div>
                <div className="text-right text-xs text-muted">
                  <p>
                    Snitt <b className="font-medium text-ink">{item.votes ? item.avg.toFixed(1) : "–"}</b> · {item.votes} {item.votes === 1 ? "stemme" : "stemmer"}
                  </p>
                  <p className="mt-0.5">
                    {item.score != null && <>Gruppescore <b className="font-medium text-olive">{item.score} %</b> · </>}
                    {item.comments} {item.comments === 1 ? "kommentar" : "kommentarer"}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return <p className="mb-5 rounded-sm bg-sun/[0.14] px-4 py-2.5 text-sm text-[#8a4b00]">{children}</p>;
}

function Proposer({ name, when }: { name: string; when?: string }) {
  return (
    <p className="mt-2 flex items-center gap-2 text-sm text-muted">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-b from-[#a5a5ab] to-[#86868b] text-[12px] font-semibold text-white">
        {name.slice(0, 1).toUpperCase()}
      </span>
      <span>
        Foreslått av <span className="font-medium text-ink">{name}</span>
        {when && <> · {formatDate(when.slice(0, 10))}</>}
      </span>
    </p>
  );
}

type Item = { house: House; perPerson: number | null };

function Facts({ item, budgetMin, compact }: { item: Item; budgetMin: number | null; compact?: boolean }) {
  const h = item.house;
  return (
    <div className={`flex flex-wrap gap-1.5 ${compact ? "mt-3 mb-4" : "mt-5"}`}>
      {h.price_week != null && <span className="chip">{kr(h.price_week)} / uke</span>}
      {item.perPerson != null && <span className="chip">= {kr(item.perPerson)} per person (med {GROUP_SIZE} stk)</span>}
      {h.beds != null && <span className="chip">{h.beds} soveplasser</span>}
      {h.bedrooms != null && <span className="chip">{h.bedrooms} soverom</span>}
      {h.beach_m != null && <span className="chip">{h.beach_m >= 1000 ? (h.beach_m / 1000).toLocaleString("nb-NO") + " km" : h.beach_m + " m"} til strand</span>}
      {h.pool && <span className="chip">Basseng</span>}
      {item.perPerson != null && budgetMin != null && (
        item.perPerson <= budgetMin ? (
          <span className="chip border-olive/40 bg-olive/10 text-olive">Innenfor alles budsjett</span>
        ) : (
          <span className="chip bg-sun/[0.16] text-[#8a4b00]">Over budsjettet til noen</span>
        )
      )}
    </div>
  );
}

function HouseForm({ house, onClose }: { house: House | null; onClose: (saved: boolean) => void }) {
  const { userId, profile } = useApp();
  const [f, setF] = useState({
    name: house?.name ?? "",
    url: house?.url ?? "",
    image_url: house?.image_url ?? "",
    images: (house?.images ?? []).join("\n"),
    location: house?.location ?? "",
    price_week: house?.price_week?.toString() ?? "",
    beds: house?.beds?.toString() ?? "",
    bedrooms: house?.bedrooms?.toString() ?? "",
    beach_m: house?.beach_m?.toString() ?? "",
    pool: house?.pool ?? false,
    description: house?.description ?? "",
  });
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(
    house?.lat != null && house?.lng != null ? { lat: house.lat, lng: house.lng } : null,
  );
  const [place, setPlace] = useState<{ state: "idle" | "loading" | "ok" | "failed"; note?: string }>({ state: "idle" });
  const [lastPlace, setLastPlace] = useState(house?.location ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ state: "idle" | "loading" | "ok" | "failed"; note?: string }>({ state: "idle" });
  const [lastFetched, setLastFetched] = useState("");

  /** Plasserer huset på kartet ut fra stedsnavnet. */
  async function findPlace(raw: string) {
    const q = raw.trim();
    if (!q || (q === lastPlace && pos)) return;
    setLastPlace(q);
    setPlace({ state: "loading" });
    const p = await geocode(q);
    if (p) {
      setPos({ lat: p.lat, lng: p.lng });
      setPlace({ state: "ok", note: `Plassert ved ${p.label.split(",").slice(0, 3).join(",")}. Trykk i kartet for å flytte nålen.` });
    } else {
      setPlace({ state: "failed", note: "Fant ikke stedet automatisk – trykk i kartet der huset ligger." });
    }
  }

  /** Henter tittel og bilde fra annonsen og fyller ut feltene som fortsatt er tomme. */
  async function fetchFromLink(raw: string) {
    const url = raw.trim();
    if (!safeUrl(url) || url === lastFetched) return;
    setLastFetched(url);
    setPreview({ state: "loading" });
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/lenke", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ url }),
      });
      const info = (await res.json()) as { title?: string | null; image?: string | null };
      if (!res.ok || (!info.title && !info.image)) throw new Error();
      const got: string[] = [];
      setF((prev) => {
        const next = { ...prev };
        if (info.title && !prev.name.trim()) next.name = info.title;
        if (info.image && !prev.image_url.trim()) next.image_url = info.image;
        return next;
      });
      if (info.title) got.push("tittel");
      if (info.image) got.push("bilde");
      setPreview({ state: "ok", note: `Hentet ${got.join(" og ")} fra annonsen – sjekk at det stemmer.` });
    } catch {
      setPreview({ state: "failed", note: "Fikk ikke hentet tittel og bilde fra denne siden – fyll inn selv." });
    }
  }
  const num = (s: string) => {
    const cleaned = s.replace(/[\s ]/g, "").replace(",", ".");
    return cleaned === "" ? null : Number(cleaned);
  };
  const text = (s: string) => s.trim() || null;
  const round = (n: number | null) => (n == null ? null : Math.round(n));

  async function submit(e: FormEvent) {
    e.preventDefault();
    for (const [label, v] of [["Lenke", f.url], ["Bilde-lenke", f.image_url]] as const) {
      if (v.trim() && !safeUrl(v.trim())) return setError(`${label} må starte med http:// eller https://`);
    }
    const images = f.images.split(/\s+/).filter(Boolean);
    if (images.some((u) => !safeUrl(u))) return setError("Alle bildelenkene må starte med http:// eller https://");
    for (const [label, v] of [["Pris", f.price_week], ["Avstand til strand", f.beach_m], ["Soveplasser", f.beds], ["Soverom", f.bedrooms]] as const) {
      const n = num(v);
      if (n != null && (!Number.isFinite(n) || n < 0)) return setError(`${label} må være et tall.`);
    }
    setBusy(true);
    // Har stedet endret seg uten at det er slått opp ennå? Prøv før lagring.
    let coords = pos;
    if (!coords && f.location.trim()) {
      const p = await geocode(f.location);
      if (p) coords = { lat: p.lat, lng: p.lng };
    }
    const row = {
      name: f.name.trim(),
      url: text(f.url),
      image_url: text(f.image_url) ?? images[0] ?? null,
      images,
      location: text(f.location),
      price_week: num(f.price_week),
      beds: round(num(f.beds)),
      bedrooms: round(num(f.bedrooms)),
      beach_m: round(num(f.beach_m)),
      pool: f.pool,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
      description: text(f.description),
    };
    const { error } = house
      ? await supabase.from("houses").update(row).eq("id", house.id)
      : await supabase.from("houses").insert({ ...row, created_by: userId });
    setBusy(false);
    if (error) return setError("Kunne ikke lagre: " + error.message);
    if (!house) {
      sendNotification("hus", `Nytt husforslag: ${row.name}`, `${profile.name} har foreslått huset «${row.name}»${row.location ? " i " + row.location : ""}. Gå inn og gi din stemme!`, "/hus");
    }
    onClose(true);
  }

  const field = (key: keyof typeof f, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="label" htmlFor={key}>{label}</label>
      <input id={key} className="input" value={f[key] as string} onChange={(e) => setF({ ...f, [key]: e.target.value })} {...props} />
    </div>
  );

  return (
    <form onSubmit={submit} className="card mx-auto max-w-xl space-y-4 md:p-8">
      <div>
        <p className="eyebrow">{house ? "Endre forslag" : "Nytt forslag"}</p>
        <h1 className="mt-1 text-4xl">{house ? "Rediger hus" : "Foreslå et hus"}</h1>
      </div>
      {field("url", "Lenke til annonsen", {
        type: "url",
        placeholder: "https://… (lim inn, så hentes tittel og bilde)",
        onBlur: (e) => fetchFromLink(e.target.value),
        onPaste: (e) => fetchFromLink(e.clipboardData.getData("text")),
      })}
      {preview.state === "loading" && <p className="text-sm text-muted">Henter tittel og bilde fra annonsen …</p>}
      {preview.note && <p className={`text-sm ${preview.state === "ok" ? "text-olive" : "text-muted"}`}>{preview.note}</p>}
      {field("name", "Navn på huset *", { required: true, placeholder: "Villa Limone" })}
      {field("location", "Sted", { placeholder: "Sperlonga, Lazio", onBlur: (e) => findPlace(e.target.value) })}
      <div>
        {place.state === "loading" && <p className="mb-2 text-sm text-muted">Finner stedet på kartet …</p>}
        {place.note && <p className={`mb-2 text-sm ${place.state === "ok" ? "text-olive" : "text-muted"}`}>{place.note}</p>}
        {!pos && place.state === "idle" && <p className="mb-2 text-sm text-muted">Skriv inn stedet, så plasseres huset på kartet. Du kan også trykke i kartet.</p>}
        <HouseMap
          houses={pos ? [{ id: "ny", n: 1, name: f.name || "Huset", location: f.location, lat: pos.lat, lng: pos.lng, proposer: profile.name, chosen: false, image: null, price: null }] : []}
          onPick={(lat, lng) => {
            setPos({ lat, lng });
            setPlace({ state: "ok", note: "Nålen er flyttet. Trykk på nytt for å justere." });
          }}
          className="h-[240px]"
        />
      </div>
      {field("image_url", "Lenke til et bilde", { type: "url", placeholder: "https://… (høyreklikk på et bilde → kopier bildeadresse)" })}
      {safeUrl(f.image_url.trim()) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={f.image_url.trim()} alt="Forhåndsvisning av bildet" referrerPolicy="no-referrer" className="h-44 w-full rounded-sm object-cover" />
      )}
      <div>
        <label className="label" htmlFor="images">Flere bilder (én lenke per linje, valgfritt)</label>
        <textarea id="images" rows={3} className="input" value={f.images} onChange={(e) => setF({ ...f, images: e.target.value })} placeholder="https://…" />
        <p className="mt-1 text-xs text-muted">Vises som bildegalleri på husets side. Det første bildet brukes som hovedbilde.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {field("price_week", "Pris per uke (kr)", { inputMode: "decimal" })}
        {field("beach_m", "Til strand (meter)", { inputMode: "numeric" })}
        {field("beds", "Soveplasser", { inputMode: "numeric" })}
        {field("bedrooms", "Soverom", { inputMode: "numeric" })}
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-5 w-5 accent-ink" checked={f.pool} onChange={(e) => setF({ ...f, pool: e.target.checked })} />
        Har badebasseng
      </label>
      <div>
        <label className="label" htmlFor="description">Beskrivelse / hvorfor dette huset?</label>
        <textarea id="description" rows={4} className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </div>
      <ErrorNote message={error} />
      <div className="flex gap-2 pt-1">
        <button className="btn btn-primary" disabled={busy}>{busy ? "Lagrer …" : "Lagre"}</button>
        <button type="button" className="btn" onClick={() => onClose(false)}>Avbryt</button>
      </div>
    </form>
  );
}
