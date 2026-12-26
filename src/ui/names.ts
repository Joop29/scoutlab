import { set19 } from "@/config";
import type { Champion, Play } from "@/core/types";

const byId = new Map(set19.champions.map((c) => [c.id, c]));

export function championOf(id: string): Champion {
  return byId.get(id)!;
}

export const copiesText = (n: number) => `${n} ${n === 1 ? "copy" : "copies"}`;
export const percent = (chance: number) => `${Math.round(chance * 100)}%`;
export const PLAY_TEXT: Record<Play, string> = { roll: "roll", other: "play another unit" };
