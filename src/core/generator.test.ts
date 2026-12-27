import { createHash } from "node:crypto";
import { set19, templates } from "@/config";
import { GENERATOR_VERSION, GOLD_RANGE, TWO_STAR_FOUR_COST_CHANCE } from "@/config/drill";
import { briefReader, generateLobby } from "./generator";
import { findCarry, solve } from "./solve";
import type { AnswerKey, Cost, Lobby, Player } from "./types";

const SEEDS = 10_000;
const champion = new Map(set19.champions.map((c) => [c.id, c]));
let lobbies: { lobby: Lobby; key: AnswerKey }[];

beforeAll(() => {
  lobbies = Array.from({ length: SEEDS }, (_, seed) => {
    const lobby = generateLobby(seed, set19, templates);
    return { lobby, key: solve(lobby, set19) };
  });
});

/** Counts copies on its own, so a bug in the core counter can't hide itself. */
function tally(lobby: Lobby): Map<string, number> {
  const counts = new Map<string, number>();
  for (const player of [lobby.me].concat(lobby.opponents)) {
    for (const zone of [player.board, player.bench]) {
      for (const unit of zone) {
        let copies = 1;
        for (let s = 1; s < unit.star; s++) copies *= 3;
        counts.set(unit.championId, (counts.get(unit.championId) ?? 0) + copies);
      }
    }
  }
  return counts;
}

/** The comp a board was built from: the one it shares the most units with. */
function compOf({ board }: Player) {
  const shared = (ids: string[]) => ids.filter((id) => board.some((u) => u.championId === id)).length;
  return templates.reduce((best, t) => (shared(t.unitIds) > shared(best.unitIds) ? t : best));
}

const share = (matches: (x: { lobby: Lobby; key: AnswerKey }) => boolean, within = lobbies) =>
  within.filter(matches).length / within.length;

test("never exceeds the pool or uses a locked champion", () => {
  for (const { lobby } of lobbies) {
    for (const [id, copies] of tally(lobby)) {
      const c = champion.get(id)!;
      if (c.needsUnlock || copies > set19.poolSize[c.cost]) {
        throw new Error(`seed ${lobby.seed}: ${id} has ${copies} copies`);
      }
    }
  }
});

test("copies left agrees with a separate count", () => {
  const wrong = lobbies.filter(
    ({ lobby, key }) => key.copiesLeft !== 10 - (tally(lobby).get(lobby.targetId) ?? 0),
  );
  expect(wrong).toEqual([]);
});

test("the hardest brief to build never fails", () => {
  // Six comps use Leona, so it's rare for almost nobody to hold her, and little gold needs just that.
  const briefFor = briefReader(set19, templates);
  const hardest: number[] = [];
  for (let seed = 0; hardest.length < 1000; seed++) {
    const { held, gold, goal, target } = briefFor(seed);
    if (target.id === "leona" && held === 1 && gold === GOLD_RANGE[1][0] && goal === "roll") hardest.push(seed);
  }
  for (const seed of hardest) expect(() => generateLobby(seed, set19, templates)).not.toThrow();
}, 60_000);

test("the same seed gives an identical lobby", () => {
  for (let seed = 0; seed < 100; seed++) {
    expect(generateLobby(seed, set19, templates)).toEqual(lobbies[seed].lobby);
  }
});

test("every board is legal", () => {
  for (const { lobby } of lobbies) {
    for (const { board, bench } of [lobby.me, ...lobby.opponents]) {
      const hexes = new Set(board.map((u) => `${u.hex!.row},${u.hex!.col}`));
      const legal =
        board.length === 8 &&
        hexes.size === 8 &&
        new Set(board.map((u) => u.championId)).size === 8 &&
        board.every((u) => u.hex!.row >= 0 && u.hex!.row <= 3 && u.hex!.col >= 0 && u.hex!.col <= 6) &&
        bench.length <= 9 &&
        bench.every((u) => u.hex === undefined);
      if (!legal) throw new Error(`seed ${lobby.seed} has an illegal board`);
    }
  }
});

test("every opponent has one carry, off-centre and in its own row", () => {
  for (const { lobby } of lobbies) {
    for (const opponent of lobby.opponents) {
      const carry = findCarry(opponent);
      const row = champion.get(carry.championId)!.line === "back" ? 3 : 1;
      if (![0, 1, 5, 6].includes(carry.hex!.col) || carry.hex!.row !== row) {
        throw new Error(`seed ${lobby.seed}: ${opponent.name}'s carry is misplaced`);
      }
    }
  }
});

test("the next opponent's carry is on each side about half the time", () => {
  const left = share(({ key }) => key.carrySide === "left");
  expect(left).toBeGreaterThan(0.45);
  expect(left).toBeLessThan(0.55);
});

test("roll and pass are balanced, whatever you hold", () => {
  const roll = share(({ key }) => key.play === "roll");
  expect(roll).toBeGreaterThan(0.45);
  expect(roll).toBeLessThan(0.55);
  for (const needed of [1, 2]) {
    const group = lobbies.filter(({ lobby }) => lobby.copiesNeeded === needed);
    const groupRoll = share(({ key }) => key.play === "roll", group);
    expect(groupRoll).toBeGreaterThan(0.4);
    expect(groupRoll).toBeLessThan(0.6);
  }
});

