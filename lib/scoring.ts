import { addDays, daysBetween } from "./dates.ts";
import type { Availability, Criterion, CriterionScore, Weight } from "./types.ts";

export type WeekOption = {
  start: string;
  end: string;
  /** Deltagere som kan alle dagene */
  canAll: string[];
  /** Antall «helst»-dager totalt blant dem som kan */
  preferred: number;
};

/**
 * Finner de beste sammenhengende periodene på `length` dager innenfor [periodStart, periodEnd].
 * En deltager teller bare hvis hen har markert «kan» eller «helst» på alle dagene.
 * Sorteres etter flest som kan, deretter flest «helst»-dager, deretter tidligst.
 * Perioder som starter nærmere enn 3 dager fra en bedre periode utelates, så listen blir variert.
 */
export function bestWeeks(
  availability: Availability[],
  periodStart: string,
  periodEnd: string,
  length = 7,
  max = 5,
): WeekOption[] {
  const byUser = new Map<string, Map<string, string>>();
  for (const a of availability) {
    if (!byUser.has(a.user_id)) byUser.set(a.user_id, new Map());
    byUser.get(a.user_id)!.set(a.day, a.status);
  }

  const options: WeekOption[] = [];
  for (let start = periodStart; addDays(start, length - 1) <= periodEnd; start = addDays(start, 1)) {
    const days = daysBetween(start, addDays(start, length - 1));
    const canAll: string[] = [];
    let preferred = 0;
    for (const [userId, map] of byUser) {
      let ok = true;
      let pref = 0;
      for (const d of days) {
        const s = map.get(d);
        if (s === "helst") pref++;
        else if (s !== "kan") {
          ok = false;
          break;
        }
      }
      if (ok) {
        canAll.push(userId);
        preferred += pref;
      }
    }
    if (canAll.length > 0) options.push({ start, end: days[days.length - 1], canAll, preferred });
  }

  options.sort(
    (a, b) => b.canAll.length - a.canAll.length || b.preferred - a.preferred || a.start.localeCompare(b.start),
  );

  const picked: WeekOption[] = [];
  for (const o of options) {
    if (picked.length >= max) break;
    const tooClose = picked.some((p) => Math.abs(dayDiff(p.start, o.start)) < 3);
    if (!tooClose) picked.push(o);
  }
  return picked;
}

function dayDiff(a: string, b: string): number {
  return Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
}

/** Gjennomsnittlig vekt (0–5) per kriterium blant dem som har svart. */
export function averageWeights(criteria: Criterion[], weights: Weight[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const c of criteria) {
    const ws = weights.filter((w) => w.criterion_id === c.id);
    if (ws.length) out.set(c.id, ws.reduce((s, w) => s + w.weight, 0) / ws.length);
  }
  return out;
}

/**
 * Gruppescore 0–100 for et hus: hvor godt huset treffer det gruppen vektlegger.
 * Bare kriterier som både har en gruppevekt > 0 og en vurdering for huset teller.
 * Returnerer null når det ikke finnes grunnlag.
 */
export function groupScore(
  houseId: string,
  avgWeights: Map<string, number>,
  scores: CriterionScore[],
): number | null {
  let sum = 0;
  let max = 0;
  for (const s of scores) {
    if (s.house_id !== houseId) continue;
    const w = avgWeights.get(s.criterion_id);
    if (!w) continue;
    sum += w * s.score;
    max += w * 5;
  }
  return max > 0 ? Math.round((sum / max) * 100) : null;
}
