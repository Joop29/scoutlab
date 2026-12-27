"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { TIMERS } from "@/config/drill";
import {
  buildReport,
  RECENT_DRILLS,
  type CountHabit,
  type HolderHabit,
  type Report as ReportData,
  type Tally,
  type WeakSpot,
} from "@/core/report";
import { clearAttempts, readAttempts } from "./attempts";
import { QUESTION_NAMES, copiesText, listText } from "./names";
import { PhaseHeading } from "./PhaseHeading";
import { PRACTICE_LINK } from "./practice";

const DRILLS_FOR_PERCENT = 10;

const drillsText = (n: number) => `${n} ${n === 1 ? "drill" : "drills"}`;

export function Report() {
  const [saved, setSaved] = useState(readAttempts);
  const reread = () => setSaved(readAttempts());

  // Going Back can bring this page back as it was, without the drills finished since.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setSaved(readAttempts());
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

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
  const clear = () => {
    clearAttempts();
    reread();
  };

  return (
    <main className="page report" key="report">
      <PhaseHeading>Your report</PhaseHeading>
      <WeakSpotPanel weakSpot={report.weakSpot} />
      <Habits count={report.countHabit} holders={report.holderHabit} />
      <Accuracy report={report} />
      <PracticeScores practice={report.practice} />
      <div className="actions">
        <Link href="/" className="button">
          Play a drill
        </Link>
        <ClearDrills saved={saved.length} onAsk={reread} onClear={clear} />
      </div>
    </main>
  );
}

function WeakSpotPanel({ weakSpot }: { weakSpot: WeakSpot }) {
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
          <p>You got every question right in your recent drills.</p>
        </section>
      );
    case "found": {
      const names = weakSpot.questions.map((q) => QUESTION_NAMES[q].toLowerCase());
      const { right, total } = weakSpot;
      return (
        <section className="weak-spot">
          <h2>
            Your weak {names.length === 1 ? "spot" : "spots"}: {listText(names)}
          </h2>
          <p>
            You got {right} of {total === RECENT_DRILLS && "your last "}
            {total} right{names.length > 1 && " on each"}.
          </p>
          <div className="actions">
            {/* A full page load, so the drill page reads the address after it changes. */}
            <a href={PRACTICE_LINK} className="button">
              Practice {names.length === 1 ? "this" : "these"}
            </a>
          </div>
        </section>
      );
    }
  }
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
            {QUESTION_NAMES.map((question, q) => (
              <tr key={question}>
                <th scope="row">{question}</th>
                {report.columns.map(({ seconds, tallies }) => (
                  <td key={seconds}>{tallyCell(tallies[q])}</td>
                ))}
                <td>{tallyCell(report.all[q])}</td>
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

function PracticeScores({ practice }: { practice: ReportData["practice"] }) {
  if (practice.length === 0) return null;
  return (
    <section className="weak-spot">
      <h2>Practice lobbies</h2>
      <ul className="notes">
        {practice.map((score) => (
          <li key={score.question}>
            {QUESTION_NAMES[score.question]}: {tallyText(score)}
          </li>
        ))}
      </ul>
      <p className="hint">These were picked to be harder, so they aren&apos;t in the table above.</p>
    </section>
  );
}

function tallyCell(tally: Tally): ReactNode {
  if (tally.total > 0) return tallyText(tally);
  return (
    <span className="none-yet" role="img" aria-label="None yet">
      –
    </span>
  );
}

function tallyText({ right, total }: Tally): string {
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