test("the brief doesn't give away the roll question", () => {
  // Learn the usual answer for each gold and copies held on half the lobbies. Score it on the rest.
  const briefs = [
    (lobby: Lobby) => `${lobby.gold} gold, need ${lobby.copiesNeeded}`,
    (lobby: Lobby) => `${lobby.targetId} in ${compOf(lobby.me).id}, need ${lobby.copiesNeeded}`,
  ];
  for (const brief of briefs) {
    const lean = new Map<string, number>();
    for (const { lobby, key } of lobbies.slice(0, SEEDS / 2)) {
      lean.set(brief(lobby), (lean.get(brief(lobby)) ?? 0) + (key.play === "roll" ? 1 : -1));
    }
    const guessedRight = share(
      ({ lobby, key }) => (lean.get(brief(lobby)) ?? 0) >= 0 === (key.play === "roll"),
      lobbies.slice(SEEDS / 2),
    );
    expect(guessedRight).toBeLessThan(0.55);
  }
});

test("no coin-flip lobbies", () => {
  expect(lobbies.filter(({ key }) => Math.abs(key.hitChance - 0.5) < 0.05)).toEqual([]);
});

test("you hold one or two copies and need the rest of three", () => {
  for (const { lobby } of lobbies) {
    const mine = [...lobby.me.board, ...lobby.me.bench].filter((u) => u.championId === lobby.targetId);
    expect(mine.every((u) => u.star === 1)).toBe(true);
    expect(lobby.copiesNeeded).toBe(3 - mine.length);
  }
});

/** Every unit in every lobby except the target, which is dealt by its own rules. */
const others = (zone: "board" | "bench") =>
  lobbies.flatMap(({ lobby }) =>
    [lobby.me, ...lobby.opponents].flatMap((p) => p[zone].filter((u) => u.championId !== lobby.targetId)),
  );
const costOf = (id: string) => champion.get(id)!.cost;

test("benches follow the shop odds, so 5-costs are rare", () => {
  const bench = others("bench");
  for (const cost of [1, 2, 3, 4, 5] as Cost[]) {
    const seen = bench.filter((u) => costOf(u.championId) === cost).length / bench.length;
    expect(Math.abs(seen - set19.shopOdds[8][cost])).toBeLessThan(0.01);
  }
});

test("2-star 4-costs are as rare as the config says, and 5-costs are never 2-star", () => {
  const board = others("board");
  const fours = board.filter((u) => costOf(u.championId) === 4);
  const twoStar = fours.filter((u) => u.star === 2).length / fours.length;
  expect(Math.abs(twoStar - TWO_STAR_FOUR_COST_CHANCE)).toBeLessThan(0.02);
  expect(board.filter((u) => costOf(u.championId) === 5 && u.star > 1)).toEqual([]);
});

test("zero to three opponents contest you, and every count happens", () => {
  const seen = new Set(lobbies.map(({ key }) => key.contesters.length));
  expect([...seen].sort()).toEqual([0, 1, 2, 3]);
});

test("nobody holds three one-stars of a champion, because TFT would combine them", () => {
  for (const { lobby } of lobbies) {
    for (const player of [lobby.me, ...lobby.opponents]) {
      const ones = [...player.board, ...player.bench].filter((u) => u.star === 1).map((u) => u.championId);
      const stuck = ones.find((id) => ones.filter((other) => other === id).length >= 3);
      if (stuck) throw new Error(`seed ${lobby.seed}: ${player.name} has three one-star ${stuck}`);
    }
  }
});

test("the unit you want is one your comp uses", () => {
  expect(share(({ lobby }) => compOf(lobby.me).unitIds.includes(lobby.targetId))).toBeGreaterThan(0.99);
});

test("every 4-cost is the target about equally often", () => {
  const targets = set19.champions.filter((c) => c.cost === 4 && !c.needsUnlock);
  for (const { id } of targets) {
    const seen = share(({ lobby }) => lobby.targetId === id);
    expect(Math.abs(seen - 1 / targets.length)).toBeLessThan(0.015);
  }
});

test("comps say who probably holds your unit, but not for certain", () => {
  const seats = lobbies.flatMap(({ lobby, key }) =>
    lobby.opponents.map((o, i) => ({
      uses: compOf(o).unitIds.includes(lobby.targetId),
      holds: key.contesters.includes(i),
    })),
  );
  const holding = (uses: boolean) => {
    const group = seats.filter((s) => s.uses === uses);
    return group.filter((s) => s.holds).length / group.length;
  };
  expect(holding(true)).toBeGreaterThan(0.5);
  expect(holding(true)).toBeLessThan(0.9);
  expect(holding(false)).toBeGreaterThan(0.05);
  expect(holding(false)).toBeLessThan(0.2);
});

test("a player whose comp doesn't use your unit only has it on the bench", () => {
  const onBoard = lobbies.filter(({ lobby }) =>
    lobby.opponents.some(
      (o) => o.board.some((u) => u.championId === lobby.targetId) && !compOf(o).unitIds.includes(lobby.targetId),
    ),
  );
  expect(onBoard.length / lobbies.length).toBeLessThan(0.01);
});

// Fails when a seed starts to produce something else. If you meant that, raise GENERATOR_VERSION
// in src/config/drill.ts and add the new version's fingerprint here.
const FINGERPRINTS: Record<number, string> = {
  3: "80462a1936156822",
  4: "80d926d31bdddeec",
  5: "794b39f28d62143d",
};

test("seeds only change when the generator version does", () => {
  const sample = lobbies.slice(0, 200).map(({ lobby }) => lobby);
  const fingerprint = createHash("sha256").update(JSON.stringify(sample)).digest("hex").slice(0, 16);
  expect(fingerprint).toBe(FINGERPRINTS[GENERATOR_VERSION]);
});
