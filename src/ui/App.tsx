"use client";

import { useEffect, useState } from "react";
import type { Answers, Lobby } from "@/core/types";
import { saveDrill } from "./attempts";
import { Brief, TimerChoice } from "./Brief";
import { DrillActions } from "./DrillActions";
import { championOf } from "./names";
import { Quiz } from "./Quiz";
import { Results } from "./Results";
import { Scout } from "./Scout";
import { type Current, currentWeakSpot, normalDrill, openDrill, practiceDrill, rememberDrill } from "./practice";
import { useDrill } from "./useDrill";

export function App() {
  const [current, setCurrent] = useState(openDrill);

  // Reloading the page, or sending the link, gives the same lobby.
  useEffect(() => {
    rememberDrill(current);
  }, [current]);

  return (
    <Drill
      key={current.seed}
      current={current}
      onNext={() => setCurrent(normalDrill())}
      onNextPractice={() => setCurrent(practiceDrill())}
    />
  );
}

type DrillProps = { current: Current; onNext: () => void; onNextPractice: () => void };

function Drill({ current: { seed, practice }, onNext, onNextPractice }: DrillProps) {
  const { lobby, state, dispatch } = useDrill(seed);

  switch (state.phase) {
    case "brief":
      return (
        <Brief
          lobby={lobby}
          title={`Who else is holding ${championOf(lobby.targetId).name}?`}
          lead="Look through seven opponents' boards and benches before the clock runs out. Then answer four questions from memory."
        >
          <TimerChoice onStart={(seconds) => dispatch({ type: "start", seconds })} />
        </Brief>
      );
    case "scout":
      return (
        <Scout lobby={lobby} seconds={state.seconds} onDone={() => dispatch({ type: "finishScout" })} />
      );
    case "quiz": {
      const submit = (answers: Answers) => {
        const target = practice?.target ?? null;
        saveDrill(lobby, state.seconds, answers, target === null ? {} : { practice: target });
        dispatch({ type: "submit", answers });
      };
      return <Quiz lobby={lobby} onSubmit={submit} />;
    }
    case "results":
      return (
        <DrillResults
          lobby={lobby}
          answers={state.answers}
          practice={practice}
          onNext={onNext}
          onNextPractice={onNextPractice}
        />
      );
  }
}

type DrillResultsProps = Omit<DrillProps, "current"> & {
  lobby: Lobby;
  answers: Answers;
  practice: Current["practice"];
};

function DrillResults({ lobby, answers, practice, onNext, onNextPractice }: DrillResultsProps) {
  // This drill is already saved, so it can be the one that ends practice.
  const [practiceOver] = useState(() => practice !== null && currentWeakSpot().kind !== "found");
  const practicing = practice !== null && !practiceOver;
  return (
    <Results
      lobby={lobby}
      answers={answers}
      actions={
        <DrillActions
          lobby={lobby}
          practice={practice}
          practiceOver={practiceOver}
          onNext={onNext}
          onNextPractice={onNextPractice}
        />
      }
      onAgain={practicing ? onNextPractice : onNext}
    />
  );
}
