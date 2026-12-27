import {
  CARRY_ITEMS,
  COPIES_FOR_TWO_STAR,
  DEAD_ZONE,
  GENERATOR_VERSION,
  GOLD_RANGE,
  ROLL_THRESHOLD,
  TWO_STAR_FOUR_COST_CHANCE,
} from "@/config/drill";
import { Pool, copiesOf } from "./pool";
import { createRng, type Rng } from "./rng";
import { TARGET_COST, solve } from "./solve";
import type { Champion, Cost, Hex, Lobby, Play, Player, SetConfig, Star, Template, Unit } from "./types";

const MAX_ATTEMPTS = 1000;
const LEVEL = 8;
const OPPONENTS = 7;
const MAX_RIVALS = 3;
const RIVAL_COPIES = [1, 1, 2, 3, 4] as const;
const CARRY_COLUMNS = [0, 1, 5, 6];
const CARRY_ROW = { front: 1, back: 3 };
const ROWS = { front: [0, 1], back: [2, 3] };
const COLUMNS = [0, 1, 2, 3, 4, 5, 6];

/** Star levels of the target that one player holds. */
type TargetDeal = { board?: Star; bench?: Star };

type Context = {
  rng: Rng;
  pool: Pool;
  champions: Map<string, Champion>;
  /** Champions that need no unlock. */
  base: Champion[];
  templates: Template[];
  target: Champion;
  shopOdds: Record<Cost, number>;
};

export function generateLobby(seed: number, cfg: SetConfig, templates: Template[]): Lobby {
  const rng = createRng(seed);
  // Fixed for every attempt. Redrawing any of these would let it lean toward the goal, and the
  // brief would then give the answer away.
  const held = rng.pick([1, 2] as const);
  const [minGold, maxGold] = GOLD_RANGE[held];
  const gold = rng.int(minGold, maxGold);
  const goal = rng.pick(["roll", "other"] as const);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const lobby = tryLobby(seed, rng, cfg, templates, held, gold);
    if (lobby && meetsGoal(lobby, cfg, goal)) return lobby;
  }
  throw new Error(`No valid lobby for seed ${seed} after ${MAX_ATTEMPTS} attempts`);
}

function meetsGoal(lobby: Lobby, cfg: SetConfig, goal: Play): boolean {
  const key = solve(lobby, cfg);
  return key.play === goal && Math.abs(key.hitChance - ROLL_THRESHOLD) >= DEAD_ZONE;
}

function tryLobby(
  seed: number,
  rng: Rng,
  cfg: SetConfig,
  templates: Template[],
  held: 1 | 2,
  gold: number,
): Lobby | null {
  const pool = new Pool(cfg);
  const base = cfg.champions.filter((c) => !c.needsUnlock);
  const target = rng.pick(base.filter((c) => c.cost === TARGET_COST));
  const champions = new Map(cfg.champions.map((c) => [c.id, c]));
  const shopOdds = cfg.shopOdds[LEVEL];
  const ctx: Context = { rng, pool, champions, base, templates, target, shopOdds };

  // Deal every copy of the target first, so no filler unit can take one.
  pool.take(target.id, held);
  const myDeal: TargetDeal = held === 1 ? { board: 1 } : { board: 1, bench: 1 };
  const deals = dealToRivals(ctx);

  const me = buildPlayer(ctx, "You", myDeal);
  const opponents = deals.map((deal, i) => buildPlayer(ctx, `Player ${i + 1}`, deal));
  if (!me || !opponents.every((p) => p !== null)) return null;

  return {
    seed,
    generatorVersion: GENERATOR_VERSION,
    patch: cfg.patch,
    stage: "4-2",
    me,
    level: LEVEL,
    gold,
    targetId: target.id,
    copiesNeeded: (COPIES_FOR_TWO_STAR - held) as 1 | 2,
    opponents,
    nextOpponent: rng.int(0, OPPONENTS - 1),
  };
}

function dealToRivals({ rng, pool, target }: Context): TargetDeal[] {
  const deals: TargetDeal[] = Array.from({ length: OPPONENTS }, () => ({}));
  const rivals = shuffle(rng, [...deals.keys()]).slice(0, rng.int(0, MAX_RIVALS));
  for (const i of rivals) {
    const copies = Math.min(rng.pick(RIVAL_COPIES), pool.left(target.id));
    pool.take(target.id, copies);
    if (copies === 1) deals[i] = rng.pick<TargetDeal>([{ board: 1 }, { bench: 1 }]);
    if (copies === 2) deals[i] = { board: 1, bench: 1 };
    if (copies === 3) deals[i] = { board: 2 };
    if (copies === 4) deals[i] = { board: 2, bench: 1 };
  }
  return deals;
}

