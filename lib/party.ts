import type { Profile } from "./types";

/**
 * Antall personer totalt. Den som er med i en annens følge er allerede talt hos den andre –
 * men et følge telles aldri som færre enn verten pluss dem som har meldt seg inn i det.
 */
export function countHeads(profiles: Profile[]): number {
  const ids = new Set(profiles.map((p) => p.id));
  return profiles.reduce((n, p) => (p.party_of && ids.has(p.party_of) ? n : n + partySize(p, profiles).total), 0);
}

/** Følget til `host` slik det telles: oppgitt antall, men minst verten pluss dem som har meldt seg inn (som voksne). */
export function partySize(host: Profile, profiles: Profile[]): { adults: number; children: number; total: number } {
  const joined = profiles.filter((m) => m.party_of === host.id).length;
  const adults = Math.max(host.adults, 1 + joined); // de som logger inn er voksne
  return { adults, children: host.children, total: adults + host.children };
}

/** Hvem man kan velge å reise sammen med: andre som har navn og selv ikke er med i et annet følge. */
export function partyHosts(profiles: Profile[], me: string): Profile[] {
  return profiles.filter((p) => p.id !== me && p.name.trim() && !p.party_of);
}

/** De som har sagt at de er med i følget til `hostId`. */
export function partyMembers(profiles: Profile[], hostId: string): Profile[] {
  return profiles.filter((p) => p.party_of === hostId);
}

export function describeParty(p: Pick<Profile, "adults" | "children">): string {
  const a = `${p.adults} ${p.adults === 1 ? "voksen" : "voksne"}`;
  return p.children > 0 ? `${a}, ${p.children} barn` : a;
}
