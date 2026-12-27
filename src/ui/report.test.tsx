import { act, render, screen, within } from "@testing-library/react";
import type { Attempt } from "@/core/types";
import { ATTEMPTS_KEY, readAttempts } from "./attempts";
import { Report } from "./Report";
import { click, finishDrill, fillQuiz, openApp } from "./testUtils";

const drill = (seed: number, change: Partial<Attempt> = {}): Attempt => ({
  seed,
  generatorVersion: 3,
  seconds: 30,
  answers: { contesters: [1], copiesLeft: 7, carrySide: "left", play: "roll" },
  correct: [true, false, true, true],
  key: { contesters: [1], copiesLeft: 5, carrySide: "left", hitChance: 0.7, play: "roll" },
  finishedAt: "2026-12-27T00:00:00.000Z",
  ...change,
});
const open = (attempts: unknown[]) => {
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts));
  render(<Report />);
};
const drills = (n: number, change?: Partial<Attempt>) => Array.from({ length: n }, (_, i) => drill(i, change));
const cells = (name: RegExp) =>
  within(screen.getByRole("row", { name })).getAllByRole("cell").map((c) => c.textContent);

beforeEach(() => localStorage.clear());

test("with no drills, it points you to one", () => {
  render(<Report />);
  expect(screen.getByText(/No drills yet/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Play a drill" })).toHaveAttribute("href", "/");
  expect(screen.queryByRole("table")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Clear/ })).not.toBeInTheDocument();
});

test("small boxes show counts only, and 10 drills adds a percentage", () => {
  open([...drills(10), drill(50, { seconds: 8 })]);
  expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual([
    "Question", "30 s", "15 s", "8 s", "All",
  ]);
  expect(cells(/^Copies left/)).toEqual(["0 of 10 (0%)", "–", "0 of 1", "0 of 11 (0%)"]);
  expect(screen.getAllByRole("img", { name: "None yet" })).toHaveLength(4);
  expect(cells(/^Carry side/)[0]).toBe("10 of 10 (100%)");
});

test("before 10 drills it says how many more it needs", () => {
  open(drills(9));
  expect(screen.getByText(/Finish 1 more drill to see your weak spot/)).toBeInTheDocument();
});

test("the weak spot and count habit are written out", () => {
  open(drills(12));
  expect(screen.getByRole("heading", { name: "Your weak spot: copies left" })).toBeInTheDocument();
  expect(screen.getByText(/You got 0 of 12 right/)).toBeInTheDocument();
  expect(
    screen.getByText("When you miscount, you usually think there are too many left (12 of 12 misses), by about 2 copies."),
  ).toBeInTheDocument();
});

/** Drills that miss the copy count by these amounts, from a real count of 5. */
const miscounts = (offs: number[]) =>
  offs.map((off, i) => drill(i, { answers: { contesters: [1], copiesLeft: 5 + off, carrySide: "left", play: "roll" } }));

test.each([
  [[2, 2, 1, 2, -1], "When you miscount, you usually think there are too many left (4 of 5 misses), by about 2 copies."],
  [[-1, -1, -1, -1, 3], "When you miscount, you usually think there are too few left (4 of 5 misses), by about 1 copy."],
  [[1, 1, 1, -5, -5, -5], "When you miscount, you go too high as often as too low."],
])("miscounts of %j read as advice", (offs, advice) => {
  open(miscounts(offs));
  expect(screen.getByText(advice)).toBeInTheDocument();
});

test("the holder habit gives both numbers, even with no count habit", () => {
  const named = (seed: number, contesters: number[]) =>
    drill(seed, {
      correct: [false, true, true, true],
      answers: { contesters, copiesLeft: 5, carrySide: "left", play: "roll" },
    });
  open([named(1, []), named(2, []), named(3, []), named(4, [2]), named(5, [1, 2])]);
  expect(
    screen.getByText("Of 5 wrong answers about who holds your unit, 4 missed a player who has it and 2 named a player who doesn't."),
  ).toBeInTheDocument();
  expect(screen.queryByText(/When you miscount/)).not.toBeInTheDocument();
});

