import type { Lobby, Player, Unit } from "./types";

const carry = (championId: string, col: number): Unit => ({
  championId,
  star: 2,
  items: ["Infinity Edge", "Last Whisper", "Deathblade"],
  hex: { row: 3, col },
});

const opponent = (index: number): Player => ({
  name: `Player ${index + 1}`,
  board: [index === 3 ? { ...carry("xayah", 6), star: 1 } : carry("kai-sa", 0)],
  bench: [],
});

/**
 * Hand-built lobby for tests. The target is Ahri and you hold one.
 * Opponent 2 has a two-star Ahri on the board. Opponent 5 has a one-star Ahri on the bench.
 */
export const fixture: Lobby = {
  seed: 0,
  generatorVersion: 1,
  patch: "19.2b",
  stage: "4-2",
  me: {
    name: "You",
    board: [{ championId: "ahri", star: 1, items: [], hex: { row: 3, col: 3 } }],
    bench: [],
  },
  level: 8,
  gold: 40,
  targetId: "ahri",
  copiesNeeded: 2,
  opponents: Array.from({ length: 7 }, (_, i) => opponent(i)),
  nextOpponent: 3,
};
fixture.opponents[2].board.push({ championId: "ahri", star: 2, items: [], hex: { row: 2, col: 2 } });
fixture.opponents[5].bench.push({ championId: "ahri", star: 1, items: [] });
