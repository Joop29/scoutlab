import { useState, type FormEvent } from "react";
import { set19 } from "@/config";
import { ROLL_THRESHOLD } from "@/config/drill";
import { TARGET_COST } from "@/core/solve";
import type { Answers, Lobby, Play, Side } from "@/core/types";
import { Facts } from "./Facts";
import { championOf, percent } from "./names";
import { PhaseHeading } from "./PhaseHeading";

const POOL_SIZE = set19.poolSize[TARGET_COST];

function parseCopies(raw: string): number | null {
  return /^\d+$/.test(raw) && Number(raw) <= POOL_SIZE ? Number(raw) : null;
}

export function Quiz({ lobby, onSubmit }: { lobby: Lobby; onSubmit: (answers: Answers) => void }) {
  // Null means unanswered. An empty list means "Nobody".
  const [contesters, setContesters] = useState<number[] | null>(null);
  const [copies, setCopies] = useState("");
  const [carrySide, setCarrySide] = useState<Side | null>(null);
  const [play, setPlay] = useState<Play | null>(null);

  const target = championOf(lobby.targetId).name;
  const next = lobby.opponents[lobby.nextOpponent].name;
  const copiesLeft = parseCopies(copies);
  const answers: Answers | null =
    contesters !== null && copiesLeft !== null && carrySide !== null && play !== null
      ? { contesters, copiesLeft, carrySide, play }
      : null;

  const togglePlayer = (index: number) => {
    const current = contesters ?? [];
    const updated = current.includes(index) ? current.filter((i) => i !== index) : [...current, index];
    setContesters(updated.length > 0 ? updated : null);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (answers) onSubmit(answers);
  };

  return (
    <main className="page quiz">
      <PhaseHeading>What did you see?</PhaseHeading>
      <p className="lead">The boards are hidden and the clock is off. Take your time.</p>
      <Facts lobby={lobby} />
      <form onSubmit={submit}>
        <fieldset>
          <legend>Who holds {target}?</legend>
          <div className="choices">
            {lobby.opponents.map((player, i) => (
              <label key={player.name} className="choice">
                <input
                  type="checkbox"
                  checked={contesters?.includes(i) ?? false}
                  onChange={() => togglePlayer(i)}
                />
                {player.name}
              </label>
            ))}
            <label className="choice">
              <input
                type="checkbox"
                checked={contesters?.length === 0}
                onChange={(e) => setContesters(e.target.checked ? [] : null)}
              />
              Nobody
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>How many {target} are left in the pool?</legend>
          <label className="count">
            <input
              type="number"
              min={0}
              max={POOL_SIZE}
              step={1}
              value={copies}
              onChange={(e) => setCopies(e.target.value)}
              aria-label={`Copies of ${target} left`}
              aria-describedby="count-help"
              aria-invalid={copies !== "" && copiesLeft === null}
            />
            <span id="count-help">
              Whole number from 0 to {POOL_SIZE}. The pool starts with {POOL_SIZE}. Don&apos;t forget the
              ones you hold.
            </span>
          </label>
        </fieldset>

        <fieldset>
          <legend>Which side is {next}&apos;s carry on?</legend>
          <p className="hint">Left or right as you saw it while scouting.</p>
          <div className="choices">
            <Radio name="side" label="Left" checked={carrySide === "left"} onPick={() => setCarrySide("left")} />
            <Radio name="side" label="Right" checked={carrySide === "right"} onPick={() => setCarrySide("right")} />
          </div>
        </fieldset>

        <fieldset>
          <legend>Roll for {target}, or play another unit?</legend>
          <p className="hint">
            This drill&apos;s rule: roll if your chance of reaching 2-star is at least{" "}
            {percent(ROLL_THRESHOLD)}.
          </p>
          <div className="choices">
            <Radio name="play" label={`Roll for ${target}`} checked={play === "roll"} onPick={() => setPlay("roll")} />
            <Radio name="play" label="Play another unit" checked={play === "other"} onPick={() => setPlay("other")} />
          </div>
        </fieldset>

        <button className="button" disabled={answers === null}>
          Check answers
        </button>
        {answers === null && <p className="hint">Answer all four to continue.</p>}
      </form>
    </main>
  );
}

type RadioProps = { name: string; label: string; checked: boolean; onPick: () => void };

function Radio({ name, label, checked, onPick }: RadioProps) {
  return (
    <label className="choice">
      <input type="radio" name={name} checked={checked} onChange={onPick} />
      {label}
    </label>
  );
}
