import { useEffect, useState } from "react";
import type { Lobby } from "@/core/types";
import { BoardView } from "./BoardView";
import { championOf } from "./names";
import { PhaseHeading } from "./PhaseHeading";
import { Portrait } from "./Portrait";
import { useCountdown } from "./useCountdown";

type Props = { lobby: Lobby; seconds: number; onDone: () => void };

export function Scout({ lobby, seconds, onDone }: Props) {
  const [shown, setShown] = useState(0);
  const left = useCountdown(seconds, onDone);
  const opponents = lobby.opponents.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const index = Number(e.key) - 1;
      if (Number.isInteger(index) && index >= 0 && index < opponents) setShown(index);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [opponents]);

  return (
    <main className="page scout">
      <div className="clock">
        <div className="target">
          <Portrait championId={lobby.targetId} className="target-portrait" />
          <PhaseHeading>Find every {championOf(lobby.targetId).name}</PhaseHeading>
        </div>
        <span className="clock-number" role="timer">
          {Math.ceil(left)}
        </span>
        <div className="clock-line" style={{ transform: `scaleX(${left / seconds})` }} />
      </div>
      <div className="tabs" role="group" aria-label="Opponents">
        {lobby.opponents.map((player, i) => (
          <button key={player.name} className="tab" aria-pressed={i === shown} onClick={() => setShown(i)}>
            {player.name}
            {i === lobby.nextOpponent && <small>Next fight</small>}
          </button>
        ))}
      </div>
      <BoardView player={lobby.opponents[shown]} />
      <div className="scout-end">
        <p className="key-hint">
          Press <kbd>1</kbd> to <kbd>7</kbd> to switch boards
        </p>
        <button className="button button-quiet" onClick={onDone}>
          I&apos;m done scouting
        </button>
      </div>
    </main>
  );
}
