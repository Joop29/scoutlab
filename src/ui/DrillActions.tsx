import Link from "next/link";
import { useMemo } from "react";
import { set19 } from "@/config";
import { solve } from "@/core/solve";
import type { Lobby } from "@/core/types";
import type { Current } from "./practice";
import { PracticePanel } from "./PracticePanel";

type Props = {
  lobby: Lobby;
  practice: Current["practice"];
  practiceOver: boolean;
  onNext: () => void;
  onNextPractice: () => void;
};

/** Where to go after a normal or practice drill. */
export function DrillActions({ lobby, practice, practiceOver, onNext, onNextPractice }: Props) {
  const key = useMemo(() => solve(lobby, set19), [lobby]);
  return (
    <>
      <div className="actions">
        {practice && !practiceOver ? (
          <>
            <button className="button" onClick={onNextPractice}>
              Next practice lobby
            </button>
            <button className="button button-quiet" onClick={onNext}>
              Stop practicing
            </button>
          </>
        ) : (
          <button className="button" onClick={onNext}>
            Next lobby
          </button>
        )}
        <Link href="/report" prefetch={false}>
          See your report
        </Link>
      </div>
      {practice && (
        <PracticePanel lobby={lobby} answerKey={key} target={practice.target} over={practiceOver} />
      )}
    </>
  );
}
