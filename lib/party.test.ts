import { test } from "node:test";
import assert from "node:assert/strict";
import { countHeads, partyHosts } from "./party.ts";
import type { Profile } from "./types.ts";

const p = (id: string, adults: number, children: number, party_of: string | null = null, name = id): Profile => ({
  id, email: id + "@x.no", name, adults, children, notify: true, last_seen: "", party_of,
});

test("den som er med i en annens følge telles ikke på nytt", () => {
  const karl = p("karl", 2, 0);
  const kjaereste = p("kari", 0, 0, "karl");
  const per = p("per", 1, 1);
  assert.equal(countHeads([karl, kjaereste, per]), 4);
});

test("følget telles minst som verten pluss dem som har meldt seg inn", () => {
  const per = p("per", 1, 0);
  const kari = p("kari", 0, 0, "per");
  assert.equal(countHeads([per, kari]), 2);
});

test("kan bare velge personer med navn som ikke selv er med i et følge", () => {
  const list = [p("karl", 2, 0), p("kari", 0, 0, "karl"), p("ny", 1, 0, null, ""), p("meg", 1, 0)];
  assert.deepEqual(partyHosts(list, "meg").map((x) => x.id), ["karl"]);
});
