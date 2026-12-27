import { set19, templates } from "@/config";
import { fixture } from "./fixtures";
import { generateLobby } from "./generator";
import { fitsPractice, pickPractice } from "./practice";
import { createRng, type Rng } from "./rng";
import { solve } from "./solve";
import type { Lobby, Player, Question, Unit } from "./types";

// Lobbies are slow to build, so the statistics below draw from 5,000 that are built once each.
vi.mock("./generator", async (original) => {
  const real = await original<typeof import("./generator")>();
  const built = new Map<number, Lobby>();
  const generateLobby: typeof real.generateLobby = (seed, cfg, templates) => {
    if (!built.has(seed)) built.set(seed, real.generateLobby(seed, cfg, templates));
    return built.get(seed)!;
  };
  return { ...real, generateLobby };
});
function fewSeeds(seed: number): Rng {
  const rng = createRng(seed);
  return { ...rng, int: () => rng.int(0, 4999) };
}

const HOLDERS = 0, COPIES = 1, CARRY = 2, ROLL = 3;
const unit = (championId: string, star: 1 | 2 = 1, change: Partial<Unit> = {}): Unit => ({
  championId, star, items: [], ...change,
});
/** The fixture with its target holders replaced. Opponent 3 is the next fight, with its carry on the right. */
function lobbyWith(holders: Record<number, Partial<Player>>, change: Partial<Lobby> = {}): Lobby {
  const opponents = fixture.opponents.map((p, i) => {
    const board = p.board.filter((u) => u.championId !== "ahri");
    return { ...p, board: [...board, ...(holders[i]?.board ?? [])], bench: holders[i]?.bench ?? [] };
  });
  return { ...fixture, opponents, ...change };
}
const fits = (question: Question, lobby: Lobby) => fitsPractice(question, lobby, solve(lobby, set19));
const at = (row: number, col: number) => ({ hex: { row, col } });

test("holder practice needs someone with it on the bench only", () => {
  expect(fits(HOLDERS, lobbyWith({ 1: { bench: [unit("ahri")] } }))).toBe(true);
  expect(fits(HOLDERS, lobbyWith({ 1: { board: [unit("ahri", 1, at(2, 2))] } }))).toBe(false);
  expect(fits(HOLDERS, lobbyWith({ 1: { board: [unit("ahri", 1, at(2, 2))], bench: [unit("ahri")] } }))).toBe(false);
  expect(fits(HOLDERS, lobbyWith({}))).toBe(false);
});

test("copies practice needs two holders, one with a 2-star or a split", () => {
  const single = { bench: [unit("ahri")] };
  const twoStar = { board: [unit("ahri", 2, at(2, 2))] };
  const split = { board: [unit("ahri", 1, at(2, 2))], bench: [unit("ahri")] };
  expect(fits(COPIES, lobbyWith({ 0: single, 1: twoStar }))).toBe(true);
  expect(fits(COPIES, lobbyWith({ 0: single, 1: split }))).toBe(true);
  expect(fits(COPIES, lobbyWith({ 0: single, 1: single }))).toBe(false);
  expect(fits(COPIES, lobbyWith({ 1: twoStar }))).toBe(false);
});

test("carry practice needs a two-item unit across from the next carry", () => {
  const decoy = (items: number, col: number, who = 3) =>
    lobbyWith({ [who]: { board: [unit("garen", 1, { items: Array(items).fill("Bloodthirster"), ...at(0, col) })] } });
  expect(fits(CARRY, decoy(2, 1))).toBe(true);
  expect(fits(CARRY, decoy(1, 1))).toBe(false);
  expect(fits(CARRY, decoy(2, 5))).toBe(false); // same side as the carry
  expect(fits(CARRY, decoy(2, 3))).toBe(false); // the centre has no side
  expect(fits(CARRY, decoy(2, 1, 4))).toBe(false); // not the next fight
});

test("roll practice needs a chance within 15 points of the line", () => {
  const withChance = (hitChance: number) =>
    fitsPractice(ROLL, fixture, { ...solve(fixture, set19), hitChance });
  expect([0.34, 0.36, 0.64, 0.66].map(withChance)).toEqual([false, true, true, false]);
});

describe("picked lobbies", () => {
  const pickMany = (question: Question, n: number) => {
    const rng = fewSeeds(7);
    return Array.from({ length: n }, () => {
      const { seed, target } = pickPractice([question], set19, templates, rng);
      const lobby = generateLobby(seed, set19, templates);
      return { target, lobby, key: solve(lobby, set19) };
    });
  };

  test.each([HOLDERS, COPIES, CARRY, ROLL] as Question[])("question %i: half targeted, all fitting, roll and pass even", (question) => {
    const picks = pickMany(question, 600);
    const targeted = picks.filter((p) => p.target !== null);
    expect(targeted.length / picks.length).toBeGreaterThan(0.42);
    expect(targeted.length / picks.length).toBeLessThan(0.58);
    expect(targeted.every((p) => p.target === question && fitsPractice(question, p.lobby, p.key))).toBe(true);
    const roll = targeted.filter((p) => p.key.play === "roll").length / targeted.length;
    expect(roll).toBeGreaterThan(0.4);
    expect(roll).toBeLessThan(0.6);
  });

  test.each([COPIES, ROLL] as Question[])("question %i: gold and copies held don't give away the call", (question) => {
    const picks = pickMany(question, 3000);
    const brief = ({ lobby }: (typeof picks)[number]) => `${lobby.gold}/${lobby.copiesNeeded}`;
    const lean = new Map<string, number>();
    for (const p of picks.slice(0, 1500)) {
      lean.set(brief(p), (lean.get(brief(p)) ?? 0) + (p.key.play === "roll" ? 1 : -1));
    }
    const scored = picks.slice(1500);
    const right = scored.filter((p) => (lean.get(brief(p)) ?? 0) >= 0 === (p.key.play === "roll"));
    expect(right.length / scored.length).toBeLessThan(0.55);
  });

  test.each([HOLDERS, COPIES, CARRY, ROLL] as Question[])("question %i: the brief doesn't show whether it's targeted", (question) => {
    const picks = pickMany(question, 3000);
    const brief = ({ lobby }: (typeof picks)[number]) => `${lobby.gold}/${lobby.copiesNeeded}`;
    const lean = new Map<string, number>();
    for (const p of picks.slice(0, 1500)) {
      lean.set(brief(p), (lean.get(brief(p)) ?? 0) + (p.target === null ? -1 : 1));
    }
    const scored = picks.slice(1500);
    const right = scored.filter((p) => (lean.get(brief(p)) ?? 0) >= 0 === (p.target !== null));
    expect(right.length / scored.length).toBeLessThan(0.55);
  });

  test("a tie practises every tied question", () => {
    const rng = fewSeeds(3);
    const targets = Array.from({ length: 60 }, () => pickPractice([CARRY, ROLL], set19, templates, rng).target);
    expect(new Set(targets)).toEqual(new Set([null, CARRY, ROLL]));
  });

  test("when nothing fits, the lobby is an ordinary one", () => {
    // No lobby fits a question that doesn't exist.
    const picks = Array.from({ length: 4 }, (_, i) =>
      pickPractice([9 as Question], set19, templates, fewSeeds(i)));
    expect(picks.every((p) => p.target === null)).toBe(true);
  });
});
