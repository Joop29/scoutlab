import { set19, templates } from "@/config";
import { TIMERS } from "@/config/drill";
import { generateLobby } from "@/core/generator";
import { fitsPractice, pickPractice, type PracticePick } from "@/core/practice";
import { buildReport, type WeakSpot } from "@/core/report";
import { createRng } from "@/core/rng";
import { solve } from "@/core/solve";
import { isQuestion, readAttempts } from "./attempts";
import { HOME_PATH } from "./homePath";
import { parseSeed, randomSeed } from "./seed";

const PRACTICE_KEY = "scoutlab.practice";
/** Enough to go Back through a sitting. */
const REMEMBERED = 50;
export const PRACTICE_LINK = `${HOME_PATH}?practice=1`;

/** `practice` is null outside practice. */
export type Current = { seed: number; practice: Pick<PracticePick, "target"> | null };

export const normalDrill = (): Current => ({ seed: randomSeed(), practice: null });

export function currentWeakSpot(): WeakSpot {
  return buildReport(readAttempts(), TIMERS).weakSpot;
}

/** The next practice lobby, or a normal drill when there is no weak spot to practise. */
export function practiceDrill(): Current {
  const weakSpot = currentWeakSpot();
  if (weakSpot.kind !== "found") return normalDrill();
  const { seed, target } = pickPractice(weakSpot.questions, set19, templates, createRng(randomSeed()));
  return { seed, practice: { target } };
}

/** Reads the address. A reload of a practice lobby picks up where it was. */
export function openDrill(): Current {
  const params = new URLSearchParams(window.location.search);
  const seed = parseSeed(params.get("seed"));
  if (seed !== null) {
    const saved = readPractice().find((p) => p.seed === seed);
    return { seed, practice: saved ? { target: stillTests(saved) ? saved.target : null } : null };
  }
  return params.has("practice") ? practiceDrill() : normalDrill();
}

/** Keeps practice out of the address, so a shared link is always a plain lobby. */
export function rememberDrill({ seed, practice }: Current): void {
  window.history.replaceState(null, "", `?seed=${seed}`);
  if (!practice) return;
  const others = readPractice().filter((p) => p.seed !== seed);
  try {
    const picks = [{ seed, target: practice.target }, ...others].slice(0, REMEMBERED);
    sessionStorage.setItem(PRACTICE_KEY, JSON.stringify(picks));
  } catch {
    // Storage is blocked. Practice still works until the page reloads.
  }
}

/** A site update can turn a seed into another lobby, which may not test the question any more. */
function stillTests({ seed, target }: PracticePick): boolean {
  if (target === null) return false;
  const lobby = generateLobby(seed, set19, templates);
  return fitsPractice(target, lobby, solve(lobby, set19));
}

/** This tab's practice lobbies, newest first. */
function readPractice(): PracticePick[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(PRACTICE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((p) => p && (p.target === null || isQuestion(p.target))) : [];
  } catch {
    return [];
  }
}
