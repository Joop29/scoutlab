import { set19 } from "@/config";
import { fixture } from "./fixtures";
import { grade, missCost } from "./grading";
import { solve } from "./solve";
import type { AnswerKey } from "./types";

const key: AnswerKey = {
  contesters: [2, 5],
  copiesLeft: 5,
  carrySide: "right",
  hitChance: 0.2,
  play: "other",
};

test("contester order doesn't matter", () => {
  const answers = { contesters: [5, 2], copiesLeft: 5, carrySide: "right", play: "other" } as const;
  expect(grade({ ...answers, contesters: [5, 2] }, key)).toEqual([true, true, true, true]);
});

test("a partial contester list is wrong, and so are the other misses", () => {
  expect(grade({ contesters: [2], copiesLeft: 4, carrySide: "left", play: "roll" }, key)).toEqual([
    false,
    false,
    false,
    false,
  ]);
});

test("an extra contester is wrong", () => {
  expect(grade({ ...key, contesters: [2, 5, 6] }, key)[0]).toBe(false);
});

test("nobody is a correct answer", () => {
  expect(grade({ ...key, contesters: [] }, { ...key, contesters: [] })[0]).toBe(true);
});

test("a right count costs nothing", () => {
  expect(missCost(5, fixture, set19)).toBeNull();
});

test("overcounting raises the guessed odds", () => {
  const miss = missCost(8, fixture, set19)!;
  expect(miss.guessedCopies).toBe(8);
  expect(miss.guessedChance).toBeCloseTo(0.416, 3);
  expect(miss.realChance).toBe(solve(fixture, set19).hitChance);
  expect(miss.flipsDecision).toBe(false);
});

test("flags a miscount that flips the decision", () => {
  const lobby = { ...fixture, gold: 60 };
  expect(solve(lobby, set19).play).toBe("other");
  expect(missCost(9, lobby, set19)!.flipsDecision).toBe(true);
});
