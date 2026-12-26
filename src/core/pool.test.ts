import { set19 } from "@/config";
import { Pool, copiesOf, heldCopies } from "./pool";
import { createRng } from "./rng";
import type { Player } from "./types";

test("a star level is worth 1, 3 or 9 copies", () => {
  expect([copiesOf(1), copiesOf(2), copiesOf(3)]).toEqual([1, 3, 9]);
});

test("take never overdraws", () => {
  const pool = new Pool(set19);
  expect(pool.take("ahri", 9)).toBe(true);
  expect(pool.take("ahri", 3)).toBe(false);
  expect(pool.left("ahri")).toBe(1);
  expect(pool.leftAtCost(4)).toBe(121); // 13 champions x 10 copies - 9
});

test("champions that need an unlock are not in the pool", () => {
  expect(new Pool(set19).left("jinx")).toBe(0);
});

test("copies left plus copies taken always equals the pool size", () => {
  const pool = new Pool(set19);
  const rng = createRng(3);
  const base = set19.champions.filter((c) => !c.needsUnlock);
  const taken = new Map<string, number>();
  for (let i = 0; i < 5000; i++) {
    const { id } = rng.pick(base);
    const copies = rng.pick([1, 3, 9]);
    if (pool.take(id, copies)) taken.set(id, (taken.get(id) ?? 0) + copies);
  }
  for (const c of base) {
    expect(pool.left(c.id) + (taken.get(c.id) ?? 0)).toBe(set19.poolSize[c.cost]);
  }
});

test("held copies counts board and bench", () => {
  const player: Player = {
    name: "x",
    board: [{ championId: "ahri", star: 2, items: [], hex: { row: 3, col: 0 } }],
    bench: [
      { championId: "ahri", star: 1, items: [] },
      { championId: "mel", star: 1, items: [] },
    ],
  };
  expect(heldCopies(player, "ahri")).toBe(4);
});
