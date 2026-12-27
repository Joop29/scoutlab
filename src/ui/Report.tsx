"use client";

import Link from "next/link";
import { useState } from "react";
import { TIMERS } from "@/config/drill";
import {
  buildReport,
  type CountHabit,
  type HolderHabit,
  type Report as ReportData,
  type Tally,
  type WeakSpot,
} from "@/core/report";
import { clearAttempts, readAttempts } from "./attempts";
import { copiesText } from "./names";
import { PhaseHeading } from "./PhaseHeading";

const QUESTIONS = ["Who holds your unit", "Copies left", "Carry side", "Roll or not"];
const DRILLS_FOR_PERCENT = 10;

const drillsText = (n: number) => `${n} ${n === 1 ? "drill" : "drills"}`;

export function Report() {
  const [saved, setSaved] = useState(readAttempts);

  if (saved.length === 0) {
    return (
      <main className="page report" key="empty">
        <PhaseHeading>Your report</PhaseHeading>
        <p className="lead">No drills yet. Finish one, and this page starts showing what you miss.</p>
        <p>Drills are saved in this browser. If it blocks site storage, they can&apos;t be saved.</p>
        <Link href="/" className="button">
          Play a drill
        </Link>
      </main>
    );
  }

  const report = buildReport(saved, TIMERS);
  const reread = () => setSaved(readAttempts());
  const clear = () => {
    clearAttempts();
    reread();
  };

  return (
    <main className="page report" key="report">
      <PhaseHeading>Your report</PhaseHeading>
      <WeakSpotPanel weakSpot={report.weakSpot} all={report.all} />
      <Habits count={report.countHabit} holders={report.holderHabit} />
      <Accuracy report={report} />
      <div className="actions">
        <Link href="/" className="button">
          Play a drill
        </Link>
        <ClearDrills saved={saved.length} onAsk={reread} onClear={clear} />
      </div>
    </main>
  );
}

function WeakSpotPanel({ weakSpot, all }: { weakSpot: WeakSpot; all: Tally[] }) {
  switch (weakSpot.kind) {
    case "waiting":
      return (
        <p className="lead">
          Finish {weakSpot.drillsNeeded} more {weakSpot.drillsNeeded === 1 ? "drill" : "drills"} to see your
          weak spot.
        </p>
      );
    case "none":
      return (
        <section className="weak-spot">
          <h2>No weak spot yet</h2>
          <p>You got every question right.</p>
        </section>
      );
    case "found": {
      const names = weakSpot.questions.map((q) => QUESTIONS[q].toLowerCase());
      const { right, total } = all[weakSpot.questions[0]];
      return (
        <section className="weak-spot">
          <h2>
            Your weak {names.length === 1 ? "spot" : "spots"}: {listText(names)}
          </h2>
          <p>
            You got {right} of {total} right{names.length > 1 && " on each"}.
          </p>
        </section>
      );
    }
  }
}

function listText(items: string[]): string {
  return items.length === 1 ? items[0] : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

function Habits({ count, holders }: { count: CountHabit | null; holders: HolderHabit | null }) {
  if (!count && !holders) return null;
  return (
    <section className="weak-spot">
      <h2>Your habits</h2>
      {count && <p>{countText(count)}</p>}
      {holders && <p>{holderText(holders)}</p>}
    </section>
  );
}

function countText(habit: CountHabit): string {
  if (habit.lean === "even") return "When you miscount, you go too high as often as too low.";
  const direction = habit.lean === "tooMany" ? "too many" : "too few";
  const size = copiesText(Math.round(habit.averageOff));
  return `When you miscount, you usually think there are ${direction} left (${habit.times} of ${habit.misses} misses), by about ${size}.`;
}

function holderText({ missed, wronglyNamed, misses }: HolderHabit): string {
  return `Of ${misses} wrong answers about who holds your unit, ${missed} missed a player who has it and ${wronglyNamed} named a player who doesn't.`;
}

function Accuracy({ report }: { report: ReportData }) {
  return (
    <section className="weak-spot">
      <h2>Right answers by timer</h2>
      <div className="table-scroll">
        <table className="answers report-table">
          <thead>
            <tr>
              <th scope="col">Question</th>
              {report.columns.map(({ seconds }) => (
                <th key={seconds} scope="col">
                  {seconds} s
                </th>
              ))}
              <th scope="col">All</th>
            </tr>
          </thead>
          <tbody>
            {QUESTIONS.map((question, q) => (
              <tr key={question}>
                <th scope="row">{question}</th>
                {report.columns.map(({ seconds, tallies }) => (
                  <td key={seconds}>{tallyText(tallies[q])}</td>
                ))}
                <td>{tallyText(report.all[q])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">
        {drillsText(report.drills)} counted. Only your first try at each lobby counts. Drills are saved in
        this browser only.
      </p>
    </section>
  );
}

function tallyText({ right, total }: Tally): string {
  if (total === 0) return "None yet";
  const count = `${right} of ${total}`;
  if (total < DRILLS_FOR_PERCENT) return count;
  const rounded = Math.round((right / total) * 100);
  // Only a clean sheet shows 100%, and only a blank one shows 0%.
  const shown = right === 0 || right === total ? rounded : Math.min(99, Math.max(1, rounded));
  return `${count} (${shown}%)`;
}

type ClearProps = { saved: number; onAsk: () => void; onClear: () => void };

function ClearDrills({ saved, onAsk, onClear }: ClearProps) {
  const [step, setStep] = useState<"idle" | "asking" | "kept">("idle");
  if (step !== "asking") {
    const ask = () => {
      onAsk();
      setStep("asking");
    };
    return (
      <button key="ask" className="button button-quiet" autoFocus={step === "kept"} onClick={ask}>
        Clear my drills
      </button>
    );
  }
  return (
    <div className="actions" role="group" aria-label="Clear my drills">
      <p id="clear-warning">This deletes your saved drills and can&apos;t be undone.</p>
      <button className="button button-danger" aria-describedby="clear-warning" onClick={onClear}>
        Clear {drillsText(saved)}
      </button>
      <button
        className="button button-quiet"
        aria-describedby="clear-warning"
        autoFocus
        onClick={() => setStep("kept")}
      >
        Keep them
      </button>
    </div>
  );
}
