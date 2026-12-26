import { set19 } from "@/config";
import { fixture } from "./fixtures";
import { findCarry, fourCostsLeft, sideOf, solve } from "./solve";

test("answers the hand-built lobby", () => {
  const key = solve(fixture, set19);
  expect(key.contesters).toEqual([2, 5]); // a bench-only holder counts
  expect(key.copiesLeft).toBe(5); // 10 - 1 - 3 - 1
  expect(key.carrySide).toBe("right");
  expect(key.hitChance).toBeCloseTo(0.215, 3);
  expect(key.play).toBe("other");
});

test("four-costs left counts every player's copies", () => {
  expect(fourCostsLeft(fixture, set19)).toBe(124); // 130 - 5 Ahri - 1 Xayah
});

test("columns 0-2 are left and 4-6 are right", () => {
  expect([0, 1, 2, 4, 5, 6].map(sideOf)).toEqual(["left", "left", "left", "right", "right", "right"]);
  expect(() => sideOf(3)).toThrow();
});

test("a board needs exactly one three-item unit", () => {
  const two = structuredClone(fixture.opponents[3]);
  two.board.push({ ...two.board[0], hex: { row: 0, col: 0 } });
  expect(() => findCarry(two)).toThrow();
  expect(() => findCarry({ ...two, board: [] })).toThrow();
});