function buildPlayer(ctx: Context, name: string, deal: TargetDeal): Player | null {
  const { rng, pool, base, target } = ctx;
  const template = rng.pick(ctx.templates);
  const ids = [...template.unitIds];
  const carryIndex = ids.indexOf(template.carryId);

  let targetIndex = ids.indexOf(target.id);
  if (deal.board && targetIndex === -1) {
    const swappable = [...ids.keys()].filter(
      (i) => i !== carryIndex && ctx.champions.get(ids[i])!.line === target.line,
    );
    targetIndex = rng.pick(swappable);
    ids[targetIndex] = target.id;
  }

  const units: Unit[] = [];
  for (const [i, id] of ids.entries()) {
    if (deal.board && i === targetIndex) {
      units.push({ championId: id, star: deal.board, items: [] });
      continue;
    }
    const unit = takeUnit(ctx, id, new Set([...ids, ...units.map((u) => u.championId)]));
    if (!unit) return null;
    units.push(unit);
  }

  giveItems(rng, units, carryIndex);
  placeUnits(ctx, units, carryIndex);

  const bench: Unit[] = deal.bench ? [{ championId: target.id, star: deal.bench, items: [] }] : [];
  for (let i = rng.int(2, 5); i > 0; i--) {
    // A third one-star would combine into a two-star, so it can't sit on a bench.
    const oneStars = (id: string) =>
      [...units, ...bench].filter((u) => u.championId === id && u.star === 1).length;
    const { id } = pickFromShop(
      ctx,
      base.filter((c) => c.id !== target.id && pool.left(c.id) > 0 && oneStars(c.id) < 2),
    );
    pool.take(id, 1);
    bench.push({ championId: id, star: 1, items: [] });
  }
  return { name, board: units, bench: shuffle(rng, bench) };
}

/** Picks a cost by the shop odds, then any candidate of that cost. */
function pickFromShop({ rng, shopOdds }: Context, candidates: Champion[]): Champion {
  const costs = ([1, 2, 3, 4, 5] as const).filter((cost) => candidates.some((c) => c.cost === cost));
  let roll = rng.next() * costs.reduce((sum, cost) => sum + shopOdds[cost], 0);
  const cost = costs.find((c) => (roll -= shopOdds[c]) < 0) ?? costs[costs.length - 1];
  return rng.pick(candidates.filter((c) => c.cost === cost));
}

/** Takes the wanted champion from the pool, or a similar one when it can't. */
function takeUnit({ rng, pool, champions, base, target }: Context, id: string, taken: Set<string>): Unit | null {
  const wanted = champions.get(id)!;
  const star = starFor(rng, wanted);
  if (id !== target.id && pool.take(id, copiesOf(star))) return { championId: id, star, items: [] };

  const swaps = base.filter(
    (c) =>
      c.id !== target.id &&
      !taken.has(c.id) &&
      c.line === wanted.line &&
      Math.abs(c.cost - wanted.cost) <= 1 &&
      pool.left(c.id) >= copiesOf(2),
  );
  if (swaps.length === 0) return null;
  const swap = rng.pick(swaps);
  // The swap can cost more than the wanted unit, so it gets its own star level.
  const swapStar = starFor(rng, swap);
  pool.take(swap.id, copiesOf(swapStar));
  return { championId: swap.id, star: swapStar, items: [] };
}

function starFor(rng: Rng, { cost }: Champion): Star {
  if (cost === 5) return 1;
  return cost === 4 && rng.next() >= TWO_STAR_FOUR_COST_CHANCE ? 1 : 2;
}

function giveItems(rng: Rng, units: Unit[], carryIndex: number) {
  const items = (count: number) => shuffle(rng, CARRY_ITEMS).slice(0, count);
  units[carryIndex].items = items(3);
  const others = shuffle(rng, units.filter((_, i) => i !== carryIndex));
  for (const unit of others.slice(0, rng.int(0, 2))) unit.items = items(rng.int(1, 2));
}

function placeUnits({ rng, champions }: Context, units: Unit[], carryIndex: number) {
  const lineOf = (unit: Unit) => champions.get(unit.championId)!.line;
  const carryHex: Hex = { row: CARRY_ROW[lineOf(units[carryIndex])], col: rng.pick(CARRY_COLUMNS) };
  units[carryIndex].hex = carryHex;

  const free = (line: "front" | "back") =>
    shuffle(rng, ROWS[line].flatMap((row) => COLUMNS.map((col) => ({ row, col })))).filter(
      (h) => h.row !== carryHex.row || h.col !== carryHex.col,
    );
  const spots = { front: free("front"), back: free("back") };
  for (const [i, unit] of units.entries()) {
    if (i !== carryIndex) unit.hex = spots[lineOf(unit)].pop();
  }
}

function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
