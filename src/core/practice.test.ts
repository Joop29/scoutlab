import { set19, templates } from "@/config";
import { fixture } from "./fixtures";
import { generateLobby } from "./generator";
import { fitsPractice, pickPractice } from "./practice";
import { createRng } from "./rng";
import { solve } from "./solve";
import type { AnswerKey, Lobby, Player, Question, Unit } from "./types";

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
  type Pick = { target: Question | null; lobby: Lobby; key: AnswerKey };
  const ALL = [HOLDERS, COPIES, CARRY, ROLL] as Question[];
  const PICKS = 800;
  const picked = new Map<Question, Pick[]>();

  beforeAll(() => {
    for (const question of ALL) {
      const rng = createRng(7);
      const picks = Array.from({ length: PICKS }, () => {
        const { seed, target } = pickPractice([question], set19, templates, rng);
        const lobby = generateLobby(seed, set19, templates);
        return { target, lobby, key: solve(lobby, set19) };
      });
      picked.set(question, picks);
    }
  }, 240_000);

  /** Learns the usual answer for each brief on half the picks and scores it on the other half, both ways round. */
  function guessedRight(picks: Pick[], brief: (l: Lobby) => string, answer: (p: Pick) => boolean): number {
    const halves = [picks.slice(0, PICKS / 2), picks.slice(PICKS / 2)];
    const right = halves.flatMap((half, i) => {
      const lean = new Map<string, number>();
      for (const p of halves[1 - i]) {
        lean.set(brief(p.lobby), (lean.get(brief(p.lobby)) ?? 0) + (answer(p) ? 1 : -1));
      }
      return half.filter((p) => (lean.get(brief(p.lobby)) ?? 0) >= 0 === answer(p));
    });
    return right.length / picks.length;
  }
  const briefs = {
    gold: (l: Lobby) => `${Math.floor(l.gold / 4)}/${l.copiesNeeded}`,
    unit: (l: Lobby) => `${l.targetId}/${l.copiesNeeded}`,
  };

  test.each(ALL)("question %i: half targeted, all fitting, roll and pass even", (question) => {
    const targeted = picked.get(question)!.filter((p) => p.target !== null);
    expect(targeted.length / PICKS).toBeGreaterThan(0.45);
    expect(targeted.length / PICKS).toBeLessThan(0.55);
    expect(targeted.every((p) => p.target === question && fitsPractice(question, p.lobby, p.key))).toBe(true);
    const roll = targeted.filter((p) => p.key.play === "roll").length / targeted.length;
    expect(roll).toBeGreaterThan(0.43);
    expect(roll).toBeLessThan(0.57);
  });

  test.each(ALL)("question %i: the brief gives away neither the call nor a targeted lobby", (question) => {
    const picks = picked.get(question)!;
    for (const brief of [briefs.gold, briefs.unit]) {
      expect(guessedRight(picks, brief, (p) => p.key.play === "roll")).toBeLessThan(0.56);
      expect(guessedRight(picks, brief, (p) => p.target !== null)).toBeLessThan(0.56);
    }
  });

  test("a tie practises every tied question", () => {
    const rng = createRng(3);
    const targets = Array.from({ length: 60 }, () => pickPractice([CARRY, ROLL], set19, templates, rng).target);
    expect(new Set(targets)).toEqual(new Set([null, CARRY, ROLL]));
  });

  test("when nothing fits, the lobby is an ordinary one", () => {
    // No lobby fits a question that doesn't exist.
    const picks = Array.from({ length: 4 }, (_, i) =>
      pickPractice([9 as Question], set19, templates, createRng(i)));
    expect(picks.every((p) => p.target === null)).toBe(true);
  });
});
