import { set19, templates } from "@/config";
import { TIMERS } from "@/config/drill";
import { pickPractice, type PracticePick } from "@/core/practice";
import { buildReport, type WeakSpot } from "@/core/report";
import { createRng } from "@/core/rng";
import { isQuestion, readAttempts } from "./attempts";
import { parseSeed, randomSeed } from "./seed";

const PRACTICE_KEY = "scoutlab.practice";
export const PRACTICE_LINK = "/?practice=1";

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
    const saved = readPractice();
    return { seed, practice: saved?.seed === seed ? { target: saved.target } : null };
  }
  return params.has("practice") ? practiceDrill() : normalDrill();
}

/** Keeps practice out of the address, so a shared link is always a plain lobby. */
export function rememberDrill({ seed, practice }: Current): void {
  window.history.replaceState(null, "", `?seed=${seed}`);
  try {
    if (practice) sessionStorage.setItem(PRACTICE_KEY, JSON.stringify({ seed, target: practice.target }));
    else sessionStorage.removeItem(PRACTICE_KEY);
  } catch {
    // Storage is blocked. Practice still works until the page reloads.
  }
}

function readPractice(): PracticePick | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(PRACTICE_KEY) ?? "null");
    return saved && (saved.target === null || isQuestion(saved.target)) ? saved : null;
  } catch {
    return null;
  }
}
