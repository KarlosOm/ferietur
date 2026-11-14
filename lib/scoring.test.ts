import { test } from "node:test";
import assert from "node:assert/strict";
import { averageWeights, bestWeeks, groupScore } from "./scoring.ts";
import { daysBetween } from "./dates.ts";
import type { Availability, Status } from "./types.ts";

function mark(user: string, start: string, end: string, status: Status): Availability[] {
  return daysBetween(start, end).map((day) => ({ user_id: user, day, status }));
}

test("bestWeeks velger uken der flest kan", () => {
  const av = [
    ...mark("a", "2027-07-01", "2027-07-31", "kan"),
    ...mark("b", "2027-07-10", "2027-07-20", "kan"),
    ...mark("c", "2027-07-12", "2027-07-18", "helst"),
  ];
  const res = bestWeeks(av, "2027-07-01", "2027-07-31", 7);
  assert.equal(res[0].start, "2027-07-12");
  assert.equal(res[0].end, "2027-07-18");
  assert.deepEqual(res[0].canAll.sort(), ["a", "b", "c"]);
  assert.equal(res[0].preferred, 7);
});

test("bestWeeks: «ikke» eller umarkert dag diskvalifiserer deltageren", () => {
  const av = [
    ...mark("a", "2027-07-01", "2027-07-07", "kan"),
    ...mark("b", "2027-07-01", "2027-07-06", "kan"),
    ...mark("b", "2027-07-07", "2027-07-07", "ikke"),
  ];
  const res = bestWeeks(av, "2027-07-01", "2027-07-07", 7);
  assert.equal(res.length, 1);
  assert.deepEqual(res[0].canAll, ["a"]);
});

test("bestWeeks: «helst» avgjør når like mange kan, og forslagene spres", () => {
  const av = [
    ...mark("a", "2027-07-01", "2027-07-31", "kan"),
    ...mark("a", "2027-07-20", "2027-07-26", "helst"),
  ];
  const res = bestWeeks(av, "2027-07-01", "2027-07-31", 7);
  assert.equal(res[0].start, "2027-07-20");
  for (let i = 1; i < res.length; i++) {
    for (let j = 0; j < i; j++) {
      assert.ok(Math.abs(Date.parse(res[i].start) - Date.parse(res[j].start)) >= 3 * 86400000);
    }
  }
});

test("bestWeeks: tom liste uten data eller når perioden er for kort", () => {
  assert.deepEqual(bestWeeks([], "2027-07-01", "2027-07-31"), []);
  assert.deepEqual(bestWeeks(mark("a", "2027-07-01", "2027-07-03", "kan"), "2027-07-01", "2027-07-03", 7), []);
});

test("groupScore vekter kriterier etter gruppens snitt", () => {
  const criteria = [
    { id: "strand", name: "Strand", sort: 1 },
    { id: "basseng", name: "Basseng", sort: 2 },
    { id: "pris", name: "Pris", sort: 3 },
  ];
  const weights = [
    { user_id: "a", criterion_id: "strand", weight: 5 },
    { user_id: "b", criterion_id: "strand", weight: 3 },
    { user_id: "a", criterion_id: "basseng", weight: 0 },
    { user_id: "a", criterion_id: "pris", weight: 2 },
  ];
  const avg = averageWeights(criteria, weights);
  assert.equal(avg.get("strand"), 4);
  assert.equal(avg.get("basseng"), 0);
  const scores = [
    { house_id: "h1", criterion_id: "strand", score: 5 },
    { house_id: "h1", criterion_id: "basseng", score: 1 },
    { house_id: "h1", criterion_id: "pris", score: 2 },
    { house_id: "h2", criterion_id: "strand", score: 1 },
  ];
  // h1: (4*5 + 2*2) / (4*5 + 2*5) = 24/30 = 80 %. Basseng har vekt 0 og teller ikke.
  assert.equal(groupScore("h1", avg, scores), 80);
  assert.equal(groupScore("h2", avg, scores), 20);
  assert.equal(groupScore("h3", avg, scores), null);
});
