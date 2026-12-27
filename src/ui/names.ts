import { set19 } from "@/config";
import { ROLL_THRESHOLD } from "@/config/drill";
import type { Champion, Play } from "@/core/types";

const byId = new Map(set19.champions.map((c) => [c.id, c]));

export function championOf(id: string): Champion {
  return byId.get(id)!;
}

/** In quiz order. */
export const QUESTION_NAMES = ["Who holds your unit", "Copies left", "Carry side", "Roll or not"];

export function listText(items: string[]): string {
  return items.length === 1 ? items[0] : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

export const copiesText = (n: number) => `${n} ${n === 1 ? "copy" : "copies"}`;

/** Whole percent, unless rounding would lift a chance onto the roll line it doesn't reach. */
export function percent(chance: number): string {
  const rounded = Math.round(chance * 100);
  const crossesLine = chance < ROLL_THRESHOLD && rounded >= ROLL_THRESHOLD * 100;
  return crossesLine ? `${Math.floor(chance * 1000) / 10}%` : `${rounded}%`;
}

export const PLAY_TEXT: Record<Play, string> = { roll: "roll", other: "play another unit" };
