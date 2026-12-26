import { useMemo, useReducer } from "react";
import { set19, templates } from "@/config";
import { generateLobby } from "@/core/generator";
import type { Answers } from "@/core/types";

export type DrillState =
  | { phase: "brief" }
  | { phase: "scout"; seconds: number }
  | { phase: "quiz"; seconds: number }
  | { phase: "results"; seconds: number; answers: Answers };

type Action =
  | { type: "start"; seconds: number }
  | { type: "finishScout" }
  | { type: "submit"; answers: Answers };

function reduce(state: DrillState, action: Action): DrillState {
  if (state.phase === "brief" && action.type === "start") {
    return { phase: "scout", seconds: action.seconds };
  }
  if (state.phase === "scout" && action.type === "finishScout") {
    return { phase: "quiz", seconds: state.seconds };
  }
  if (state.phase === "quiz" && action.type === "submit") {
    return { phase: "results", seconds: state.seconds, answers: action.answers };
  }
  return state;
}

export function useDrill(seed: number) {
  const lobby = useMemo(() => generateLobby(seed, set19, templates), [seed]);
  const [state, dispatch] = useReducer(reduce, { phase: "brief" });
  return { lobby, state, dispatch };
}
