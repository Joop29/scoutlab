import { act, cleanup, render, screen } from "@testing-library/react";
import { set19, templates } from "@/config";
import { generateLobby } from "@/core/generator";
import { fitsPractice } from "@/core/practice";
import { solve } from "@/core/solve";
import type { Attempt, Question } from "@/core/types";
import { App } from "./App";
import { ATTEMPTS_KEY, readAttempts } from "./attempts";
import { championOf } from "./names";
import { click, fillQuiz, findSeed, startScout } from "./testUtils";

const past = (seed: number, missed: Question | null): Attempt => ({
  seed,
  generatorVersion: 1,
  seconds: 30,
  answers: { contesters: [], copiesLeft: 5, carrySide: "left", play: "roll" },
  correct: [0, 1, 2, 3].map((q) => q !== missed),
  finishedAt: "2026-12-27T00:00:00.000Z",
});
const history = (n: number, missed: Question | null) =>
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(Array.from({ length: n }, (_, i) => past(i, missed))));

function open(address: string) {
  cleanup();
  window.history.replaceState(null, "", address);
  render(<App />);
}
const current = () => {
  const seed = Number(new URLSearchParams(window.location.search).get("seed"));
  const lobby = generateLobby(seed, set19, templates);
  return { seed, lobby, key: solve(lobby, set19) };
};
function finish() {
  startScout();
  click("I'm done scouting");
  fillQuiz(current().key);
  act(() => click("Check answers"));
}
const panel = () => screen.queryByRole("region", { name: /^Practice|^A normal lobby/ });
/** Plays practice lobbies until one is (or isn't) targeted. */
function playUntil(targeted: boolean) {
  for (let i = 0; i < 40; i++) {
    finish();
    if ((readAttempts().at(-1)!.practice !== undefined) === targeted) return;
    click("Next practice lobby");
  }
  throw new Error("Never happened in 40 lobbies");
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

test("a targeted lobby tests the weak spot, says so, and is saved as practice", () => {
  history(10, 1);
  open("/?practice=1");
  playUntil(true);
  const { lobby, key } = current();
  expect(fitsPractice(1, lobby, key)).toBe(true);
  expect(readAttempts().at(-1)!.practice).toBe(1);
  expect(panel()).toHaveTextContent("Practice: copies left");
  expect(panel()).toHaveTextContent(`${key.contesters.length === 2 ? "Two" : "Three"} players held`);
});

test("a normal lobby in practice says so and counts as normal", () => {
  history(10, 1);
  open("/?practice=1");
  playUntil(false);
  expect(panel()).toHaveTextContent("A normal lobby");
  expect(readAttempts().at(-1)).not.toHaveProperty("practice");
});

test("nothing gives practice away before the results", () => {
  history(10, 1);
  open("/?practice=1");
  expect(window.location.search).toMatch(/^\?seed=\d+$/);
  expect(document.body).not.toHaveTextContent(/practice/i);
  startScout();
  expect(document.body).not.toHaveTextContent(/practice/i);
  click("I'm done scouting");
  expect(document.body).not.toHaveTextContent(/practice/i);
});

test("reloading keeps the lobby, the practice and its target", () => {
  history(10, 1);
  open("/?practice=1");
  playUntil(true);
  const { seed } = current();
  open(window.location.search);
  expect(current().seed).toBe(seed);
  finish();
  expect(panel()).toHaveTextContent("Practice: copies left");
});

test("another lobby's link isn't practice", () => {
  history(10, 1);
  open("/?practice=1");
  open("/?seed=42");
  finish();
  expect(panel()).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Next lobby" })).toBeInTheDocument();
});

test("stopping goes back to normal lobbies", () => {
  history(10, 1);
  open("/?practice=1");
  finish();
  click("Stop practicing");
  finish();
  expect(panel()).not.toBeInTheDocument();
  expect(readAttempts().at(-1)).not.toHaveProperty("practice");
});

test("practice ends when the weak spot goes away", () => {
  // 19 clean drills after one old miss: one more clean normal drill pushes the miss out of the last 20.
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify([past(0, 1), ...Array.from({ length: 19 }, (_, i) => past(i + 1, null))]));
  open("/?practice=1");
  for (let i = 0; i < 40; i++) {
    finish();
    if (screen.queryByText(/practice is over/)) break;
    click("Next practice lobby");
  }
  expect(screen.getByText(/practice is over/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Next practice lobby" })).not.toBeInTheDocument();
  click("Next lobby");
  finish();
  expect(panel()).not.toBeInTheDocument();
});

test("opening practice without a weak spot gives a normal lobby", () => {
  history(3, 1);
  open("/?practice=1");
  finish();
  expect(panel()).not.toBeInTheDocument();
});

test("a damaged practice note is ignored", () => {
  sessionStorage.setItem("scoutlab.practice", '[null,{"seed":42,"target":9}]');
  open("/?seed=42");
  finish();
  expect(panel()).not.toBeInTheDocument();
});

describe("each target explains its lobby from the boards", () => {
  function results(target: Question) {
    history(10, target);
    const seed = findSeed((lobby, key) => fitsPractice(target, lobby, key));
    sessionStorage.setItem("scoutlab.practice", JSON.stringify([{ seed, target }]));
    open(`/?seed=${seed}`);
    const opened = current();
    finish();
    return { ...opened, unit: championOf(opened.lobby.targetId).name };
  }

  test("holders: names exactly the players with it only on the bench", () => {
    const { lobby, unit } = results(0);
    const has = (zone: { championId: string }[]) => zone.some((u) => u.championId === lobby.targetId);
    const text = panel()!.textContent!;
    expect(text).toContain(`had ${unit} only on the bench`);
    for (const p of lobby.opponents) expect(text.includes(p.name)).toBe(has(p.bench) && !has(p.board));
  });

  test("carry side: gives the carry's side and the other unit", () => {
    const { lobby, key } = results(2);
    const next = lobby.opponents[lobby.nextOpponent];
    expect(panel()).toHaveTextContent(`${next.name}'s carry was on the ${key.carrySide}, but`);
    const named = next.board.filter((u) => panel()!.textContent!.includes(`but ${championOf(u.championId).name} had`));
    expect(named).toHaveLength(1);
    expect(named[0].items).toHaveLength(2);
    expect(named[0].hex!.col < 3 ? "left" : "right").not.toBe(key.carrySide);
  });

  test("roll: gives the chance", () => {
    const { key } = results(3);
    expect(panel()).toHaveTextContent(`Your chance was ${Math.round(key.hitChance * 100)}%, close to the line.`);
  });
});

test("the button at the end of the results keeps practice going", () => {
  history(10, 1);
  open("/?practice=1");
  finish();
  click("Play another lobby");
  finish();
  expect(panel()).toBeInTheDocument();
});

test.each([0, 1, 2, 3] as Question[])("after an update changes the lobby, a stale target %i is dropped and practice goes on", (target) => {
  history(10, target);
  const seed = findSeed((lobby, key) => !fitsPractice(target, lobby, key));
  sessionStorage.setItem("scoutlab.practice", JSON.stringify([{ seed, target }]));
  open(`/?seed=${seed}`);
  finish();
  expect(panel()).toHaveTextContent("A normal lobby");
  expect(readAttempts().at(-1)).not.toHaveProperty("practice");
});

test("a targeted lobby is still practice after other lobbies in the same tab", () => {
  history(10, 1);
  open("/?practice=1");
  playUntil(true);
  const address = window.location.search;
  history(10, 1); // as if it had been left before finishing
  open("/");
  open("/?practice=1");
  open(address);
  finish();
  expect(readAttempts().at(-1)!.practice).toBe(1);
});

test("clearing drills mid-practice gives the real reason it ends", () => {
  history(10, 1);
  open("/?practice=1");
  localStorage.clear();
  finish();
  expect(screen.getByText("Practice needs 10 normal drills, and you have fewer now, so practice is over.")).toBeInTheDocument();
});

test("a normal practice lobby says only the first try counts", () => {
  history(10, 1);
  open("/?practice=1");
  playUntil(false);
  expect(panel()).toHaveTextContent("Your first try at it counts toward your report.");
});
