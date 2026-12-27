import { screen, within } from "@testing-library/react";
import { set19 } from "@/config";
import { missCost } from "@/core/grading";
import { rollsFor } from "@/core/odds";
import { heldCopies } from "@/core/pool";
import { click, findSeed, finishDrill } from "./testUtils";

const percent = (x: number) => `${Math.round(x * 100)}%`;
const costPanel = () => screen.queryByRole("region", { name: "What the miscount cost" });

test("a perfect drill scores 4 of 4 and shows no cost", () => {
  finishDrill(1);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("4 of 4");
  expect(costPanel()).not.toBeInTheDocument();
});

test("nobody holding your unit is a correct answer", () => {
  finishDrill(findSeed((_, key) => key.contesters.length === 0));
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("4 of 4");
});

test("every copy of the target and the next carry are marked with words", () => {
  const { lobby } = finishDrill(findSeed((_, key) => key.contesters.length >= 2));
  const units = [lobby.me, ...lobby.opponents].flatMap((p) => [...p.board, ...p.bench]);
  const nextCarry = lobby.opponents[lobby.nextOpponent].board.find((u) => u.items.length === 3);
  const expected = units.filter((u) => u.championId === lobby.targetId || u === nextCarry).length;
  const marked = document.querySelectorAll('[data-evidence="true"]');
  expect(marked).toHaveLength(expected);
  marked.forEach((el) => expect(el.textContent).toMatch(/cop(y|ies)|Carry/));
});

test("the math is written out", () => {
  const seed = findSeed((_, key) => key.contesters.length >= 2);
  const { lobby, key } = finishDrill(seed);
  const math = screen.getByRole("region", { name: "The math" });
  expect(math).toHaveTextContent(`${set19.poolSize[4]} in the pool`);
  expect(math).toHaveTextContent(`${3 - lobby.copiesNeeded} held by you`);
  for (const i of key.contesters) {
    const held = heldCopies(lobby.opponents[i], lobby.targetId);
    expect(math).toHaveTextContent(`${held} held by ${lobby.opponents[i].name}`);
  }
  expect(math).toHaveTextContent(`${key.copiesLeft} left`);
  expect(math).toHaveTextContent(`${rollsFor(lobby.gold, lobby.copiesNeeded, 4)} rolls`);
  expect(math).toHaveTextContent(percent(key.hitChance));
  expect(math).toHaveTextContent("this drill's rule");
});

test("a miscount that flips the decision shows both odds and says so", () => {
  const seed = findSeed((lobby, key) => key.copiesLeft < 9 && !!missCost(9, lobby, set19)?.flipsDecision);
  const { lobby } = finishDrill(seed, () => ({ copiesLeft: 9 }));
  const miss = missCost(9, lobby, set19)!;
  expect(costPanel()).toHaveTextContent("You counted 9 left");
  expect(costPanel()).toHaveTextContent(percent(miss.guessedChance));
  expect(costPanel()).toHaveTextContent(percent(miss.realChance));
  expect(costPanel()).toHaveTextContent("Your count says roll. The real count says play another unit.");
});

test("a miscount that changes nothing says the call is the same", () => {
  const seed = findSeed((lobby, key) => key.copiesLeft > 0 && missCost(key.copiesLeft - 1, lobby, set19)?.flipsDecision === false);
  finishDrill(seed, (key) => ({ copiesLeft: key.copiesLeft - 1 }));
  expect(costPanel()).toHaveTextContent("The call is the same either way");
});

test("the simplifications are listed", () => {
  finishDrill(1);
  const notes = screen.getByRole("region", { name: "The math" });
  expect(notes).toHaveTextContent(/simulated/);
  expect(notes).toHaveTextContent(/other players' shops/);
  expect(notes).toHaveTextContent(/unlock/);
});

test("results still show when browser storage is blocked", () => {
  const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  finishDrill(1);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("4 of 4");
  spy.mockRestore();
});

test("next lobby goes back to a brief with a new seed", () => {
  finishDrill(1);
  click("Next lobby");
  expect(window.location.search).not.toBe("?seed=1");
  expect(within(document.body).getByRole("button", { name: /30 seconds/ })).toBeInTheDocument();
});

/** Names of the boards shown before "The other boards" is opened, and the ones inside it. */
function boardGroups() {
  const all = [...document.querySelectorAll(".board-title")];
  const names = (boards: Element[]) => boards.map((b) => b.firstChild!.textContent);
  return {
    shown: names(all.filter((b) => !b.closest("details"))),
    folded: names(all.filter((b) => b.closest("details"))),
  };
}

test("boards with nothing to find are folded away", () => {
  const { lobby, key } = finishDrill(findSeed((_, k) => k.contesters.length === 1));
  const useful = lobby.opponents.filter((_, i) => key.contesters.includes(i) || i === lobby.nextOpponent);
  const { shown, folded } = boardGroups();
  expect(shown).toEqual(["Your board", ...useful.map((p) => `${p.name}'s board`)]);
  expect(folded).toHaveLength(7 - useful.length);
  expect(document.querySelector("details")).not.toHaveAttribute("open");
  expect(screen.getByText(`${folded.length} boards with nothing to find`)).toBeInTheDocument();
});

test("a player you wrongly named is shown, so you can see why not", () => {
  let wrong = -1;
  const { lobby } = finishDrill(findSeed((_, k) => k.contesters.length === 1), (key) => {
    wrong = [0, 1, 2, 3, 4, 5, 6].find((i) => !key.contesters.includes(i) && i !== 0)!;
    return { contesters: [...key.contesters, wrong] };
  });
  expect(boardGroups().shown).toContain(`${lobby.opponents[wrong].name}'s board`);
});
