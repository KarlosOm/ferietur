import type { Profile } from "./types";

/*
 * Alle melder seg på selv, så hver påmeldt er én person.
 * Den som reiser med noen velger den personen (party_of), og de vises som et par/følge.
 */

/** Antall personer totalt: én per påmeldt. */
export function countHeads(profiles: Profile[]): number {
  return profiles.length;
}

/** Hvem et følge samles rundt: den man har valgt, om vedkommende finnes – ellers en selv. */
export function hostIdOf(p: Profile, profiles: Profile[]): string {
  return p.party_of && profiles.some((h) => h.id === p.party_of && !h.party_of) ? p.party_of : p.id;
}

/** Påmeldte gruppert i par/følger, med den som meldte seg på først øverst i hver gruppe. */
export function partyGroups(profiles: Profile[]): Profile[][] {
  const groups = new Map<string, Profile[]>();
  for (const p of profiles) {
    const key = hostIdOf(p, profiles);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(p);
  }
  return [...groups.entries()].map(([key, list]) => [...list].sort((a, b) => (a.id === key ? -1 : b.id === key ? 1 : 0)));
}

/** Hvem man kan velge å reise sammen med: andre som har navn og selv ikke er med i et annet følge. */
export function partyHosts(profiles: Profile[], me: string): Profile[] {
  return profiles.filter((p) => p.id !== me && p.name.trim() && !p.party_of);
}

/** De som har sagt at de reiser med `hostId`. */
export function partyMembers(profiles: Profile[], hostId: string): Profile[] {
  return profiles.filter((p) => p.party_of === hostId);
}

/** «Nora og Jonas», «Anna, Per og Kari» */
export function joinNames(names: string[]): string {
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} og ${names[names.length - 1]}`;
}
