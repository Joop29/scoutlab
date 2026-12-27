import Link from "next/link";
import { useEffect, useState } from "react";
import { type Day, dayName, untilNextDay } from "./day";

const SHORT_NAMES = ["Holders", "Copies", "Carry", "Roll"];
const TICK_MS = 10_000;

type Props = { day: Day; correct: boolean[]; saved: boolean; onNewDay: () => void };

export function DailyPanel({ day, correct, saved, onNewDay }: Props) {
  const wait = useNextDay(day);
  return (
    <section className="weak-spot" aria-labelledby="daily-title">
      <h2 id="daily-title">Daily Lobby, {dayName(day)}</h2>
      {!saved && <p>Your browser couldn&apos;t save your result. It will be gone when you leave this page.</p>}
      <p>{wait === null ? "A new lobby is ready." : `${saved ? "That was your try for today. " : ""}Next lobby in ${wait}.`}</p>
      <div className="actions">
        {wait === null && (
          <button className="button" onClick={onNewDay}>
            Play today&apos;s lobby
          </button>
        )}
        <CopyResult text={resultText(day, correct)} />
        <Link href="/report" prefetch={false}>
          See your report
        </Link>
      </div>
    </section>
  );
}

/** Safe to share: it says which questions were right, never the answers. */
function resultText(day: Day, correct: boolean[]): string {
  const marks = SHORT_NAMES.map((name, i) => `${name} ${correct[i] ? "✅" : "❌"}`);
  return `ScoutLab Daily, ${dayName(day)}: ${correct.filter(Boolean).length} of 4\n${marks.join(" ")}`;
}

function useNextDay(day: Day): string | null {
  const [wait, setWait] = useState(() => untilNextDay(day));
  useEffect(() => {
    const timer = setInterval(() => setWait(untilNextDay(day)), TICK_MS);
    return () => clearInterval(timer);
  }, [day]);
  return wait;
}

function CopyResult({ text }: { text: string }) {
  const [outcome, setOutcome] = useState<"copied" | "blocked" | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setOutcome("copied");
    } catch {
      setOutcome("blocked");
    }
  };
  return (
    <>
      <span className="copy">
        <button className="button button-quiet" onClick={copy}>
          Copy result
        </button>
        <span role="status">{outcome === "copied" && "Copied"}</span>
      </span>
      {outcome === "blocked" && (
        <label className="copy-by-hand">
          Your browser blocked copying. Copy this:
          <textarea readOnly autoFocus rows={2} value={text} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </>
  );
}
