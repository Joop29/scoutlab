export const TIMERS = [30, 15, 8] as const;
export const ROLL_THRESHOLD = 0.5;
/** Lobbies this close to the threshold are never served. */
export const DEAD_ZONE = 0.05;
export const COPIES_FOR_TWO_STAR = 3;
/**
 * Lowest and highest gold, by copies you hold. Each amount can be a roll or a pass depending on
 * what opponents hold, so gold alone never answers the question.
 */
export const GOLD_RANGE = { 1: [36, 60], 2: [18, 40] } as const;
/**
 * How often a 4-cost on a board is 2-star, apart from the target. Our estimate for 4-2, not a
 * sourced number.
 */
export const TWO_STAR_FOUR_COST_CHANCE = 0.1;
/** Raise this when code, config or templates change what a seed produces. */
export const GENERATOR_VERSION = 4;
export const CARRY_ITEMS = [
  "Infinity Edge",
  "Last Whisper",
  "Deathblade",
  "Jeweled Gauntlet",
  "Spear of Shojin",
  "Striker's Flail",
  "Guinsoo's Rageblade",
  "Bloodthirster",
  "Edge of Night",
];
