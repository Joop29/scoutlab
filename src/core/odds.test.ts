import { hitChance, rollsFor } from "./odds";
import { createRng } from "./rng";

const odds = (copiesLeft: number, gold: number, copiesNeeded: number, costPoolLeft = 100) =>
  hitChance({ copiesLeft, costPoolLeft, gold, copiesNeeded, cost: 4, costOdds: 0.3 });

/** Deals whole shops without replacement and pays for each copy, as the game does. */
function simulate(copiesLeft: number, startGold: number, needed: number, runs: number): number {
  const rng = createRng(1);
  let hits = 0;
  for (let run = 0; run < runs; run++) {
    let gold = startGold;
    let found = 0;
    while (gold >= 2 && found < needed) {
      gold -= 2;
      let targets = copiesLeft - found;
      let pool = 100 - found;
      let shown = 0;
      for (let slot = 0; slot < 5; slot++) {
        if (rng.next() >= 0.3) continue;
        if (rng.next() < targets / pool) {
          targets--;
          shown++;
        }
        pool--;
      }
      while (shown > 0 && gold >= 4 && found < needed) {
        gold -= 4;
        found++;
        shown--;
      }
    }
    if (found >= needed) hits++;
  }
  return hits / runs;
}

test.each([
  [4, 40, 1, 0.66],
  [4, 40, 2, 0.2],
  [6, 30, 1, 0.69],
  [3, 30, 1, 0.44],
])("%i left, %i gold, need %i", (k, gold, need, want) => {
  expect(odds(k, gold, need)).toBeCloseTo(want, 2);
});

test("rolls are what's left after paying for the copies", () => {
  expect(rollsFor(40, 2, 4)).toBe(16);
  expect(rollsFor(41, 2, 4)).toBe(16);
  expect(rollsFor(5, 2, 4)).toBe(0);
});

test("fewer copies left than needed is zero", () => {
  expect(odds(1, 60, 2)).toBe(0);
  expect(odds(0, 60, 1)).toBe(0);
});

test("no gold to roll is zero", () => {
  expect(odds(5, 5, 1)).toBe(0);
});

test("fewer copies left never raises the odds", () => {
  for (const need of [1, 2]) {
    for (let gold = 20; gold <= 60; gold++) {
      for (let k = 1; k <= 9; k++) {
        expect(odds(k - 1, gold, need, 99)).toBeLessThanOrEqual(odds(k, gold, need, 100));
      }
    }
  }
});

test.each([
  [4, 40, 1],
  [6, 50, 2],
  [3, 30, 1],
  [8, 60, 2],
])("matches 100,000 simulated rolldowns: %i left, %i gold, need %i", (k, gold, need) => {
  expect(Math.abs(odds(k, gold, need) - simulate(k, gold, need, 100_000))).toBeLessThan(0.01);
});