test("percentages never round up to perfect or down to nothing", () => {
  open([...drills(1, { correct: [false, true, false, true] }), ...Array.from({ length: 199 }, (_, i) => drill(i + 1, { correct: [true, false, true, true] }))]);
  expect(cells(/^Who holds/)[3]).toBe("199 of 200 (99%)");
  expect(cells(/^Copies left/)[3]).toBe("1 of 200 (1%)");
});

test("percentages are whole numbers near half", () => {
  open(Array.from({ length: 201 }, (_, i) => drill(i, { correct: [i < 100, true, true, true] })));
  expect(cells(/^Who holds/)[3]).toBe("100 of 201 (50%)");
});

test("tied weak spots are both named", () => {
  open(drills(10, { correct: [true, false, true, false] }));
  expect(screen.getByRole("heading", { name: "Your weak spots: copies left and roll or not" })).toBeInTheDocument();
  expect(screen.getByText("You got 0 of 10 right on each.")).toBeInTheDocument();
});

test("a perfect record says so", () => {
  open(drills(10, { correct: [true, true, true, true] }));
  expect(screen.getByRole("heading", { name: "No weak spot yet" })).toBeInTheDocument();
});

test("clearing asks first, and keeping changes nothing", () => {
  open(drills(3));
  click("Clear my drills");
  expect(screen.getByText(/can't be undone/)).toBeInTheDocument();
  expect(readAttempts()).toHaveLength(3);
  click("Keep them");
  expect(readAttempts()).toHaveLength(3);
  click("Clear my drills");
  click("Clear 3 drills");
  expect(readAttempts()).toEqual([]);
  expect(screen.getByText(/No drills yet/)).toBeInTheDocument();
});

test("keeping your drills puts focus back on the button", () => {
  open(drills(3));
  click("Clear my drills");
  expect(screen.getByRole("button", { name: "Keep them" })).toHaveFocus();
  expect(screen.getByRole("button", { name: "Keep them" })).toHaveAccessibleDescription(/can't be undone/);
  click("Keep them");
  expect(screen.getByRole("button", { name: "Clear my drills" })).toHaveFocus();
});

test("the clear button counts drills finished in another tab since you opened the page", () => {
  open(drills(3));
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(drills(7)));
  click("Clear my drills");
  expect(screen.getByRole("button", { name: "Clear 7 drills" })).toBeInTheDocument();
});

test("the drill saves the timer you picked", () => {
  const { key } = openApp(1);
  click(/8 seconds/);
  click("I'm done scouting");
  fillQuiz(key);
  click("Check answers");
  expect(readAttempts()[0].seconds).toBe(8);
});

test("the clear button counts replays too, because it deletes them", () => {
  open([drill(1), drill(1), drill(2)]);
  expect(screen.getByText(/2 drills counted/)).toBeInTheDocument();
  click("Clear my drills");
  expect(screen.getByRole("button", { name: "Clear 3 drills" })).toBeInTheDocument();
});

test("damaged saved data doesn't break the page", () => {
  open([null, { seed: 1 }, drill(5)]);
  expect(screen.getByRole("table")).toBeInTheDocument();
});

test("a finished drill saves its answer key and links to the report", () => {
  const { key } = finishDrill(1);
  expect(readAttempts()[0].key).toEqual(key);
  expect(screen.getByRole("link", { name: "See your report" })).toHaveAttribute("href", "/report");
});

test("the weak spot offers practice", () => {
  open(drills(10));
  expect(screen.getByRole("link", { name: "Practice this" })).toHaveAttribute("href", "/?practice=1");
});

test("no practice is offered before there is a weak spot", () => {
  open(drills(9));
  expect(screen.queryByRole("link", { name: /Practice/ })).not.toBeInTheDocument();
});

test("past 20 drills, the weak spot says it covers the last 20", () => {
  open(drills(25));
  expect(screen.getByText("You got 0 of your last 20 right.")).toBeInTheDocument();
});

test("practice scores get their own line", () => {
  open([...drills(10), drill(40, { practice: 1 }), drill(41, { practice: 1, correct: [true, true, true, true] })]);
  expect(screen.getByText("Copies left: 1 of 2")).toBeInTheDocument();
  expect(cells(/^Copies left/)[3]).toBe("0 of 10 (0%)");
});

test("coming Back to the report shows drills finished since", () => {
  open(drills(3));
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(drills(5)));
  act(() => void window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true })));
  expect(screen.getByText(/5 drills counted/)).toBeInTheDocument();
});
