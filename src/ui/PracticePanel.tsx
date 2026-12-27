import { benchOnlyHolders, findDecoy } from "@/core/practice";
import { heldCopies } from "@/core/pool";
import type { WeakSpot } from "@/core/report";
import type { AnswerKey, Lobby, Question } from "@/core/types";
import { QUESTION_NAMES, championOf, copiesText, listText, percent } from "./names";

type Props = { lobby: Lobby; answerKey: AnswerKey; target: Question | null; weakSpot: WeakSpot };

/** Says what a practice lobby was testing. Shown only after the answers are in. */
export function PracticePanel({ lobby, answerKey, target, weakSpot }: Props) {
  const title = target === null ? "A normal lobby" : `Practice: ${QUESTION_NAMES[target].toLowerCase()}`;
  return (
    <section className="weak-spot" aria-labelledby="practice-title">
      <h2 id="practice-title">{title}</h2>
      <p>
        {target === null
          ? "Practice mixes these in so you can't guess what's coming. Your first try at it counts toward your report."
          : whatItTested(target, lobby, answerKey)}
      </p>
      {weakSpot.kind === "none" && <p>You have no weak spot right now, so practice is over.</p>}
      {weakSpot.kind === "waiting" && (
        <p>Practice needs 10 normal drills, and you have fewer now, so practice is over.</p>
      )}
    </section>
  );
}

function whatItTested(target: Question, lobby: Lobby, key: AnswerKey): string {
  const unit = championOf(lobby.targetId).name;
  const next = lobby.opponents[lobby.nextOpponent].name;
  switch (target) {
    case 0: {
      const names = benchOnlyHolders(lobby, key).map((i) => lobby.opponents[i].name);
      return `${listText(names)} had ${unit} only on the bench.`;
    }
    case 1: {
      const holders = key.contesters.map((i) => lobby.opponents[i]);
      const each = holders.map((p) => `${p.name} (${copiesText(heldCopies(p, lobby.targetId))})`);
      return `${holders.length === 2 ? "Two" : "Three"} players held ${unit}: ${listText(each)}.`;
    }
    case 2: {
      const decoy = championOf(findDecoy(lobby, key)!.championId).name;
      return `${next}'s carry was on the ${key.carrySide}, but ${decoy} had two items on the other side.`;
    }
    case 3:
      return `Your chance was ${percent(key.hitChance)}, close to the line.`;
  }
}
