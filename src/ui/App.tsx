"use client";

import { useEffect, useState } from "react";
import { set19 } from "@/config";
import { grade } from "@/core/grading";
import { solve } from "@/core/solve";
import type { Answers } from "@/core/types";
import { saveAttempt } from "./attempts";
import { Brief } from "./Brief";
import { Quiz } from "./Quiz";
import { Results } from "./Results";
import { Scout } from "./Scout";
import { parseSeed, randomSeed } from "./seed";
import { useDrill } from "./useDrill";

export function App() {
  const [seed, setSeed] = useState(
    () => parseSeed(new URLSearchParams(window.location.search).get("seed")) ?? randomSeed(),
  );

  // Reloading the page, or sending the link, gives the same lobby.
  useEffect(() => {
    window.history.replaceState(null, "", `?seed=${seed}`);
  }, [seed]);

  return <Drill key={seed} seed={seed} onNext={() => setSeed(randomSeed())} />;
}

function Drill({ seed, onNext }: { seed: number; onNext: () => void }) {
  const { lobby, state, dispatch } = useDrill(seed);

  switch (state.phase) {
    case "brief":
      return <Brief lobby={lobby} onStart={(seconds) => dispatch({ type: "start", seconds })} />;
    case "scout":
      return (
        <Scout lobby={lobby} seconds={state.seconds} onDone={() => dispatch({ type: "finishScout" })} />
      );
    case "quiz": {
      const submit = (answers: Answers) => {
        const key = solve(lobby, set19);
        saveAttempt({
          seed,
          generatorVersion: lobby.generatorVersion,
          seconds: state.seconds,
          answers,
          correct: grade(answers, key),
          key,
          finishedAt: new Date().toISOString(),
        });
        dispatch({ type: "submit", answers });
      };
      return <Quiz lobby={lobby} onSubmit={submit} />;
    }
    case "results":
      return <Results lobby={lobby} answers={state.answers} onNext={onNext} />;
  }
}
