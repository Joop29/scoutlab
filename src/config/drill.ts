export const TIMERS = [30, 15, 8] as const;
export const ROLL_THRESHOLD = 0.5;
/** Lobbies this close to the threshold are never served. */
export const DEAD_ZONE = 0.05;
export const COPIES_FOR_TWO_STAR = 3;
export const GOLD_RANGE = [20, 60] as const;
/** Raise this when code, config or templates change what a seed produces. */
export const GENERATOR_VERSION = 2;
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
