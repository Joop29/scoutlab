# ScoutLab V1 design

Status: approved by Jeff on 2026-12-26 (original draft plus six fixes). Items marked **(call)** were settled while writing this up and are open to change.

## Intent

Help TFT players scout faster and more accurately by drilling it outside the game and showing what each mistake costs.

**V1 succeeds if** a player can finish a drill in under 90 seconds, understands every answer without outside help, and starts another one.

**Goals:** one drill, correct pool math, clear results, and the cost of a miscount.
**Not in V1:** accounts, leaderboard, Daily Lobby, scouting report, adaptive drills, Riot API, champion art, mobile app.
**Would make it a failure:** a wrong copy count.

**What makes it different:** the quiz and the cost of a miss. Timed scouting alone already exists ([tft-roll-trainer](https://github.com/Astrq23/tft-roll-trainer)).

## The drill

1. **Brief.** Your board, level 8, gold, target 4-cost, copies you hold, copies you need for 2-star, and **who you fight next**.
2. **Scout.** Seven opponent boards and benches in 30, 15 or 8 seconds (values live in config).
3. **Quiz.** Boards hidden, four questions, no time limit.
4. **Results.** Boards reopen with evidence outlined, plus the math, the odds and the cost of a miss.

| Question | Correct answer |
|---|---|
| Who holds your unit? | Every opponent with a copy on board or bench. "Nobody" is a valid answer. |
| How many copies are left? | Pool size − your copies − opponents' copies |
| Which side is your next opponent's carry on? | Side of their only three-item unit, as shown while scouting |
| Roll, or play another unit? | Roll if the hit chance is at least 50% |

- **A hit** is reaching 2-star: 3 copies in total. You start with 1 or 2, so you need 2 or 1.
- The 50% line is labelled as this drill's rule, never as the only correct play.
- **Cost of a miss:** if the copy count was wrong, show the odds for the guess beside the real odds, and say whether the decision flips.
- **(call)** For a wrong guess, the total of 4-costs left moves by the same amount, because copies you didn't see are copies you thought were still in the pool.
- **(call)** Lobbies with a hit chance from 45% to 55% are never served, so nobody is marked wrong over a coin flip.

## Approaches

| Approach | For | Against |
|---|---|---|
| **A. All in the browser (chosen)** | Free to host, instant, no backend | Scores can be faked, so no trusted leaderboard |
| B. Next.js + FastAPI + Postgres from day one | Matches the final stack | Weeks of plumbing before anyone plays |
| C. Real match boards from the Riot API | Realistic comps | Only final boards; needs a key |

**(call)** A is built as a Next.js static export: no server, and V2 can add one without a rewrite.

## Data model

```ts
type Cost = 1 | 2 | 3 | 4 | 5;
type Level = 8;                                    // V1 only drills level 8
type SetConfig = {
  set: number; patch: string;
  poolSize: Record<Cost, number>;
  shopOdds: Record<Level, Record<Cost, number>>;   // fractions, sum to 1
  champions: Champion[];
};
type Champion = { id: string; name: string; cost: Cost; traits: string[];
                  line: "front" | "back"; needsUnlock: boolean };
type Hex = { row: number; col: number };           // row 0 = front, 4 rows x 7 columns
type Unit = { championId: string; star: 1 | 2 | 3; items: string[]; hex?: Hex }; // no hex = bench
type Player = { name: string; board: Unit[]; bench: Unit[] };
type Lobby = { seed: number; generatorVersion: number; patch: string; stage: string;
               me: Player; level: Level; gold: number; targetId: string;
               copiesNeeded: 1 | 2; opponents: Player[]; nextOpponent: number };
type Side = "left" | "right";
type Play = "roll" | "other";
type AnswerKey = { contesters: number[]; copiesLeft: number; carrySide: Side;
                   hitChance: number; play: Play };
type Answers = { contesters: number[]; copiesLeft: number; carrySide: Side; play: Play };
type MissCost = { guessedCopies: number; guessedChance: number;
                  realChance: number; flipsDecision: boolean };
type Attempt = { seed: number; generatorVersion: number; seconds: number;
                 answers: Answers; correct: boolean[]; finishedAt: string };
```

The roll/pass goal is not stored in the lobby, so the answers can't come from it.

### Set 19 values

| Cost | Copies each | Champions | Used by V1 (no unlock) |
|---|---|---|---|
| 1 | 30 | 15 | 14 |
| 2 | 25 | 18 | 11 |
| 3 | 18 | 16 | 12 |
| 4 | 10 | 22 | 13 |
| 5 | 9 | 19 | 8 |

Level 8 shop odds: 15 / 20 / 32 / 30 / 3 percent. The champion table, templates, sources and one known disagreement between sites are in [set19-source.md](../data/set19-source.md).

## Generator

1. Seed the random generator. Draw held copies (1 or 2), gold, the goal (roll or pass, 50/50), the target from the 4-costs, and your comp from those that use the target. These stay fixed through retries, so the brief never hints at the answer. Gold is 38–60 when you hold 1 and 18–40 when you hold 2. Every amount in those ranges can go either way.
2. Fill the pool with champions that need no unlock.
3. Take your copies. Pick a comp for each opponent.
4. Deal the target to 0–3 rivals. An opponent whose comp uses it holds it 60% of the time, or always when it's their carry, with 1 to 4 copies and at least one unit on the board. Any other opponent holds it 12% of the time, with 1 or 2 copies on the bench only. Those two rates are our estimates, not sourced numbers. Start again if more than three hold it.
5. Fill all eight boards from templates, eight units each, taking every unit from the pool. If a unit is short, already on that board, or is the target in a comp whose player doesn't hold it, swap in one of the same line and a cost within 1. One- to three-costs are 2-star, five-costs are 1-star, and a four-cost is 2-star 10% of the time. That 10% is our estimate for 4-2, not a sourced number. Add 2–5 one-star bench units, never the target. Pick each one's cost by the level 8 shop odds.
6. Place units. Each opponent has **exactly one** three-item unit, its carry, in columns 0–1 or 5–6. Back-line carries go in row 3. **(call)** Melee carries go in row 1, because a melee carry in the back corner isn't realistic.
7. Work out the answers from the finished lobby only. If the goal is missed or the chance is from 45% to 55%, go back to step 2 with the next random numbers.

`generatorVersion` goes up whenever a change to code, config or templates changes what a seed produces.

A throwaway prototype of these rules built 1,600 lobbies and never needed more than 25 tries.

## Hit odds

For each shop slot, with `k` target copies left and `N` four-cost copies left in total: `chance = 0.30 × k / N`. Step through every slot, tracking copies found. Rolls = (gold − 4 × copies needed) ÷ 2, rounded down, five slots each.

**Shown in the UI:** boards are simulated; copies in other players' shops are ignored; no unlockable 4-costs are in the pool, and unlocks would lower the real odds.

## Structure

```
src/core/    types, rng, pool, odds, solve, generator, grading   (pure TypeScript, no UI)
src/config/  set19.json, templates.json, drill.ts
src/ui/      brief, scout, quiz, results
```

## Tests that must pass

- 10,000 seeds: no champion exceeds its pool size.
- Copies left + all held copies = pool size, for every champion.
- A separate counter agrees with the answer key on copies left.
- Same seed gives an identical lobby.
- No two units share a hex; every opponent has exactly one three-item unit, never in columns 2–4.
- Roll answers make up 45–55% of 10,000 seeds.
- Guessing from gold and copies held alone scores under 55%.
- Bench costs match the shop odds to within 1 point. Four-costs are 2-star as often as the config says, and five-costs never are.
- Odds match a 100,000-run simulation to within 1 point.
- Fewer copies left never raises the odds; fewer than needed gives 0.

## Riot rules

Practice site only: no live-game data, no overlay, no rating system. Show the "isn't endorsed by Riot Games" notice. Read Riot's current developer policy before launch. Original UI; don't copy the TFT client.

## Left to the builder

Visual style, component breakdown and exact wording, within the rules above.
