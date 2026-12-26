import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { ATTEMPTS_KEY } from "./attempts";
import { championOf } from "./names";
import { click, findSeed, finishDrill, openApp, startScout } from "./testUtils";

/** Reads the scout screen the way a player does: names, stars, item pips and position. */
function readShownBoard() {
  const board = screen.getByRole("region", { name: /board$/ });
  return [...board.querySelectorAll<HTMLElement>(".unit")].map((tile) => ({
    name: tile.querySelector(".unit-name")!.textContent!,
    copies: 3 ** (tile.querySelector(".unit-stars")!.textContent!.length - 1),
    items: tile.querySelectorAll(".unit-items i").length,
    // Half-columns from the left, out of 15.
    x: parseInt(tile.closest<HTMLElement>(".hex")?.style.gridColumn ?? "0"),
  }));
}

test("answers read off the scout screen are the graded answers", () => {
  const seeds = [
    findSeed((l, k) => k.carrySide === "left" && k.contesters.length >= 2),
    findSeed((l, k) => k.carrySide === "right" && k.contesters.length >= 2),
    findSeed((l, k) => k.contesters.some((i) => l.opponents[i].board.some((u) => u.championId === l.targetId && u.star === 2))),
    findSeed((l, k) => k.contesters.some((i) => l.opponents[i].board.every((u) => u.championId !== l.targetId))),
  ];
  for (const seed of seeds) {
    const { lobby, key } = openApp(seed);
    startScout();
    const target = championOf(lobby.targetId).name;
    const holders: number[] = [];
    let held = 3 - lobby.copiesNeeded;
    let side = "";
    for (let i = 0; i < 7; i++) {
      fireEvent.keyDown(window, { key: String(i + 1) });
      const units = readShownBoard();
      const copies = units.filter((u) => u.name === target).reduce((sum, u) => sum + u.copies, 0);
      if (copies > 0) holders.push(i);
      held += copies;
      if (i === lobby.nextOpponent) {
        const carries = units.filter((u) => u.items === 3);
        expect(carries).toHaveLength(1);
        side = carries[0].x < 7 ? "left" : "right";
      }
    }
    expect({ holders, left: 10 - held, side }).toEqual({
      holders: key.contesters,
      left: key.copiesLeft,
      side: key.carrySide,
    });
    cleanup();
  }
});

test("each result row shows its own verdict, your answer and the right one", () => {
  const seed = findSeed((_, k) => k.carrySide === "left" && k.copiesLeft === 4 && k.play === "other");
  finishDrill(seed, () => ({ carrySide: "right", copiesLeft: 4 }));
  const row = (name: RegExp) => within(screen.getByRole("row", { name })).getAllByRole("cell").map((c) => c.textContent);
  expect(row(/^Copies left/)).toEqual(["Right 4", "4"]);
  expect(row(/carry side/)).toEqual(["Wrong right", "left"]);
  expect(row(/this drill's rule/)).toEqual(["Right play another unit", "play another unit"]);
});

test("a finished drill is saved with its grades", () => {
  localStorage.clear();
  finishDrill(1, (key) => ({ carrySide: key.carrySide === "left" ? "right" : "left" }));
  const [saved] = JSON.parse(localStorage.getItem(ATTEMPTS_KEY)!);
  expect(saved).toMatchObject({ seed: 1, seconds: 30, correct: [true, true, false, true] });
});

test("browser shortcuts don't switch boards", () => {
  openApp(1);
  startScout();
  fireEvent.keyDown(window, { key: "3", ctrlKey: true });
  expect(screen.getByRole("region", { name: "Player 1's board" })).toBeInTheDocument();
  click("Player 3");
  expect(screen.getByRole("region", { name: "Player 3's board" })).toBeInTheDocument();
});
