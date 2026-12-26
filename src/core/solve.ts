import { ROLL_THRESHOLD } from "@/config/drill";
import { hitChance } from "./odds";
import { heldCopies } from "./pool";
import type { AnswerKey, Cost, Lobby, Play, Player, SetConfig, Side, Unit } from "./types";

/** V1 targets are always 4-costs. */
export const TARGET_COST: Cost = 4;

function copiesLeft(lobby: Lobby, cfg: SetConfig, championId: string): number {
  const held = [lobby.me, ...lobby.opponents].reduce((sum, p) => sum + heldCopies(p, championId), 0);
  return cfg.poolSize[TARGET_COST] - held;
}

export function fourCostsLeft(lobby: Lobby, cfg: SetConfig): number {
  return cfg.champions
    .filter((c) => c.cost === TARGET_COST && !c.needsUnlock)
    .reduce((sum, c) => sum + copiesLeft(lobby, cfg, c.id), 0);
}

export function findCarry(player: Player): Unit {
  const carries = player.board.filter((u) => u.items.length === 3);
  if (carries.length !== 1) {
    throw new Error(`${player.name} has ${carries.length} three-item units, expected 1`);
  }
  return carries[0];
}

export function sideOf(col: number): Side {
  if (col === 3) throw new Error("The centre column has no side");
  return col < 3 ? "left" : "right";
}

/** Hit chance for a lobby if `copies` of the target and `costPool` 4-costs were left. */
export function chanceWith(lobby: Lobby, cfg: SetConfig, copies: number, costPool: number): number {
  return hitChance({
    copiesLeft: copies,
    costPoolLeft: costPool,
    gold: lobby.gold,
    copiesNeeded: lobby.copiesNeeded,
    cost: TARGET_COST,
    costOdds: cfg.shopOdds[lobby.level][TARGET_COST],
  });
}

export function playFor(chance: number): Play {
  return chance >= ROLL_THRESHOLD ? "roll" : "other";
}

export function solve(lobby: Lobby, cfg: SetConfig): AnswerKey {
  const left = copiesLeft(lobby, cfg, lobby.targetId);
  const chance = chanceWith(lobby, cfg, left, fourCostsLeft(lobby, cfg));
  return {
    contesters: lobby.opponents.flatMap((p, i) => (heldCopies(p, lobby.targetId) > 0 ? [i] : [])),
    copiesLeft: left,
    carrySide: sideOf(findCarry(lobby.opponents[lobby.nextOpponent]).hex!.col),
    hitChance: chance,
    play: playFor(chance),
  };
}
