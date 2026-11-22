/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Demomodus: en liten etterligning av Supabase-klienten som lagrer alt i nettleseren (localStorage).
 * Brukes bare når NEXT_PUBLIC_DEMO=1, for å se og teste siden uten database. Ingenting deles med andre.
 */

import { REAL_HOUSES } from "./real-houses";
import { UTKAST_HUS } from "./utkast";

type Row = Record<string, any>;
type Db = Record<string, Row[]>;

const KEY = "italia-demo-v5";
const ME = "00000000-0000-4000-8000-000000000001";
const ANNA = "00000000-0000-4000-8000-000000000002";
const PER = "00000000-0000-4000-8000-000000000003";
const NORA = "00000000-0000-4000-8000-000000000004";
const JONAS = "00000000-0000-4000-8000-000000000005";

const PRIMARY: Record<string, string[]> = {
  availability: ["user_id", "day"],
  house_ratings: ["user_id", "house_id"],
  criteria_weights: ["user_id", "criterion_id"],
  house_criteria_scores: ["house_id", "criterion_id"],
  budgets: ["user_id"],
  travel_plans: ["user_id"],
  activity_votes: ["activity_id", "user_id"],
  invites: ["email"],
  invite_link: ["id"],
};

function uuid(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2);
}

function seed(): Db {
  const now = Date.now();
  const ago = (h: number) => new Date(now - h * 3600000).toISOString();
  const year = new Date().getFullYear() + 1;
  const d = (m: number, day: number) => `${year}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const range = (user: string, m: number, from: number, to: number, status: string) =>
    Array.from({ length: to - from + 1 }, (_, i) => ({ user_id: user, day: d(m, from + i), status }));
  const person = (id: string, name: string, adults: number, children: number) => ({
    id, email: name.toLowerCase() + "@eksempel.no", name, adults, children, notify: true, last_seen: ago(30), created_at: ago(200), party_of: null as string | null,
  });
  const crit = ["Kort vei til stranden", "Badebasseng", "Lav pris", "Nok soverom og plass", "Nær by og restauranter", "Utsikt og uteområde"].map(
    (name, i) => ({ id: "c" + (i + 1), name, sort: i + 1 }),
  );
  const h1 = "n-itd016", h2 = "n-isa127", h3 = "n-ill176";
  return {
    profiles: [person(ME, "Demo", 2, 1), person(ANNA, "Anna", 2, 2), person(PER, "Per", 1, 0), person(NORA, "Nora", 2, 0), { ...person(JONAS, "Jonas", 0, 0), party_of: NORA }],
    invites: [
      { email: "demo@eksempel.no", is_organizer: true },
      { email: "anna@eksempel.no", is_organizer: false },
      { email: "per@eksempel.no", is_organizer: false },
      { email: "nora@eksempel.no", is_organizer: false },
      { email: "jonas@eksempel.no", is_organizer: false },
      { email: "ola@eksempel.no", is_organizer: false },
    ],
    trip_settings: [{
      id: 1, period_start: d(6, 20), period_end: d(8, 10), dates_deadline: d(1, 15), house_deadline: d(2, 1),
      dates_locked: false, houses_locked: false, chosen_start: null, chosen_end: null, chosen_house: null,
    }],
    availability: [
      ...range(ANNA, 7, 1, 25, "kan"), ...range(ANNA, 7, 10, 17, "helst"),
      ...range(PER, 7, 5, 31, "kan"), ...range(PER, 6, 20, 30, "ikke"),
      ...range(NORA, 7, 8, 20, "helst"), ...range(NORA, 8, 1, 10, "kan"),
    ].filter((a, i, all) => all.findLastIndex((b) => b.user_id === a.user_id && b.day === a.day) === i),
    houses: [
      ...REAL_HOUSES.map((h, i) => ({ ...h, created_by: [ANNA, PER, NORA][i % 3], created_at: ago(72 - i * 7) })),
      // Husene gruppen har valgt ut (Utkast 1 og 2), foreslått av arrangøren
      ...UTKAST_HUS.map((h, i) => ({ ...h, created_by: ME, created_at: ago(2 - i * 0.1) })),
    ],
    house_ratings: [
      { user_id: ANNA, house_id: h1, stars: 5 }, { user_id: PER, house_id: h1, stars: 4 }, { user_id: NORA, house_id: h1, stars: 4 },
      { user_id: ANNA, house_id: h2, stars: 3 }, { user_id: PER, house_id: h2, stars: 5 },
      { user_id: NORA, house_id: h3, stars: 5 },
    ],
    criteria: crit,
    criteria_weights: [
      ...[5, 4, 2, 4, 3, 3].map((weight, i) => ({ user_id: ANNA, criterion_id: "c" + (i + 1), weight })),
      ...[2, 5, 4, 3, 2, 5].map((weight, i) => ({ user_id: PER, criterion_id: "c" + (i + 1), weight })),
      ...[5, 1, 4, 3, 5, 2].map((weight, i) => ({ user_id: NORA, criterion_id: "c" + (i + 1), weight })),
    ],
    house_criteria_scores: [
      ...[4, 5, 2, 5, 4, 5].map((score, i) => ({ house_id: h1, criterion_id: "c" + (i + 1), score })),
      ...[1, 5, 3, 4, 2, 5].map((score, i) => ({ house_id: h2, criterion_id: "c" + (i + 1), score })),
      ...[5, 1, 4, 3, 5, 3].map((score, i) => ({ house_id: h3, criterion_id: "c" + (i + 1), score })),
    ],
    comments: [
      { id: uuid(), user_id: ANNA, house_id: null, body: "Så gøy at vi endelig får til dette! Juli passer best for oss.", created_at: ago(70) },
      { id: uuid(), user_id: PER, house_id: h1, body: "Ser nydelig ut, men er det nok parkering til to biler?", created_at: ago(30) },
      { id: uuid(), user_id: NORA, house_id: h3, body: "Utsikten fra terrassene ser fantastisk ut 😍", created_at: ago(4) },
    ],
    budgets: [{ user_id: ANNA, max_per_person: 5000 }, { user_id: PER, max_per_person: 3500 }, { user_id: NORA, max_per_person: 4500 }],
    travel_plans: [{ user_id: ANNA, from_place: "Oslo", arrival: "11. juli kl. 13:10", departure: "18. juli kl. 15:40", flight_info: "Norwegian til Roma Fiumicino", has_car: true, free_seats: 1, note: null }],
    rooms: [],
    activities: [
      { id: "a1", created_by: PER, title: "Vinsmaking på en lokal gård", url: null, note: "Halvdagstur, passer for alle.", created_at: ago(20) },
      { id: "a2", created_by: NORA, title: "Båttur langs kysten", url: null, note: null, created_at: ago(3) },
    ],
    activity_votes: [{ activity_id: "a1", user_id: ANNA }, { activity_id: "a1", user_id: PER }, { activity_id: "a2", user_id: NORA }],
    tasks: [
      { id: "t1", created_by: ANNA, title: "Sjekke priser på leiebil", assignee: PER, due: d(3, 1), done: false, created_at: ago(20) },
      { id: "t2", created_by: ANNA, title: "Opprette felles planleggingsside", assignee: ME, due: null, done: true, created_at: ago(100) },
    ],
    events: [
      { id: uuid(), user_id: ANNA, text: "foreslo huset «Strandnært hus med oppvarmet basseng – Civitanova Marche»", link: "/hus", created_at: ago(51) },
      { id: uuid(), user_id: PER, text: "foreslo huset «Landsted med basseng og tennisbane – Martina Franca»", link: "/hus", created_at: ago(30) },
      { id: uuid(), user_id: PER, text: "foreslo aktiviteten «Vinsmaking på en lokal gård»", link: "/aktiviteter", created_at: ago(20) },
      { id: uuid(), user_id: PER, text: "foreslo huset «Hus med basseng og panoramautsikt – Corsanico (Versilia)»", link: "/hus", created_at: ago(23) },
      { id: uuid(), user_id: NORA, text: "kommenterte huset «Steinhus med havutsikt – Borgio Verezzi ved Finale Ligure»", link: "/hus", created_at: ago(4) },
    ],
  };
}

let db: Db | null = null;
const listeners = new Map<string, Set<() => void>>();

function load(): Db {
  if (db) return db;
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
    db = raw ? (JSON.parse(raw) as Db) : seed();
  } catch {
    db = seed();
  }
  return db!;
}

function changed(table: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // ignorer
  }
  setTimeout(() => listeners.get(table)?.forEach((fn) => fn()), 0);
}

function logEvent(table: string, row: Row) {
  const d = load();
  const add = (user_id: string, text: string, link: string) => {
    d.events.push({ id: uuid(), user_id, text, link, created_at: new Date().toISOString() });
    changed("events");
  };
  if (table === "houses") add(row.created_by, `foreslo huset «${row.name}»`, "/hus");
  if (table === "activities") add(row.created_by, `foreslo aktiviteten «${row.title}»`, "/aktiviteter");
  if (table === "tasks") add(row.created_by, `la til oppgaven «${row.title}»`, "/oppgaver");
  if (table === "comments") {
    const house = d.houses.find((h) => h.id === row.house_id);
    add(row.user_id, house ? `kommenterte huset «${house.name}»` : "skrev i diskusjonen", house ? "/hus" : "/diskusjon");
  }
}

class Query {
  private filters: ((r: Row) => boolean)[] = [];
  private sort: { col: string; asc: boolean } | null = null;
  private action: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private payload: any = null;
  private one = false;
  constructor(private table: string) {}

  select() { return this; }
  insert(rows: any) { this.action = "insert"; this.payload = rows; return this; }
  upsert(rows: any) { this.action = "upsert"; this.payload = rows; return this; }
  update(patch: any) { this.action = "update"; this.payload = patch; return this; }
  delete() { this.action = "delete"; return this; }
  eq(col: string, v: any) { this.filters.push((r) => r[col] === v); return this; }
  neq(col: string, v: any) { this.filters.push((r) => r[col] !== v); return this; }
  order(col: string, opts?: { ascending?: boolean }) { this.sort = { col, asc: opts?.ascending ?? true }; return this; }
  maybeSingle() { this.one = true; return this; }
  single() { this.one = true; return this; }

  then(resolve: (v: { data: any; error: null | { message: string } }) => void) {
    resolve(this.run());
  }

  private run(): { data: any; error: null } {
    const d = load();
    const rows = (d[this.table] ??= []);
    const match = (r: Row) => this.filters.every((f) => f(r));
    const withDefaults = (r: Row) => ({
      ...(PRIMARY[this.table] ? {} : { id: uuid() }),
      created_at: new Date().toISOString(),
      ...(this.table === "tasks" ? { done: false } : {}),
      ...(this.table === "rooms" ? { occupant_ids: [] } : {}),
      ...(this.table === "invites" ? { is_organizer: false } : {}),
      ...(this.table === "houses" ? { lat: null, lng: null } : {}),
      ...r,
    });
    if (this.action === "select") {
      let out = rows.filter(match);
      if (this.sort) {
        const { col, asc } = this.sort;
        out = [...out].sort((a, b) => (a[col] == null ? 1 : b[col] == null ? -1 : a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (asc ? 1 : -1));
      }
      return { data: this.one ? (out[0] ?? null) : out, error: null };
    }
    const list: Row[] = Array.isArray(this.payload) ? this.payload : [this.payload];
    if (this.action === "insert") {
      for (const r of list) {
        const row = withDefaults(r);
        rows.push(row);
        logEvent(this.table, row);
      }
    } else if (this.action === "upsert") {
      const keys = PRIMARY[this.table] ?? ["id"];
      for (const r of list) {
        const existing = rows.find((x) => keys.every((k) => x[k] === r[k]));
        if (existing) Object.assign(existing, r);
        else rows.push(withDefaults(r));
      }
    } else if (this.action === "update") {
      rows.filter(match).forEach((r) => Object.assign(r, this.payload));
    } else if (this.action === "delete") {
      d[this.table] = rows.filter((r) => !match(r));
      if (this.table === "houses") {
        const ids = new Set(d.houses.map((h) => h.id));
        for (const t of ["house_ratings", "house_criteria_scores", "comments", "rooms"]) {
          d[t] = d[t].filter((r) => r.house_id == null || ids.has(r.house_id));
        }
      }
    }
    changed(this.table);
    return { data: null, error: null };
  }
}

export function createDemoClient(): any {
  const session = { access_token: "demo", user: { id: ME, email: "demo@eksempel.no" } };
  return {
    auth: {
      onAuthStateChange(cb: (event: string, s: unknown) => void) {
        setTimeout(() => cb("INITIAL_SESSION", session), 0);
        return { data: { subscription: { unsubscribe() {} } } };
      },
      async getSession() { return { data: { session } }; },
      async signInWithOtp() { return { error: null }; },
      async signOut() {
        localStorage.removeItem(KEY);
        location.reload();
        return { error: null };
      },
    },
    from: (table: string) => new Query(table),
    async rpc(name: string, args?: Record<string, unknown>) {
      if (name === "set_party") {
        // Som set_party i databasen: personen og de som reiser med vedkommende flyttes inn i følget.
        const d = load();
        const user = args?.p_user as string;
        const party = (args?.p_party as string | null) ?? null;
        if (!party) {
          d.profiles = d.profiles.map((p) => (p.id === user ? { ...p, party_of: null } : p));
        } else {
          const target = d.profiles.find((p) => p.id === party);
          if (!target || party === user) return { data: null, error: { message: "Fant ikke deltageren" } };
          const host = target.party_of ?? target.id;
          if (host !== user) d.profiles = d.profiles.map((p) => (p.id === user || p.party_of === user ? { ...p, party_of: host } : p));
        }
        changed("profiles");
        return { data: null, error: null };
      }
      if (name === "budget_range") {
        const b = load().budgets.map((x) => Number(x.max_per_person));
        const enough = b.length >= 3;
        return { data: [{ min_amount: enough ? Math.min(...b) : null, max_amount: enough ? Math.max(...b) : null, n: b.length }], error: null };
      }
      return { data: true, error: null };
    },
    channel() {
      let table = "";
      let fn: (() => void) | null = null;
      const ch = {
        on(_type: string, filter: { table: string }, cb: () => void) { table = filter.table; fn = cb; return ch; },
        subscribe() {
          if (fn) {
            if (!listeners.has(table)) listeners.set(table, new Set());
            listeners.get(table)!.add(fn);
          }
          return ch;
        },
        _off() { if (fn) listeners.get(table)?.delete(fn); },
      };
      return ch;
    },
    removeChannel(ch: { _off: () => void }) { ch._off(); },
  };
}
