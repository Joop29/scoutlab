import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { set19 } from "@/config";
import { App } from "./App";
import { Footer } from "./Footer";
import { click, openApp, startScout } from "./testUtils";

const nameOf = (id: string) => set19.champions.find((c) => c.id === id)!.name;

afterEach(() => vi.useRealTimers());

test("the brief shows everything you need", () => {
  const { lobby } = openApp(1);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(nameOf(lobby.targetId));
  const facts = screen.getByRole("list", { name: "Your situation" });
  expect(facts).toHaveTextContent("Level 8");
  expect(facts).toHaveTextContent(`${lobby.gold} gold`);
  expect(facts).toHaveTextContent(`You hold ${3 - lobby.copiesNeeded}`);
  expect(facts).toHaveTextContent(`You need ${lobby.copiesNeeded} more`);
  expect(facts).toHaveTextContent(`Next fight: ${lobby.opponents[lobby.nextOpponent].name}`);
});

test("the next opponent's tab is marked", () => {
  const { lobby } = openApp(1);
  startScout();
  const marked = screen.getAllByRole("button", { name: /next fight/i });
  expect(marked).toHaveLength(1);
  expect(marked[0]).toHaveTextContent(`Player ${lobby.nextOpponent + 1}`);
});

test("keys 1 to 7 switch boards", () => {
  const { lobby } = openApp(1);
  startScout();
  fireEvent.keyDown(window, { key: "3" });
  const board = screen.getByRole("region", { name: "Player 3's board" });
  for (const unit of lobby.opponents[2].board) {
    expect(within(board).getAllByText(nameOf(unit.championId)).length).toBeGreaterThan(0);
  }
  fireEvent.keyDown(window, { key: "9" });
  expect(screen.getByRole("region", { name: "Player 3's board" })).toBeInTheDocument();
});

test("the scout ends by clock time even if the browser slows the timer", () => {
  vi.useFakeTimers();
  openApp(1);
  startScout();
  act(() => {
    vi.setSystemTime(Date.now() + 31_000);
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("What did you see?");
});

test("the scout doesn't end early", () => {
  vi.useFakeTimers();
  openApp(1);
  startScout();
  act(() => void vi.advanceTimersByTime(29_000));
  expect(screen.getByRole("region", { name: /board/ })).toBeInTheDocument();
  act(() => void vi.advanceTimersByTime(1_500));
  expect(screen.queryByRole("region", { name: /board/ })).not.toBeInTheDocument();
});

test("no board is visible during the quiz", () => {
  openApp(1);
  startScout();
  click("I'm done scouting");
  expect(screen.queryByRole("region", { name: /board/ })).not.toBeInTheDocument();
});

test("a bad seed in the address starts a random lobby", () => {
  window.history.replaceState(null, "", "/?seed=banana");
  render(<App />);
  expect(window.location.search).toMatch(/^\?seed=\d+$/);
  expect(screen.getByRole("list", { name: "Your situation" })).toBeInTheDocument();
});

test("Riot's notice is shown", () => {
  render(<Footer />);
  expect(screen.getByText(/isn't endorsed by Riot Games/)).toBeInTheDocument();
});
