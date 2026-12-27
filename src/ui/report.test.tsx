import { render, screen, within } from "@testing-library/react";
import type { Attempt } from "@/core/types";
import { ATTEMPTS_KEY, readAttempts } from "./attempts";
import { Report } from "./Report";
import { click, finishDrill } from "./testUtils";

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
  expect(cells(/^Copies left/)).toEqual(["0 of 10 (0%)", "None yet", "0 of 1", "0 of 11 (0%)"]);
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

test("tied weak spots are both named", () => {
  open(drills(10, { correct: [true, false, true, false] }));
  expect(screen.getByRole("heading", { name: "Your weak spots: copies left and roll or not" })).toBeInTheDocument();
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
