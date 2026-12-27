import { ROLL_THRESHOLD } from "@/config/drill";
import { generateLobby } from "./generator";
import type { Rng } from "./rng";
import { findCarry, sideOf, solve } from "./solve";
import type { AnswerKey, Lobby, Play, Player, Question, SetConfig, Template, Unit } from "./types";

const CLOSE_TO_LINE = 0.15;
const MAX_TRIES = 500;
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
  const target = rng.pick(weakest);
  const pick = findTargeted(target, cfg, templates, rng);
  // Hard lobbies come with more gold on average. A normal one gets the gold and copies held of a
  // targeted one, so the brief can't show which kind it is.
  const targeted = rng.pick([true, false]);
  if (pick && targeted) return { seed: pick.seed, target };
  return { seed: findNormal(pick?.lobby, cfg, templates, rng), target: null };
}

/**
 * Hard lobbies lean toward one call, and gold can hint at which. So this finds a roll and a pass
 * that look the same in the brief, then flips a coin between them.
 */
function findTargeted(target: Question, cfg: SetConfig, templates: Template[], rng: Rng) {
  const found: { seed: number; lobby: Lobby; play: Play }[] = [];
  for (let i = 0; i < MAX_TRIES; i++) {
    const seed = randomSeed(rng);
    const lobby = generateLobby(seed, cfg, templates);
    const key = solve(lobby, cfg);
    if (!fitsPractice(target, lobby, key)) continue;
    const current = { seed, lobby, play: key.play };
    const twin = found.find((f) => f.play !== key.play && sameBrief(f.lobby, lobby));
    if (twin) return rng.pick([current, twin]);
    found.push(current);
  }
  return null;
}

/** Any lobby, with the same brief as `like` when one turns up. */
function findNormal(like: Lobby | undefined, cfg: SetConfig, templates: Template[], rng: Rng): number {
  for (let i = 0; like && i < MAX_TRIES; i++) {
    const seed = randomSeed(rng);
    if (sameBrief(like, generateLobby(seed, cfg, templates))) return seed;
  }
  return randomSeed(rng);
}

const randomSeed = (rng: Rng) => rng.int(0, MAX_SEED);

function sameBrief(a: Lobby, b: Lobby): boolean {
  return a.copiesNeeded === b.copiesNeeded && a.gold === b.gold;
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
