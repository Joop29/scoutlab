import type { Attempt } from "@/core/types";
import { ATTEMPTS_KEY, clearAttempts, readAttempts, saveAttempt } from "./attempts";

const attempt: Attempt = {
  seed: 1,
  generatorVersion: 1,
  seconds: 30,
  answers: { contesters: [], copiesLeft: 4, carrySide: "left", play: "roll" },
  correct: [true, true, true, true],
  key: { contesters: [], copiesLeft: 4, carrySide: "left", hitChance: 0.6, play: "roll" },
  finishedAt: "2026-12-26T00:00:00.000Z",
};
const store = (value: unknown) => localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(value));

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

test("attempts are added to the list", () => {
  saveAttempt(attempt);
  saveAttempt({ ...attempt, seed: 2 });
  expect(readAttempts().map((a) => a.seed)).toEqual([1, 2]);
});

test.each(['{"oops', "{}", "null"])("corrupt data (%s) is replaced", (bad) => {
  localStorage.setItem(ATTEMPTS_KEY, bad);
  saveAttempt(attempt);
  expect(readAttempts()).toEqual([attempt]);
});

test("drills saved before answer keys existed are still read", () => {
  store([{ ...attempt, key: undefined }]);
  const [read] = readAttempts();
  expect(read.key).toBeUndefined();
  expect(read.seed).toBe(attempt.seed);
});

test.each([
  ["null", null],
  ["a string", "x"],
  ["too few results", { ...attempt, correct: [true] }],
  ["results that aren't true or false", { ...attempt, correct: [1, 1, 1, 1] }],
  ["no answers", { ...attempt, answers: undefined }],
  ["a bad copy count", { ...attempt, answers: { ...attempt.answers, copiesLeft: "4" } }],
  ["a bad timer", { ...attempt, seconds: "30" }],
  ["a timer below zero", { ...attempt, seconds: -5 }],
  ["an unknown call", { ...attempt, answers: { ...attempt.answers, play: "fold" } }],
  ["bad holders", { ...attempt, answers: { ...attempt.answers, contesters: ["1"] } }],
  ["an unknown practice question", { ...attempt, practice: 7 }],
  ["a bad daily date", { ...attempt, daily: "today" }],
  ["a bad seed", { ...attempt, seed: null }],
])("a damaged entry (%s) is skipped and the rest are kept", (_, bad) => {
  store([bad, attempt]);
  expect(readAttempts()).toEqual([attempt]);
});

test("a damaged answer key is dropped but the drill is kept", () => {
  store([{ ...attempt, key: { copiesLeft: "many" } }]);
  const [read] = readAttempts();
  expect(read.key).toBeUndefined();
  expect(read.correct).toEqual(attempt.correct);
});

test("the practice question is kept", () => {
  saveAttempt({ ...attempt, practice: 2 });
  expect(readAttempts()[0].practice).toBe(2);
});

test("the daily date is kept", () => {
  saveAttempt({ ...attempt, daily: "2026-12-28" });
  expect(readAttempts()[0].daily).toBe("2026-12-28");
});

test("clearing removes every drill", () => {
  saveAttempt(attempt);
  clearAttempts();
  expect(readAttempts()).toEqual([]);
});

test("blocked storage reads as empty and never throws", () => {
  for (const method of ["getItem", "setItem", "removeItem"] as const) {
    vi.spyOn(Storage.prototype, method).mockImplementation(() => {
      throw new Error("blocked");
    });
  }
  expect(readAttempts()).toEqual([]);
  expect(() => saveAttempt(attempt)).not.toThrow();
  expect(() => clearAttempts()).not.toThrow();
});
