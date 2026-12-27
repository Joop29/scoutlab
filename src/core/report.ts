import type { AnswerKey, Attempt } from "./types";

const DRILLS_FOR_WEAK_SPOT = 10;
const MISSES_FOR_HABIT = 5;
const QUESTIONS = [0, 1, 2, 3];
const HOLDERS = 0;
const COPIES = 1;

export type Tally = { right: number; total: number };

/** `questions` holds indexes in quiz order. */
export type WeakSpot =
  | { kind: "waiting"; drillsNeeded: number }
  | { kind: "none" }
  | { kind: "found"; questions: number[] };

export type CountHabit = {
  lean: "tooMany" | "tooFew" | "even";
  /** Misses in the leaning direction. */
  times: number;
  misses: number;
  /** Average copies off, for misses in the leaning direction. */
  averageOff: number;
};

/** One wrong answer can both miss a holder and name a player who isn't one. */
export type HolderHabit = {
  lean: "missed" | "wronglyNamed" | "even";
  missed: number;
  wronglyNamed: number;
  misses: number;
};

export type Report = {
  drills: number;
  columns: { seconds: number; tallies: Tally[] }[];
  all: Tally[];
  weakSpot: WeakSpot;
  countHabit: CountHabit | null;
  holderHabit: HolderHabit | null;
};

type KeyedAttempt = Attempt & { key: AnswerKey };

export function buildReport(saved: Attempt[], timers: readonly number[]): Report {
  const attempts = firstTries(saved);
  const seconds = [...new Set([...timers, ...attempts.map((a) => a.seconds)])].sort((a, b) => b - a);
  const all = tally(attempts);
  return {
    drills: attempts.length,
    columns: seconds.map((s) => ({ seconds: s, tallies: tally(attempts.filter((a) => a.seconds === s)) })),
    all,
    weakSpot: findWeakSpot(all, attempts.length),
    countHabit: findCountHabit(missesOf(COPIES, attempts)),
    holderHabit: findHolderHabit(missesOf(HOLDERS, attempts)),
  };
}

function firstTries(attempts: Attempt[]): Attempt[] {
  const seen = new Set<string>();
  return attempts.filter((a) => {
    const lobby = `${a.generatorVersion}/${a.seed}`;
    if (seen.has(lobby)) return false;
    seen.add(lobby);
    return true;
  });
}

function tally(attempts: Attempt[]): Tally[] {
  return QUESTIONS.map((q) => ({
    right: attempts.filter((a) => a.correct[q]).length,
    total: attempts.length,
  }));
}

function findWeakSpot(all: Tally[], drills: number): WeakSpot {
  if (drills < DRILLS_FOR_WEAK_SPOT) {
    return { kind: "waiting", drillsNeeded: DRILLS_FOR_WEAK_SPOT - drills };
  }
  const fewest = Math.min(...all.map((t) => t.right));
  if (fewest === drills) return { kind: "none" };
  return { kind: "found", questions: QUESTIONS.filter((q) => all[q].right === fewest) };
}

function missesOf(question: number, attempts: Attempt[]): KeyedAttempt[] {
  return attempts.filter((a): a is KeyedAttempt => a.key !== undefined && !a.correct[question]);
}

function findCountHabit(misses: KeyedAttempt[]): CountHabit | null {
  if (misses.length < MISSES_FOR_HABIT) return null;
  const off = misses.map((a) => a.answers.copiesLeft - a.key.copiesLeft);
  const over = off.filter((n) => n > 0);
  const under = off.filter((n) => n < 0);
  const lean = over.length === under.length ? "even" : over.length > under.length ? "tooMany" : "tooFew";
  const leaning = lean === "even" ? off : lean === "tooMany" ? over : under;
  const averageOff = leaning.reduce((sum, n) => sum + Math.abs(n), 0) / leaning.length;
  return { lean, times: leaning.length, misses: misses.length, averageOff };
}

function findHolderHabit(misses: KeyedAttempt[]): HolderHabit | null {
  if (misses.length < MISSES_FOR_HABIT) return null;
  const missed = misses.filter((a) => a.key.contesters.some((i) => !a.answers.contesters.includes(i))).length;
  const wronglyNamed = misses.filter((a) =>
    a.answers.contesters.some((i) => !a.key.contesters.includes(i)),
  ).length;
  const lean = missed === wronglyNamed ? "even" : missed > wronglyNamed ? "missed" : "wronglyNamed";
  return { lean, missed, wronglyNamed, misses: misses.length };
}
