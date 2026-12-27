import { existsSync, readdirSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { set19 } from "@/config";
import { BoardView } from "./BoardView";
import { Footer } from "./Footer";
import { openApp, startScout } from "./testUtils";

test("every champion has a portrait, and no portrait is left over", () => {
  const files = readdirSync("public/champions").sort();
  expect(files).toEqual(set19.champions.map((c) => `${c.id}.webp`).sort());
});

test("each tile shows its own champion's portrait and keeps the name as text", () => {
  const { lobby } = openApp(1);
  startScout();
  const player = lobby.opponents[0];
  const tiles = [...document.querySelectorAll(".unit")];
  expect(tiles).toHaveLength(player.board.length + player.bench.length);
  for (const tile of tiles) {
    const name = tile.querySelector(".unit-name")!.textContent;
    const { id } = set19.champions.find((c) => c.name === name)!;
    const image = tile.querySelector("img")!;
    expect(image).toHaveAttribute("src", `/champions/${id}.webp`);
    expect(image).toHaveAttribute("alt", "");
    expect(existsSync(`public${image.getAttribute("src")}`)).toBe(true);
  }
});

test("a board still names its units if portraits fail to load", () => {
  const { lobby } = openApp(1);
  render(<BoardView player={lobby.me} />);
  for (const image of document.querySelectorAll("img")) image.remove();
  expect(document.querySelectorAll(".unit-name")[0].textContent).not.toBe("");
});

test("the start screen loads every portrait before the clock can start", () => {
  const asked: string[] = [];
  vi.stubGlobal("Image", class { set src(value: string) { asked.push(value); } });
  const { lobby } = openApp(1);
  const units = [lobby.me, ...lobby.opponents].flatMap((p) => [...p.board, ...p.bench]);
  for (const { championId } of units) expect(asked).toContain(`/champions/${championId}.webp`);
  expect(new Set(asked).size).toBe(asked.length);
  vi.unstubAllGlobals();
});

test("the footer says who owns the art", () => {
  render(<Footer />);
  expect(screen.getByText(/using assets owned by Riot Games/)).toBeInTheDocument();
});
