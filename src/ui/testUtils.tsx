import { act, fireEvent, render, screen } from "@testing-library/react";
import { set19, templates } from "@/config";
import { generateLobby } from "@/core/generator";
import { solve } from "@/core/solve";
import type { Answers, AnswerKey, Lobby } from "@/core/types";
import { App } from "./App";

export function openApp(seed: number): { lobby: Lobby; key: AnswerKey } {
  window.history.replaceState(null, "", `/?seed=${seed}`);
  render(<App />);
  const lobby = generateLobby(seed, set19, templates);
  return { lobby, key: solve(lobby, set19) };
}

export const click = (name: string | RegExp, role = "button") =>
  fireEvent.click(screen.getByRole(role, { name }));

export const startScout = () => click(/30 seconds/);

export function openQuiz(seed: number) {
  const opened = openApp(seed);
  startScout();
  click("I'm done scouting");
  return opened;
}

export const setCopies = (value: string) =>
  fireEvent.change(screen.getByRole("spinbutton"), { target: { value } });

export function fillQuiz(answers: Answers) {
  if (answers.contesters.length === 0) click("Nobody", "checkbox");
  for (const i of answers.contesters) click(new RegExp(`^Player ${i + 1}$`), "checkbox");
  setCopies(String(answers.copiesLeft));
  click(answers.carrySide === "left" ? "Left" : "Right", "radio");
  click(answers.play === "roll" ? /^Roll/ : /^Play another/, "radio");
}

export function finishDrill(seed: number, change: (key: AnswerKey) => Partial<Answers> = () => ({})) {
  const opened = openQuiz(seed);
  fillQuiz({ ...opened.key, ...change(opened.key) });
  act(() => click("Check answers"));
  return opened;
}

/** First seed whose lobby fits, so tests don't depend on a magic number. */
export function findSeed(fits: (lobby: Lobby, key: AnswerKey) => boolean): number {
  for (let seed = 0; seed < 5000; seed++) {
    const lobby = generateLobby(seed, set19, templates);
    if (fits(lobby, solve(lobby, set19))) return seed;
  }
  throw new Error("No seed fits");
}
