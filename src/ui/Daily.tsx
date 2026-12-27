"use client";

import { useState } from "react";
import { GENERATOR_VERSION } from "@/config/drill";
import type { Answers, Attempt } from "@/core/types";
import { readAttempts, saveDrill } from "./attempts";
import { Brief } from "./Brief";
import { DailyPanel } from "./DailyPanel";
import { type Day, dayName, seedForDay, today } from "./day";
import { PhaseHeading } from "./PhaseHeading";
import { Quiz } from "./Quiz";
import { Results } from "./Results";
import { Scout } from "./Scout";
import { useDrill } from "./useDrill";

const DAILY_SECONDS = 15;

const findDaily = (day: Day) => readAttempts().find((a) => a.daily === day);

export function Daily() {
  const [day, setDay] = useState(() => today());
  return <DailyDrill key={day} day={day} onNewDay={() => setDay(today())} />;
}

function DailyDrill({ day, onNewDay }: { day: Day; onNewDay: () => void }) {
  const { lobby, state, dispatch } = useDrill(seedForDay(day));
  const [done, setDone] = useState<Attempt | undefined>(() => findDaily(day));

  if (done) {
    const panel = (
      <DailyPanel day={day} correct={done.correct} saved={findDaily(day) !== undefined} onNewDay={onNewDay} />
    );
    // After an update that changes lobbies, today's boards aren't the ones this player saw.
    return done.generatorVersion === GENERATOR_VERSION ? (
      <Results lobby={lobby} answers={done.answers} actions={panel} />
    ) : (
      <main className="page results">
        <PhaseHeading>You got {done.correct.filter(Boolean).length} of 4</PhaseHeading>
        {panel}
        <p>A site update changed how lobbies are made, so the boards you saw can&apos;t be shown.</p>
      </main>
    );
  }

  switch (state.phase) {
    case "brief": {
      const start = () => {
        if (today() !== day) return onNewDay();
        // Another tab may have finished it since this page opened.
        const elsewhere = findDaily(day);
        if (elsewhere) return setDone(elsewhere);
        dispatch({ type: "start", seconds: DAILY_SECONDS });
      };
      return (
        <Brief
          lobby={lobby}
          title={`Daily Lobby, ${dayName(day)}`}
          lead={`Everyone gets this lobby today. You have ${DAILY_SECONDS} seconds and one try.`}
        >
          <button className="button" onClick={start}>
            Start
          </button>
        </Brief>
      );
    }
    case "scout":
      return (
        <Scout lobby={lobby} seconds={state.seconds} onDone={() => dispatch({ type: "finishScout" })} />
      );
    case "quiz": {
      const submit = (answers: Answers) =>
        setDone(findDaily(day) ?? saveDrill(lobby, state.seconds, answers, { daily: day }));
      return <Quiz lobby={lobby} onSubmit={submit} />;
    }
    case "results":
      return null; // Never reached. `done` shows the results.
  }
}
