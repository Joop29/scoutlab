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
import { copiesText, percent } from "./names";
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
        <Link href="/" className="button">
          Play a drill
        </Link>
      </main>
    );
  }

  const report = buildReport(saved, TIMERS);
  const clear = () => {
    clearAttempts();
    setSaved(readAttempts());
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
        <ClearDrills saved={saved.length} onClear={clear} />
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
          <p>You got every question right. Try a shorter timer.</p>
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

function countText({ lean, times, misses, averageOff }: CountHabit): string {
  const size = `by about ${copiesText(Math.round(averageOff))}`;
  if (lean === "even") return `When you miscount, you go too high as often as too low, ${size}.`;
  const direction = lean === "tooMany" ? "too many" : "too few";
  return `When you miscount, you usually think there are ${direction} left (${times} of ${misses} misses), ${size}.`;
}

function holderText({ lean, missed, wronglyNamed, misses }: HolderHabit): string {
  if (lean === "even") {
    return "When you get the holders wrong, you miss a player who has your unit as often as you name one who doesn't.";
  }
  return lean === "missed"
    ? `When you get the holders wrong, you usually miss a player who has your unit (${missed} of ${misses} misses).`
    : `When you get the holders wrong, you usually name a player who doesn't have your unit (${wronglyNamed} of ${misses} misses).`;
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
  return total >= DRILLS_FOR_PERCENT ? `${count} (${percent(right / total)})` : count;
}

function ClearDrills({ saved, onClear }: { saved: number; onClear: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button className="button button-quiet" onClick={() => setAsking(true)}>
        Clear my drills
      </button>
    );
  }
  return (
    <div className="actions" role="group" aria-label="Clear my drills">
      <p>This deletes your saved drills and can&apos;t be undone.</p>
      <button className="button button-danger" onClick={onClear}>
        Clear {drillsText(saved)}
      </button>
      <button className="button button-quiet" autoFocus onClick={() => setAsking(false)}>
        Keep them
      </button>
    </div>
  );
}
