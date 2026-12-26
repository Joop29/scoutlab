const MAX_SEED = 2 ** 32 - 1;

/** Reads the `seed` value from the address. Null when it isn't a whole number in range. */
export function parseSeed(raw: string | null): number | null {
  if (raw === null || !/^\d+$/.test(raw)) return null;
  const seed = Number(raw);
  return seed <= MAX_SEED ? seed : null;
}

export function randomSeed(): number {
  return Math.floor(Math.random() * (MAX_SEED + 1));
}
