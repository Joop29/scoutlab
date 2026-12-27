import type { AnswerKey, Attempt, Question } from "./types";

const DRILLS_FOR_WEAK_SPOT = 10;
/** The weak spot looks at this many recent drills, so it moves as the player improves. */
export const RECENT_DRILLS = 20;
const MISSES_FOR_HABIT = 5;
const QUESTIONS: Question[] = [0, 1, 2, 3];
const HOLDERS = 0;
const COPIES = 1;

export type Tally = { right: number; total: number };

/** `right` and `total` are for each weakest question, over recent drills. */
export type WeakSpot =
  | { kind: "waiting"; drillsNeeded: number }
  | { kind: "none" }
  | { kind: "found"; questions: Question[]; right: number; total: number };

export type CountHabit =
  | { lean: "even"; misses: number }
  /** `times` and `averageOff` cover only the misses in the leaning direction. */
  | { lean: "tooMany" | "tooFew"; times: number; misses: number; averageOff: number };

/** One wrong answer can both miss a holder and name a player who isn't one. */
export type HolderHabit = { missed: number; wronglyNamed: number; misses: number };

/** Everything but `practice` covers normal drills only. */
export type Report = {
  drills: number;
  columns: { seconds: number; tallies: Tally[] }[];
  all: Tally[];
  weakSpot: WeakSpot;
  /** Scores on lobbies picked to test a question. Only questions with practice. */
  practice: (Tally & { question: Question })[];
  countHabit: CountHabit | null;
  holderHabit: HolderHabit | null;
};

type KeyedAttempt = Attempt & { key: AnswerKey };

export function buildReport(saved: Attempt[], timers: readonly number[]): Report {
  const tries = firstTries(saved);
  const attempts = tries.filter((a) => a.practice === undefined);
  const seconds = [...new Set([...timers, ...attempts.map((a) => a.seconds)])].sort((a, b) => b - a);
  return {
    drills: attempts.length,
    columns: seconds.map((s) => ({ seconds: s, tallies: tally(attempts.filter((a) => a.seconds === s)) })),
    all: tally(attempts),
    weakSpot: findWeakSpot(attempts.slice(-RECENT_DRILLS)),
    practice: tallyPractice(tries),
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

function tallyPractice(tries: Attempt[]): Report["practice"] {
  return QUESTIONS.map((question) => {
    const tested = tries.filter((a) => a.practice === question);
    return { question, right: tested.filter((a) => a.correct[question]).length, total: tested.length };
  }).filter((t) => t.total > 0);
}

function findWeakSpot(recent: Attempt[]): WeakSpot {
  const drills = recent.length;
  if (drills < DRILLS_FOR_WEAK_SPOT) {
    return { kind: "waiting", drillsNeeded: DRILLS_FOR_WEAK_SPOT - drills };
  }
  const all = tally(recent);
  const fewest = Math.min(...all.map((t) => t.right));
  if (fewest === drills) return { kind: "none" };
  return {
    kind: "found",
    questions: QUESTIONS.filter((q) => all[q].right === fewest),
    right: fewest,
    total: drills,
  };
}

function missesOf(question: number, attempts: Attempt[]): KeyedAttempt[] {
  return attempts.filter((a): a is KeyedAttempt => a.key !== undefined && !a.correct[question]);
}

function findCountHabit(misses: KeyedAttempt[]): CountHabit | null {
  if (misses.length < MISSES_FOR_HABIT) return null;
  const off = misses.map((a) => a.answers.copiesLeft - a.key.copiesLeft);
  const over = off.filter((n) => n > 0);
  const under = off.filter((n) => n < 0);
  if (over.length === under.length) return { lean: "even", misses: misses.length };
  const lean = over.length > under.length ? "tooMany" : "tooFew";
  const leaning = lean === "tooMany" ? over : under;
  const averageOff = leaning.reduce((sum, n) => sum + Math.abs(n), 0) / leaning.length;
  return { lean, times: leaning.length, misses: misses.length, averageOff };
}

function findHolderHabit(misses: KeyedAttempt[]): HolderHabit | null {
  if (misses.length < MISSES_FOR_HABIT) return null;
  const missed = misses.filter((a) => a.key.contesters.some((i) => !a.answers.contesters.includes(i))).length;
  const wronglyNamed = misses.filter((a) =>
    a.answers.contesters.some((i) => !a.key.contesters.includes(i)),
  ).length;
  return { missed, wronglyNamed, misses: misses.length };
}
