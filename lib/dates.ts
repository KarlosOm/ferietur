// Datoer håndteres som ISO-strenger (YYYY-MM-DD) og regnes i UTC for å unngå tidssoneglipp.

export function toDate(iso: string): Date {
  return new Date(iso + "T00:00:00Z");
}

export function toIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, n: number): string {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toIso(d);
}

export function daysBetween(start: string, end: string): string[] {
  const out: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function formatDate(iso: string | null | undefined, opts?: Intl.DateTimeFormatOptions): string {
  if (!iso) return "";
  return toDate(iso).toLocaleDateString("nb-NO", { timeZone: "UTC", ...(opts ?? { day: "numeric", month: "long" }) });
}

export function formatRange(start: string, end: string): string {
  return `${formatDate(start, { day: "numeric", month: "short" })} – ${formatDate(end, { day: "numeric", month: "short", year: "numeric" })}`;
}

export function timeAgo(ts: string): string {
  const s = Math.max(0, (Date.now() - new Date(ts).getTime()) / 1000);
  if (s < 60) return "nå nettopp";
  if (s < 3600) return `${Math.floor(s / 60)} min siden`;
  if (s < 86400) return `${Math.floor(s / 3600)} t siden`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d siden`;
  return new Date(ts).toLocaleDateString("nb-NO", { day: "numeric", month: "short" });
}
