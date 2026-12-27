/** A date in the player's own time zone, as YYYY-MM-DD. */
export type Day = string;

export const isDay = (x: unknown): x is Day => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);

export function today(now = new Date()): Day {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The date is the seed, so everyone gets the same lobby without a server. */
export function seedForDay(day: Day): number {
  return Number(day.replaceAll("-", ""));
}

export function dayName(day: Day): string {
  return midnightOf(day).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}

/** Time until the day after `day` starts, in words. Null once it has. */
export function untilNextDay(day: Day, now = new Date()): string | null {
  const ms = midnightOf(day, 1).getTime() - now.getTime();
  if (ms <= 0) return null;
  const minutes = Math.floor(ms / 60_000);
  if (minutes === 0) return "less than a minute";
  const hours = Math.floor(minutes / 60);
  return hours === 0 ? `${minutes} min` : `${hours} h ${minutes % 60} min`;
}

function midnightOf(day: Day, daysLater = 0): Date {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date + daysLater);
}
