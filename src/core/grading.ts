import { chanceWith, fourCostsLeft, playFor, solve } from "./solve";
import type { AnswerKey, Answers, Lobby, MissCost, SetConfig } from "./types";

/** One result per question, in the order the quiz asks them. */
export function grade(answers: Answers, key: AnswerKey): boolean[] {
  const named = new Set(answers.contesters);
  return [
    named.size === key.contesters.length && key.contesters.every((i) => named.has(i)),
    answers.copiesLeft === key.copiesLeft,
    answers.carrySide === key.carrySide,
    answers.play === key.play,
  ];
}

/** What a wrong copy count does to the odds. Null when the count is right. */
export function missCost(guess: number, lobby: Lobby, cfg: SetConfig): MissCost | null {
  const key = solve(lobby, cfg);
  if (guess === key.copiesLeft) return null;
  // Copies you didn't see are copies you thought were still in the pool, so the total moves too.
  const guessedPool = fourCostsLeft(lobby, cfg) + (guess - key.copiesLeft);
  const guessedChance = chanceWith(lobby, cfg, guess, guessedPool);
  return {
    guessedCopies: guess,
    guessedChance,
    realChance: key.hitChance,
    flipsDecision: playFor(guessedChance) !== key.play,
  };
}
