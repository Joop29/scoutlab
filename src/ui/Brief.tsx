import { TIMERS } from "@/config/drill";
import type { Lobby } from "@/core/types";
import { BoardView } from "./BoardView";
import { Facts } from "./Facts";
import { championOf } from "./names";
import { PhaseHeading } from "./PhaseHeading";

const DIFFICULTY: Record<(typeof TIMERS)[number], string> = { 30: "easy", 15: "medium", 8: "hard" };

export function Brief({ lobby, onStart }: { lobby: Lobby; onStart: (seconds: number) => void }) {
  const target = championOf(lobby.targetId).name;
  return (
    <main className="page brief">
      <div className="brief-text">
        <PhaseHeading>Who else is holding {target}?</PhaseHeading>
        <p className="lead">
          Look through seven opponents&apos; boards and benches before the clock runs out. Then answer
          four questions from memory.
        </p>
        <Facts lobby={lobby} />
        <h2>What to look for</h2>
        <ul className="look-for">
          <li>Every {target}, on boards and benches. Two stars is 3 copies.</li>
          <li>
            Which side {lobby.opponents[lobby.nextOpponent].name}&apos;s carry is on. The carry is the
            unit with three items.
          </li>
        </ul>
        <h2 id="timers">How long do you want?</h2>
        <div className="timers" role="group" aria-labelledby="timers">
          {TIMERS.map((seconds) => (
            <button key={seconds} className="button" onClick={() => onStart(seconds)}>
              {seconds} seconds <small>{DIFFICULTY[seconds]}</small>
            </button>
          ))}
        </div>
      </div>
      <BoardView player={lobby.me} />
    </main>
  );
}
