import { test } from "node:test";
import assert from "node:assert/strict";
import { countHeads, joinNames, partyGroups, partyHosts } from "./party.ts";
import type { Profile } from "./types.ts";

const p = (id: string, party_of: string | null = null, name = id): Profile => ({
  id, email: id + "@x.no", name, adults: 1, children: 0, notify: true, last_seen: "", party_of,
});

test("hver påmeldt er én person", () => {
  assert.equal(countHeads([p("karl"), p("kari", "karl"), p("per")]), 3);
});

test("de som reiser sammen grupperes som et par, med den første øverst", () => {
  const groups = partyGroups([p("kari", "karl"), p("per"), p("karl")]);
  assert.deepEqual(groups.map((g) => g.map((x) => x.id)), [["karl", "kari"], ["per"]]);
});

test("kobling til en som ikke finnes, gir egen gruppe", () => {
  assert.deepEqual(partyGroups([p("kari", "borte")]).map((g) => g.map((x) => x.id)), [["kari"]]);
});

test("kan bare velge personer med navn som ikke selv er med i et følge", () => {
  const list = [p("karl"), p("kari", "karl"), p("ny", null, ""), p("meg")];
  assert.deepEqual(partyHosts(list, "meg").map((x) => x.id), ["karl"]);
});

test("navn settes sammen med «og»", () => {
  assert.equal(joinNames(["Nora", "Jonas"]), "Nora og Jonas");
  assert.equal(joinNames(["Anna", "Per", "Kari"]), "Anna, Per og Kari");
});
