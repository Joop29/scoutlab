import {
  CARRY_ITEMS,
  COPIES_FOR_TWO_STAR,
  DEAD_ZONE,
  GENERATOR_VERSION,
  GOLD_RANGE,
  HOLD_CHANCE,
  ROLL_THRESHOLD,
  TWO_STAR_FOUR_COST_CHANCE,
} from "@/config/drill";
import { Pool, copiesOf } from "./pool";
import { createRng, type Rng } from "./rng";
import { TARGET_COST, solve } from "./solve";
import type { Champion, Cost, Hex, Lobby, Play, Player, SetConfig, Star, Template, Unit } from "./types";

const MAX_ATTEMPTS = 5000;
const LEVEL = 8;
const OPPONENTS = 7;
const MAX_RIVALS = 3;
/** Copies an opponent holds when their comp uses the target, and when it doesn't. */
const COMP_COPIES = [1, 1, 2, 3, 4] as const;
const SPARE_COPIES = [1, 1, 2] as const;
const CARRY_COLUMNS = [0, 1, 5, 6];
const CARRY_ROW = { front: 1, back: 3 };
const ROWS = { front: [0, 1], back: [2, 3] };
const COLUMNS = [0, 1, 2, 3, 4, 5, 6];

/** What the player is told before scouting. */
export type Brief = { held: 1 | 2; gold: number; target: Champion; comp: Template; goal: Play };

/** How one player holds the target: its star level on the board, and one-stars on the bench. */
type TargetDeal = { board?: Star; bench: number };

type Context = {
  rng: Rng;
  pool: Pool;
  champions: Map<string, Champion>;
  /** Champions that need no unlock. */
  base: Champion[];
  target: Champion;
  shopOdds: Record<Cost, number>;
};

export function generateLobby(seed: number, cfg: SetConfig, templates: Template[]): Lobby {
  const rng = createRng(seed);
  // Fixed for every attempt. Redrawing any of these would let it lean toward the goal, and the
  // brief would then give the answer away.
  const brief = briefDrawer(cfg, templates)(rng);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const lobby = tryLobby(seed, rng, cfg, templates, brief);
    if (lobby && meetsGoal(lobby, cfg, brief.goal)) return lobby;
  }
  throw new Error(`No valid lobby for seed ${seed} after ${MAX_ATTEMPTS} attempts`);
}

/** Reads the brief a seed gives, without the cost of building its boards. */
export function briefReader(cfg: SetConfig, templates: Template[]): (seed: number) => Brief {
  const draw = briefDrawer(cfg, templates);
  return (seed) => draw(createRng(seed));
}

function briefDrawer(cfg: SetConfig, templates: Template[]): (rng: Rng) => Brief {
  const targets = cfg.champions
    .filter((c) => c.cost === TARGET_COST && !c.needsUnlock)
    .map((target) => ({ target, comps: templates.filter((t) => t.unitIds.includes(target.id)) }));

  return (rng) => {
    const held = rng.pick([1, 2] as const);
    const [minGold, maxGold] = GOLD_RANGE[held];
    const gold = rng.int(minGold, maxGold);
    const goal = rng.pick(["roll", "other"] as const);
    // The target comes first. Picking a comp first would make units that many comps use too common.
    const { target, comps } = rng.pick(targets);
    return { held, gold, goal, target, comp: rng.pick(comps) };
  };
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
  { held, gold, target, comp }: Brief,
): Lobby | null {
  const pool = new Pool(cfg);
  const base = cfg.champions.filter((c) => !c.needsUnlock);
  const champions = new Map(cfg.champions.map((c) => [c.id, c]));
  const shopOdds = cfg.shopOdds[LEVEL];
  const ctx: Context = { rng, pool, champions, base, target, shopOdds };

  // Deal every copy of the target first, so no filler unit can take one.
  pool.take(target.id, held);
  const comps = Array.from({ length: OPPONENTS }, () => rng.pick(templates));
  const deals = dealToRivals(ctx, comps);
  if (!deals) return null;

  const me = buildPlayer(ctx, "You", comp, { board: 1, bench: held - 1 });
  const opponents = deals.map((deal, i) => buildPlayer(ctx, `Player ${i + 1}`, comps[i], deal));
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

/** Null when these comps want more copies than the pool has. */
function dealToRivals({ rng, pool, target }: Context, comps: Template[]): TargetDeal[] | null {
  const uses = comps.map((comp) => comp.unitIds.includes(target.id));
  const rivals = comps.flatMap((comp, i) => {
    // A comp is never without its carry.
    const holds = comp.carryId === target.id || rng.next() < HOLD_CHANCE[uses[i] ? "inComp" : "spare"];
    return holds ? [i] : [];
  });
  if (rivals.length > MAX_RIVALS) return null;

  const deals: TargetDeal[] = comps.map(() => ({ bench: 0 }));
  for (const i of shuffle(rng, rivals)) {
    const copies = Math.min(rng.pick(uses[i] ? COMP_COPIES : SPARE_COPIES), pool.left(target.id));
    if (copies === 0) return null;
    pool.take(target.id, copies);
    if (!uses[i]) deals[i] = { bench: copies };
    else if (copies < COPIES_FOR_TWO_STAR) deals[i] = { board: 1, bench: copies - 1 };
    else deals[i] = { board: 2, bench: copies - COPIES_FOR_TWO_STAR };
  }
  return deals;
}

function buildPlayer(ctx: Context, name: string, comp: Template, deal: TargetDeal): Player | null {
  const { rng, pool, base, target } = ctx;
  const ids = comp.unitIds;
  const carryIndex = ids.indexOf(comp.carryId);

  const units: Unit[] = [];
  for (const id of ids) {
    if (deal.board && id === target.id) {
      units.push({ championId: id, star: deal.board, items: [] });
      continue;
    }
    const unit = takeUnit(ctx, id, new Set([...ids, ...units.map((u) => u.championId)]));
    if (!unit) return null;
    units.push(unit);
  }

  giveItems(rng, units, carryIndex);
  placeUnits(ctx, units, carryIndex);

  const bench: Unit[] = Array.from({ length: deal.bench }, () => ({ championId: target.id, star: 1, items: [] }));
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
