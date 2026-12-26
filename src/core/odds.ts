import type { Cost } from "./types";

const SHOP_SLOTS = 5;
const ROLL_COST = 2;

export type OddsInput = {
  copiesLeft: number;
  /** All copies left at the target's cost, the target included. */
  costPoolLeft: number;
  gold: number;
  copiesNeeded: number;
  cost: Cost;
  /** Chance that a shop slot shows this cost. */
  costOdds: number;
};

export function rollsFor(gold: number, copiesNeeded: number, cost: Cost): number {
  return Math.max(0, Math.floor((gold - copiesNeeded * cost) / ROLL_COST));
}

export function hitChance(input: OddsInput): number {
  const { copiesLeft, costPoolLeft, gold, copiesNeeded, cost, costOdds } = input;
  if (copiesLeft < copiesNeeded) return 0;

  // found[f] is the chance of having found f copies so far. The last entry collects every hit.
  const found = [1, ...Array<number>(copiesNeeded).fill(0)];
  const slots = rollsFor(gold, copiesNeeded, cost) * SHOP_SLOTS;
  for (let slot = 0; slot < slots; slot++) {
    for (let f = copiesNeeded - 1; f >= 0; f--) {
      const moved = found[f] * costOdds * ((copiesLeft - f) / (costPoolLeft - f));
      found[f] -= moved;
      found[f + 1] += moved;
    }
  }
  return found[copiesNeeded];
}
