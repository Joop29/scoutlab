import type { Cost } from "@/core/types";
import { set19, templates } from ".";

const costs: Cost[] = [1, 2, 3, 4, 5];
const count = (cost: Cost, base = false) =>
  set19.champions.filter((c) => c.cost === cost && (!base || !c.needsUnlock)).length;

test("champion counts match the source", () => {
  expect(costs.map((c) => count(c))).toEqual([15, 18, 16, 22, 19]);
  expect(costs.map((c) => count(c, true))).toEqual([14, 11, 12, 13, 8]);
});

test("pool sizes and level 8 odds", () => {
  expect(set19.poolSize).toEqual({ 1: 30, 2: 25, 3: 18, 4: 10, 5: 9 });
  expect(set19.shopOdds[8]).toEqual({ 1: 0.15, 2: 0.2, 3: 0.32, 4: 0.3, 5: 0.03 });
});

test("champion ids are unique", () => {
  expect(new Set(set19.champions.map((c) => c.id)).size).toBe(90);
});

test("templates use eight different champions that need no unlock", () => {
  expect(templates).toHaveLength(12);
  for (const t of templates) {
    expect(new Set(t.unitIds).size).toBe(8);
    expect(t.unitIds).toContain(t.carryId);
    for (const id of t.unitIds) {
      expect(set19.champions.find((c) => c.id === id)?.needsUnlock, id).toBe(false);
    }
  }
});
