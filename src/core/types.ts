export type Cost = 1 | 2 | 3 | 4 | 5;
export type Star = 1 | 2 | 3;
export type Level = 8;
export type Line = "front" | "back";
export type Side = "left" | "right";
export type Play = "roll" | "other";

export type Champion = {
  id: string;
  name: string;
  cost: Cost;
  traits: string[];
  line: Line;
  needsUnlock: boolean;
};

export type SetConfig = {
  set: number;
  patch: string;
  /** Copies of each champion in the shared pool. */
  poolSize: Record<Cost, number>;
  /** Fractions that sum to 1 for each level. */
  shopOdds: Record<Level, Record<Cost, number>>;
  champions: Champion[];
};

/** `unitIds` has eight ids and includes the carry. */
export type Template = { id: string; carryId: string; unitIds: string[] };

/** Row 0 is the front. Four rows by seven columns. */
export type Hex = { row: number; col: number };
/** A unit with no hex is on the bench. */
export type Unit = { championId: string; star: Star; items: string[]; hex?: Hex };
export type Player = { name: string; board: Unit[]; bench: Unit[] };

export type Lobby = {
  seed: number;
  generatorVersion: number;
  patch: string;
  stage: string;
  me: Player;
  level: Level;
  gold: number;
  targetId: string;
  copiesNeeded: 1 | 2;
  opponents: Player[];
  /** Index into `opponents`. */
  nextOpponent: number;
};

/** `contesters` holds indexes into `Lobby.opponents`. */
export type Answers = { contesters: number[]; copiesLeft: number; carrySide: Side; play: Play };
export type AnswerKey = Answers & { hitChance: number };

export type MissCost = {
  guessedCopies: number;
  guessedChance: number;
  realChance: number;
  flipsDecision: boolean;
};

/** Index of a question, in quiz order. */
export type Question = 0 | 1 | 2 | 3;

export type Attempt = {
  seed: number;
  generatorVersion: number;
  seconds: number;
  answers: Answers;
  /** One per question, in quiz order. */
  correct: boolean[];
  /** Missing on drills saved before the scouting report existed. */
  key?: AnswerKey;
  /** The question this lobby was picked to test. Missing on normal drills. */
  practice?: Question;
  /** The day this was the Daily Lobby, as YYYY-MM-DD. Missing on other drills. */
  daily?: string;
  finishedAt: string;
};
