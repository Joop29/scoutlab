import { buildReport } from "./report";
import type { AnswerKey, Answers, Attempt } from "./types";

const key: AnswerKey = { contesters: [1, 4], copiesLeft: 5, carrySide: "left", hitChance: 0.7, play: "roll" };
let nextSeed = 0;

/** A drill where `wrong` lists the question numbers missed. Seeds are unique unless given. */
function drill(wrong: number[], extra: Partial<Attempt> = {}, answers: Partial<Answers> = {}): Attempt {
  return {
    seed: nextSeed++,
    generatorVersion: 3,
    seconds: 30,
    answers: { contesters: [1, 4], copiesLeft: 5, carrySide: "left", play: "roll", ...answers },
    correct: [0, 1, 2, 3].map((q) => !wrong.includes(q)),
    key,
    finishedAt: "2026-12-27T00:00:00.000Z",
    ...extra,
  };
}
const many = (n: number, make: () => Attempt) => Array.from({ length: n }, make);
const report = (attempts: Attempt[]) => buildReport(attempts, [30, 15, 8]);

test("counts right answers per question and timer", () => {
  const r = report([drill([1]), drill([1, 2]), drill([], { seconds: 8 })]);
  expect(r.drills).toBe(3);
  expect(r.columns.map((c) => c.seconds)).toEqual([30, 15, 8]);
  expect(r.columns[0].tallies).toEqual([
    { right: 2, total: 2 },
    { right: 0, total: 2 },
    { right: 1, total: 2 },
    { right: 2, total: 2 },
  ]);
  expect(r.columns[1].tallies[0]).toEqual({ right: 0, total: 0 });
  expect(r.all[1]).toEqual({ right: 1, total: 3 });
});

test("only the first try at a lobby counts", () => {
  const r = report([drill([0], { seed: 900 }), drill([], { seed: 900 }), drill([], { seed: 900, generatorVersion: 2 })]);
  expect(r.drills).toBe(2); // the same seed in another version is another lobby
  expect(r.all[0]).toEqual({ right: 1, total: 2 });
});

test("a retired timer gets its own column, so columns add up", () => {
  const r = report([drill([], { seconds: 20 }), drill([])]);
  expect(r.columns.map((c) => c.seconds)).toEqual([30, 20, 15, 8]);
});

test("the weak spot waits for 10 drills", () => {
  expect(report(many(9, () => drill([1]))).weakSpot).toEqual({ kind: "waiting", drillsNeeded: 1 });
  expect(report(many(10, () => drill([1]))).weakSpot).toEqual({ kind: "found", questions: [1], right: 0, total: 10 });
  expect(report([]).weakSpot).toEqual({ kind: "waiting", drillsNeeded: 10 });
});

test("tied weak spots are all named, and a perfect record has none", () => {
  expect(report(many(10, () => drill([1, 3]))).weakSpot).toEqual({ kind: "found", questions: [1, 3], right: 0, total: 10 });
  expect(report(many(10, () => drill([]))).weakSpot).toEqual({ kind: "none" });
});

test("the count habit gives the usual direction and its average size", () => {
  const over = (n: number) => drill([1], {}, { copiesLeft: 5 + n });
  const under = drill([1], {}, { copiesLeft: 1 });
  expect(report([over(1), over(2), over(3), over(2), under]).countHabit).toEqual({
    lean: "tooMany",
    times: 4,
    misses: 5,
    averageOff: 2,
  });
});

test("counting too few is reported as too few", () => {
  const off = (copiesLeft: number) => drill([1], {}, { copiesLeft });
  expect(report([off(4), off(3), off(2), off(3), off(9)]).countHabit).toEqual({
    lean: "tooFew",
    times: 4,
    misses: 5,
    averageOff: 2,
  });
});

test("an even split has no lean and no size", () => {
  const off = (copiesLeft: number) => drill([1], {}, { copiesLeft });
  const r = report([off(6), off(6), off(6), off(4), off(4), off(4)]);
  expect(r.countHabit).toEqual({ lean: "even", misses: 6 });
});

test("habits need 5 misses that saved the right answers", () => {
  const miss = (extra: Partial<Attempt> = {}) => drill([0, 1], extra, { copiesLeft: 7, contesters: [1] });
  const four = many(4, () => miss());
  expect(report(four).countHabit).toBeNull();
  expect(report(four).holderHabit).toBeNull();
  const withOld = [...four, miss({ key: undefined })];
  expect(report(withOld).countHabit).toBeNull();
  expect(report(withOld).all[1]).toEqual({ right: 0, total: 5 }); // still counts for accuracy
  expect(report([...four, miss()]).countHabit).not.toBeNull();
});

test("the holder habit separates missed holders from wrong names", () => {
  const named = (contesters: number[]) => drill([0], {}, { contesters });
  const r = report([named([1]), named([4]), named([]), named([1, 4, 6]), named([1, 6])]);
  // [1, 6] both misses player 4 and wrongly names player 6.
  expect(r.holderHabit).toEqual({ missed: 4, wronglyNamed: 2, misses: 5 });
});

test("the weak spot uses the last 20 drills, and the table uses all of them", () => {
  const r = report([...many(30, () => drill([1])), ...many(15, () => drill([])), ...many(5, () => drill([3]))]);
  expect(r.weakSpot).toEqual({ kind: "found", questions: [3], right: 15, total: 20 });
  expect(r.all[1]).toEqual({ right: 20, total: 50 });
});

test("a recent clean run has no weak spot, whatever came before", () => {
  expect(report([...many(10, () => drill([1])), ...many(20, () => drill([]))]).weakSpot).toEqual({ kind: "none" });
});

test("practice drills only count on their own line, for the question they tested", () => {
  const practice = [
    drill([1], { practice: 1 }),
    drill([0], { practice: 1 }),
    drill([2], { practice: 2 }),
  ];
  const r = report([...many(9, () => drill([3])), ...practice]);
  expect(r.drills).toBe(9);
  expect(r.all[1]).toEqual({ right: 9, total: 9 });
  expect(r.weakSpot).toEqual({ kind: "waiting", drillsNeeded: 1 });
  expect(r.practice).toEqual([
    { question: 1, right: 1, total: 2 },
    { question: 2, right: 0, total: 1 },
  ]);
});

test("a daily drill counts like any other", () => {
  const r = report(many(10, () => drill([1], { daily: "2026-12-28" })));
  expect(r.drills).toBe(10);
  expect(r.weakSpot).toEqual({ kind: "found", questions: [1], right: 0, total: 10 });
});

test("practice misses don't feed the habits", () => {
  const miss = () => drill([1], { practice: 1 }, { copiesLeft: 7 });
  expect(report(many(6, miss)).countHabit).toBeNull();
});

test("replaying a practice lobby later doesn't count", () => {
  const r = report([drill([1], { seed: 77, practice: 1 }), drill([], { seed: 77 })]);
  expect(r.drills).toBe(0);
  expect(r.practice).toEqual([{ question: 1, right: 0, total: 1 }]);
});
