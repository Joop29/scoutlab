import type { Attempt } from "@/core/types";

export const ATTEMPTS_KEY = "scoutlab.attempts";

function readAttempts(): Attempt[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(ATTEMPTS_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Keeps history for the V2 scouting report. Losing it must never block the results. */
export function saveAttempt(attempt: Attempt): void {
  const attempts = [...readAttempts(), attempt];
  try {
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts));
  } catch {
    // Storage is full or blocked.
  }
}
