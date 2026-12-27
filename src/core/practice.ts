import { ROLL_THRESHOLD } from "@/config/drill";
import { type Brief, briefReader, generateLobby } from "./generator";
import type { Rng } from "./rng";
import { findCarry, sideOf, solve } from "./solve";
import type { AnswerKey, Lobby, Player, Question, SetConfig, Template, Unit } from "./types";

const CLOSE_TO_LINE = 0.15;
const MAX_TRIES = 500;
/** Lobbies to build while looking for a match, before starting over from another one. */
const TWIN_TRIES = 12;
/** Reading a brief is cheap, and only about one in 1,500 matches. */
const MAX_BRIEFS = 100_000;
const MAX_SEED = 2 ** 32 - 1;

/** `target` is the question the lobby was picked to test, or null for a normal lobby. */
export type PracticePick = { seed: number; target: Question | null };

/** Picks the next practice lobby for the weakest question, or for one of them when they tie. */
export function pickPractice(
  weakest: readonly Question[],
  cfg: SetConfig,
  templates: Template[],
  rng: Rng,
): PracticePick {
  const briefFor = briefReader(cfg, templates);
  /** A seed whose brief matches. */
  const findBrief = (matches: (b: Brief) => boolean): number | null => {
    for (let i = 0; i < MAX_BRIEFS; i++) {
      const seed = randomSeed(rng);
      if (matches(briefFor(seed))) return seed;
    }
    return null;
  };

  const target = rng.pick(weakest);
  const fits = (seed: number) => {
    const lobby = generateLobby(seed, cfg, templates);
    return fitsPractice(target, lobby, solve(lobby, cfg));
  };
  const pick = findTargeted(fits, briefFor, findBrief, rng);
  // Hard lobbies come with more gold on average, and with units that more comps use. A normal one
  // gets the same brief as a targeted one, so the brief can't show which kind it is.
  const targeted = rng.pick([true, false]);
  if (pick !== null && targeted) return { seed: pick, target };
  const like = pick === null ? undefined : briefFor(pick);
  const normal = like && findBrief((b) => sameBrief(b, like));
  return { seed: normal ?? randomSeed(rng), target: null };
}

/**
 * Hard lobbies lean toward one call, and the brief can hint at which. So this finds a roll and a
 * pass with the same brief, then flips a coin between them.
 */
function findTargeted(
  fits: (seed: number) => boolean,
  briefFor: (seed: number) => Brief,
  findBrief: (matches: (b: Brief) => boolean) => number | null,
  rng: Rng,
): number | null {
  for (let built = 0; built < MAX_TRIES; built++) {
    const seed = randomSeed(rng);
    if (!fits(seed)) continue;
    const brief = briefFor(seed);
    const isTwin = (b: Brief) => b.goal !== brief.goal && sameBrief(b, brief);
    for (let i = 0; i < TWIN_TRIES; i++, built++) {
      const twin = findBrief(isTwin);
      if (twin === null) break;
      if (fits(twin)) return rng.pick([seed, twin]);
    }
  }
  return null;
}

const randomSeed = (rng: Rng) => rng.int(0, MAX_SEED);

function sameBrief(a: Brief, b: Brief): boolean {
  return a.held === b.held && a.gold === b.gold && a.target === b.target && a.comp === b.comp;
}

/** Whether a lobby tests the way people usually get this question wrong. */
export function fitsPractice(question: Question, lobby: Lobby, key: AnswerKey): boolean {
  switch (question) {
    case 0:
      return benchOnlyHolders(lobby, key).length > 0;
    case 1:
      return key.contesters.length >= 2 && key.contesters.some((i) => isHardToCount(lobby.opponents[i], lobby.targetId));
    case 2:
      return findDecoy(lobby, key) !== undefined;
    case 3:
      return Math.abs(key.hitChance - ROLL_THRESHOLD) <= CLOSE_TO_LINE;
    default:
      return false;
  }
}

/** Indexes of opponents who hold the target on the bench and not on the board. */
export function benchOnlyHolders(lobby: Lobby, key: AnswerKey): number[] {
  return key.contesters.filter((i) => !lobby.opponents[i].board.some((u) => u.championId === lobby.targetId));
}

/** A two-item unit across from the next opponent's carry. */
export function findDecoy(lobby: Lobby, key: AnswerKey): Unit | undefined {
  const next = lobby.opponents[lobby.nextOpponent];
  const carry = findCarry(next);
  return next.board.find((u) => {
    const { col } = u.hex!;
    return u !== carry && u.items.length === 2 && col !== 3 && sideOf(col) !== key.carrySide;
  });
}

function isHardToCount({ board, bench }: Player, targetId: string): boolean {
  const onBoard = board.find((u) => u.championId === targetId);
  return onBoard !== undefined && (onBoard.star > 1 || bench.some((u) => u.championId === targetId));
}
