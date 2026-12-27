import type { AnswerKey, Answers, Attempt, Question } from "@/core/types";

export const ATTEMPTS_KEY = "scoutlab.attempts";

type Fields = Record<string, unknown>;

const isObject = (x: unknown): x is Fields => typeof x === "object" && x !== null;
const isWhole = (x: unknown): x is number => Number.isInteger(x);
export const isQuestion = (x: unknown): x is Question => x === 0 || x === 1 || x === 2 || x === 3;

function isAnswers(x: unknown): x is Answers {
  return (
    isObject(x) &&
    Array.isArray(x.contesters) &&
    x.contesters.every(isWhole) &&
    isWhole(x.copiesLeft) &&
    (x.carrySide === "left" || x.carrySide === "right") &&
    (x.play === "roll" || x.play === "other")
  );
}

function isKey(x: unknown): x is AnswerKey {
  return isAnswers(x) && typeof (x as Partial<AnswerKey>).hitChance === "number";
}

/** Null when the entry is damaged. A damaged answer key is dropped and the drill is kept. */
function parseAttempt(x: unknown): Attempt | null {
  if (
    !isObject(x) ||
    !isWhole(x.seed) ||
    !isWhole(x.generatorVersion) ||
    !isWhole(x.seconds) ||
    x.seconds <= 0 ||
    !isAnswers(x.answers) ||
    !Array.isArray(x.correct) ||
    x.correct.length !== 4 ||
    !x.correct.every((c) => typeof c === "boolean") ||
    typeof x.finishedAt !== "string" ||
    !(x.practice === undefined || isQuestion(x.practice))
  ) {
    return null;
  }
  const { seed, generatorVersion, seconds, answers, correct, finishedAt } = x;
  const attempt: Attempt = { seed, generatorVersion, seconds, answers, correct, finishedAt };
  if (isKey(x.key)) attempt.key = x.key;
  if (x.practice !== undefined) attempt.practice = x.practice;
  return attempt;
}

/** Saved drills, oldest first. Empty when storage is blocked or holds nothing usable. */
export function readAttempts(): Attempt[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(ATTEMPTS_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.map(parseAttempt).filter((a) => a !== null) : [];
  } catch {
    return [];
  }
}

/** Losing a saved drill must never block the results. */
export function saveAttempt(attempt: Attempt): void {
  const attempts = [...readAttempts(), attempt];
  try {
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts));
  } catch {
    // Storage is full or blocked.
  }
}

export function clearAttempts(): void {
  try {
    localStorage.removeItem(ATTEMPTS_KEY);
  } catch {
    // Storage is blocked, so there was nothing to clear.
  }
}
