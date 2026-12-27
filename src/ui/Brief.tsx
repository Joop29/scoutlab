import { useEffect, type ReactNode } from "react";
import { TIMERS } from "@/config/drill";
import type { Lobby } from "@/core/types";
import { BoardView } from "./BoardView";
import { Facts } from "./Facts";
import { championOf } from "./names";
import { PhaseHeading } from "./PhaseHeading";
import { Portrait, preloadPortraits } from "./Portrait";

const DIFFICULTY: Record<(typeof TIMERS)[number], string> = { 30: "easy", 15: "medium", 8: "hard" };

type Props = { lobby: Lobby; title: string; lead: string; children: ReactNode };

/** `children` is how the player starts. */
export function Brief({ lobby, title, lead, children }: Props) {
  const target = championOf(lobby.targetId).name;
  useEffect(() => preloadPortraits(lobby), [lobby]);
  return (
    <main className="page brief">
      <div className="brief-text">
        <div className="target">
          <Portrait championId={lobby.targetId} className="target-portrait" />
          <PhaseHeading>{title}</PhaseHeading>
        </div>
        <p className="lead">{lead}</p>
        <Facts lobby={lobby} />
        <h2>What to look for</h2>
        <ul className="look-for">
          <li>Every {target}, on boards and benches. Two stars is 3 copies.</li>
          <li>
            Which side {lobby.opponents[lobby.nextOpponent].name}&apos;s carry is on. The carry is the
            unit with three items.
          </li>
        </ul>
        {children}
      </div>
      <BoardView player={lobby.me} />
    </main>
  );
}

export function TimerChoice({ onStart }: { onStart: (seconds: number) => void }) {
  return (
    <>
      <h2 id="timers">How long do you want?</h2>
      <div className="timers" role="group" aria-labelledby="timers">
        {TIMERS.map((seconds) => (
          <button key={seconds} className="button" onClick={() => onStart(seconds)}>
            {seconds} seconds <small>{DIFFICULTY[seconds]}</small>
          </button>
        ))}
      </div>
    </>
  );
}
