import type { Attempt } from "@/core/types";
import { ATTEMPTS_KEY, saveAttempt } from "./attempts";

const attempt: Attempt = {
  seed: 1,
  generatorVersion: 1,
  seconds: 30,
  answers: { contesters: [], copiesLeft: 4, carrySide: "left", play: "roll" },
  correct: [true, true, true, true],
  finishedAt: "2026-12-26T00:00:00.000Z",
};
const stored = () => JSON.parse(localStorage.getItem(ATTEMPTS_KEY)!);

beforeEach(() => localStorage.clear());

test("attempts are added to the list", () => {
  saveAttempt(attempt);
  saveAttempt({ ...attempt, seed: 2 });
  expect(stored().map((a: Attempt) => a.seed)).toEqual([1, 2]);
});

test.each(['{"oops', "{}", "null"])("corrupt data (%s) is replaced", (bad) => {
  localStorage.setItem(ATTEMPTS_KEY, bad);
  saveAttempt(attempt);
  expect(stored()).toEqual([attempt]);
});
