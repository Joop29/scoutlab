import { act, cleanup, render, screen } from "@testing-library/react";
import { set19, templates } from "@/config";
import { generateLobby } from "@/core/generator";
import { solve } from "@/core/solve";
import type { AnswerKey, Answers } from "@/core/types";
import { ATTEMPTS_KEY, readAttempts } from "./attempts";
import { Daily } from "./Daily";
import { click, fillQuiz, finishDrill } from "./testUtils";
import { championOf } from "./names";

const lobbyFor = (seed: number) => {
  const lobby = generateLobby(seed, set19, templates);
  return { lobby, key: solve(lobby, set19), unit: championOf(lobby.targetId).name };
};
const DEC_28 = lobbyFor(20261228);
const DEC_29 = lobbyFor(20261229);
const at = (day: number, hour: number, minute = 0) => vi.setSystemTime(new Date(2026, 11, day, hour, minute));
const open = () => {
  cleanup();
  render(<Daily />);
};
const heading = () => screen.getByRole("heading", { level: 1 });
const toQuiz = () => {
  click("Start");
  click("I'm done scouting");
};
const answer = (key: AnswerKey, change: Partial<Answers> = {}) => {
  fillQuiz({ ...key, ...change });
  act(() => click("Check answers"));
};
const wrongCopies = { copiesLeft: DEC_28.key.copiesLeft === 9 ? 8 : 9 };
const finishToday = () => {
  open();
  toQuiz();
  answer(DEC_28.key, wrongCopies);
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
  at(28, 17, 48);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("the brief names the day and the rules, with one way to start", () => {
  open();
  expect(heading()).toHaveTextContent("Daily Lobby, 28 December");
  expect(screen.getByText(/Everyone gets this lobby today\. You have 15 seconds and one try\./)).toBeInTheDocument();
  expect(screen.getByText(`${DEC_28.lobby.gold} gold`)).toBeInTheDocument();
  expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(["Start"]);
});

test("a finished daily is saved as a 15-second normal drill with its day", () => {
  finishToday();
  expect(heading()).toHaveTextContent("You got 3 of 4");
  expect(readAttempts()).toHaveLength(1);
  expect(readAttempts()[0]).toMatchObject({
    seed: 20261228, seconds: 15, daily: "2026-12-28", correct: [true, false, true, true],
  });
  expect(readAttempts()[0]).not.toHaveProperty("practice");
  expect(screen.getByText(/Next lobby in 6 h 12 min/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /lobby/ })).not.toBeInTheDocument();
});

test("coming back the same day shows the result, not another try", () => {
  finishToday();
  at(28, 23);
  open();
  expect(heading()).toHaveTextContent("You got 3 of 4");
  expect(screen.queryByRole("button", { name: "Start" })).not.toBeInTheDocument();
  expect(screen.getByRole("region", { name: "What the miscount cost" })).toBeInTheDocument();
});

test("the next day has a new lobby", () => {
  finishToday();
  at(29, 0);
  open();
  expect(heading()).toHaveTextContent("Daily Lobby, 29 December");
  expect(screen.getByText(`${DEC_29.lobby.gold} gold`)).toBeInTheDocument();
});

test("results left open past midnight offer the new lobby", () => {
  finishToday();
  at(29, 0, 1);
  act(() => void vi.advanceTimersByTime(60_000));
  click("Play today's lobby");
  expect(heading()).toHaveTextContent("Daily Lobby, 29 December");
});

test("a brief left open past midnight moves to the new day instead of starting", () => {
  open();
  at(29, 0, 1);
  click("Start");
  expect(heading()).toHaveTextContent("Daily Lobby, 29 December");
  click("Start");
  expect(heading()).toHaveTextContent(`Find every ${DEC_29.unit}`);
});

test("a drill still going at midnight finishes the day it started", () => {
  open();
  toQuiz();
  at(29, 0, 1);
  answer(DEC_28.key);
  expect(heading()).toHaveTextContent("You got 4 of 4");
  expect(readAttempts()[0].daily).toBe("2026-12-28");
});

test("a result from another tab stands", () => {
  finishToday();
  const first = localStorage.getItem(ATTEMPTS_KEY)!;

  localStorage.clear();
  open();
  localStorage.setItem(ATTEMPTS_KEY, first);
  click("Start");
  expect(heading()).toHaveTextContent("You got 3 of 4");

  localStorage.clear();
  open();
  toQuiz();
  localStorage.setItem(ATTEMPTS_KEY, first);
  answer(DEC_28.key);
  expect(heading()).toHaveTextContent("You got 3 of 4");
  expect(readAttempts()).toHaveLength(1);
});

test("playing the same lobby from a link doesn't use up the daily", () => {
  finishDrill(20261228);
  open();
  expect(screen.getByRole("button", { name: "Start" })).toBeInTheDocument();
});

test("results still show when storage is blocked", () => {
  const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  finishToday();
  expect(heading()).toHaveTextContent("You got 3 of 4");
  expect(screen.getByText(/couldn't save your result/)).toBeInTheDocument();
  expect(screen.queryByText(/That was your try/)).not.toBeInTheDocument();
  spy.mockRestore();
});

test("after an update that changes lobbies, only the score is shown", () => {
  finishToday();
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify([{ ...readAttempts()[0], generatorVersion: 1 }]));
  open();
  expect(heading()).toHaveTextContent("You got 3 of 4");
  expect(screen.getByText(/update changed how lobbies are made/)).toBeInTheDocument();
  expect(screen.queryByText("The boards again")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Copy result" })).toBeInTheDocument();
});

describe("Copy result", () => {
  const TEXT = "ScoutLab Daily, 28 December: 3 of 4\nHolders ✅ Copies ❌ Carry ✅ Roll ✅";

  test("copies the score without the answers", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    finishToday();
    await act(async () => click("Copy result"));
    expect(writeText).toHaveBeenCalledWith(TEXT);
    expect(screen.getByRole("status")).toHaveTextContent("Copied");
    expect(TEXT).not.toContain(DEC_28.unit);
  });

  test.each([
    ["refused", { writeText: () => Promise.reject(new Error("no")) }],
    ["missing", undefined],
  ])("shows the text when copying is %s", async (_, clipboard) => {
    vi.stubGlobal("navigator", { ...navigator, clipboard });
    finishToday();
    await act(async () => click("Copy result"));
    expect(screen.getByRole("textbox", { name: /Copy this/ })).toHaveValue(TEXT);
  });
});
