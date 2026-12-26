import type { Cost, Player, SetConfig, Star } from "./types";

const COPIES = { 1: 1, 2: 3, 3: 9 } as const;

export function copiesOf(star: Star): 1 | 3 | 9 {
  return COPIES[star];
}

export function heldCopies(player: Player, championId: string): number {
  return [...player.board, ...player.bench]
    .filter((u) => u.championId === championId)
    .reduce((sum, u) => sum + copiesOf(u.star), 0);
}

/** The shared pool. Holds only champions that need no unlock. */
export class Pool {
  private readonly copies = new Map<string, { cost: Cost; left: number }>();

  constructor(cfg: SetConfig) {
    for (const c of cfg.champions) {
      if (!c.needsUnlock) this.copies.set(c.id, { cost: c.cost, left: cfg.poolSize[c.cost] });
    }
  }

  left(id: string): number {
    return this.copies.get(id)?.left ?? 0;
  }

  /** Returns false and changes nothing when there aren't enough copies. */
  take(id: string, copies: number): boolean {
    const entry = this.copies.get(id);
    if (!entry || entry.left < copies) return false;
    entry.left -= copies;
    return true;
  }

  leftAtCost(cost: Cost): number {
    let sum = 0;
    for (const entry of this.copies.values()) if (entry.cost === cost) sum += entry.left;
    return sum;
  }
}
