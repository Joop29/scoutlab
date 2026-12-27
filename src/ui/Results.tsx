import Link from "next/link";
import { useMemo, useState } from "react";
import { set19 } from "@/config";
import { COPIES_FOR_TWO_STAR, ROLL_THRESHOLD } from "@/config/drill";
import { grade, missCost } from "@/core/grading";
import { rollsFor } from "@/core/odds";
import { heldCopies } from "@/core/pool";
import { TARGET_COST, fourCostsLeft, playFor, solve } from "@/core/solve";
import type { AnswerKey, Answers, Lobby, MissCost } from "@/core/types";
import { BoardView } from "./BoardView";
import { PLAY_TEXT, championOf, copiesText, percent } from "./names";
import { PhaseHeading } from "./PhaseHeading";
import { type Current, currentWeakSpot } from "./practice";
import { PracticePanel } from "./PracticePanel";

type Props = {
  lobby: Lobby;
  answers: Answers;
  practice: Current["practice"];
  onNext: () => void;
  onNextPractice: () => void;
};

export function Results({ lobby, answers, practice, onNext, onNextPractice }: Props) {
  // This drill is already saved, so it can be the one that ends practice.
  const [practiceOver] = useState(() => practice !== null && currentWeakSpot().kind !== "found");
  const practicing = practice !== null && !practiceOver;
  const key = useMemo(() => solve(lobby, set19), [lobby]);
  const correct = grade(answers, key);
  const miss = missCost(answers.copiesLeft, lobby, set19);
  const target = championOf(lobby.targetId).name;
  const next = lobby.opponents[lobby.nextOpponent];

  const players = (indexes: number[]) =>
    indexes.length === 0
      ? "Nobody"
      : [...indexes].sort((a, b) => a - b).map((i) => lobby.opponents[i].name).join(", ");
  const rows = [
    { question: `Who holds ${target}?`, yours: players(answers.contesters), right: players(key.contesters) },
    { question: "Copies left", yours: String(answers.copiesLeft), right: String(key.copiesLeft) },
    { question: `${next.name}'s carry side`, yours: answers.carrySide, right: key.carrySide },
    { question: "Call by this drill's rule", yours: PLAY_TEXT[answers.play], right: PLAY_TEXT[key.play] },
  ];

  return (
    <main className="page results">
      <PhaseHeading>You got {correct.filter(Boolean).length} of 4</PhaseHeading>
      {miss && <MissPanel miss={miss} target={target} />}

      <table className="answers">
        <thead>
          <tr>
            <th scope="col">Question</th>
            <th scope="col">You said</th>
            <th scope="col">Answer</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.question} data-correct={correct[i]}>
              <th scope="row">{row.question}</th>
              <td>
                <span className="verdict">{correct[i] ? "Right" : "Wrong"}</span> {row.yours}
              </td>
              <td>{row.right}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="actions">
        {practicing ? (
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

      <MathPanel lobby={lobby} answerKey={key} target={target} />

      <h2>The boards again</h2>
      <p>
        Circled in red: every {target}, and {next.name}&apos;s carry.
      </p>
      <div className="all-boards">
        {[lobby.me, ...lobby.opponents].map((player) => (
          <BoardView
            key={player.name}
            player={player}
            evidence={{ targetId: lobby.targetId, showCarry: player === next }}
            note={player === next ? "Next fight" : undefined}
          />
        ))}
      </div>
      <button className="button" onClick={practicing ? onNextPractice : onNext}>
        Play another lobby
      </button>
    </main>
  );
}

function MissPanel({ miss, target }: { miss: MissCost; target: string }) {
  const guessedPlay = PLAY_TEXT[playFor(miss.guessedChance)];
  const realPlay = PLAY_TEXT[playFor(miss.realChance)];
  return (
    <section className="miss" aria-label="What the miscount cost">
      <h2>What the miscount cost</h2>
      <p className="miss-odds">
        <span>
          <b>{percent(miss.guessedChance)}</b> You counted {miss.guessedCopies} left
        </span>
        <span>
          <b>{percent(miss.realChance)}</b> The real chance to 2-star {target}
        </span>
      </p>
      <p>
        {miss.flipsDecision
          ? `Your count says ${guessedPlay}. The real count says ${realPlay}.`
          : `The call is the same either way: ${realPlay}.`}
      </p>
    </section>
  );
}

function MathPanel({ lobby, answerKey, target }: { lobby: Lobby; answerKey: AnswerKey; target: string }) {
  const rolls = rollsFor(lobby.gold, lobby.copiesNeeded, TARGET_COST);
  const saved = lobby.copiesNeeded * TARGET_COST;
  const odds = percent(set19.shopOdds[lobby.level][TARGET_COST]);
  return (
    <section className="math" aria-labelledby="math-title">
      <h2 id="math-title">The math</h2>
      <div className="math-columns">
        <div>
          <h3>Copies left</h3>
          <ul className="sum">
            <li>{set19.poolSize[TARGET_COST]} in the pool</li>
            <li>&minus; {COPIES_FOR_TWO_STAR - lobby.copiesNeeded} held by you</li>
            {answerKey.contesters.map((i) => (
              <li key={i}>
                &minus; {heldCopies(lobby.opponents[i], lobby.targetId)} held by {lobby.opponents[i].name}
              </li>
            ))}
            <li className="sum-total">= {answerKey.copiesLeft} left</li>
          </ul>
        </div>
        <div>
          <h3>Chance to hit</h3>
          <p>
            Keep {saved} gold to buy {copiesText(lobby.copiesNeeded)}. The other {lobby.gold - saved} gold
            is {rolls} rolls, or {rolls * 5} shop slots.
          </p>
          <p>
            Each slot has a {odds} chance to be a 4-cost, and {answerKey.copiesLeft} of the{" "}
            {fourCostsLeft(lobby, set19)} four-costs left are {target}.
          </p>
          <p>
            So the chance to find {copiesText(lobby.copiesNeeded)} is{" "}
            <strong>{percent(answerKey.hitChance)}</strong>. By this drill&apos;s rule, {percent(ROLL_THRESHOLD)} or more
            means roll, so the answer is {PLAY_TEXT[answerKey.play]}. In a real game, your health and board
            can change that.
          </p>
        </div>
      </div>
      <h3>What this leaves out</h3>
      <ul className="notes">
        <li>These boards are simulated, not from real matches.</li>
        <li>Copies sitting in other players&apos; shops are ignored.</li>
        <li>No unlockable 4-costs are in the pool. Unlocks would make your real odds lower.</li>
      </ul>
    </section>
  );
}
