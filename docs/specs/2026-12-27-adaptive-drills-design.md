# Adaptive drills design

Status: approved by Jeff on 2026-12-27. Items marked **(call)** were settled while writing this up.

## Intent

Give a player more of the situations they get wrong. The scouting report already finds the weak spot. Practice picks lobbies that test it.

**Not included:** changing the timer for the player, streaks, choosing a question yourself, any skill rating.

## What the player sees

1. The report shows **Practice this** under the weak spot. It needs 10 normal drills, like the weak spot.
2. The brief, scout and quiz look the same as always. They don't say it's practice.
3. The results say what the lobby was testing, or that it was a normal one. The buttons are **Next practice lobby** and **Stop practicing**.

## Which lobbies get picked

| Weak spot | A lobby fits when |
|---|---|
| Who holds your unit | An opponent has it on the bench and not on the board |
| Copies left | Two or more opponents hold it, and one has a 2-star or copies on both board and bench |
| Carry side | The next opponent has a two-item unit on the other side from the carry |
| Roll or not | The chance to hit is within 15 points of 50% |

## Rules

- Half the lobbies are normal, decided by a coin flip each time. A normal one gets the same gold, copies held, unit and comp as a targeted one would have. Otherwise gold alone told them apart 74% of the time for copies left. The cost is that practice for copies left rarely has low gold.
- For a targeted lobby, find a roll and a pass that fit and have the same gold, copies held, unit and comp, then flip a coin between them. Otherwise "copies left" lobbies would mean pass 93% of the time. Matching the call but not the gold still let gold predict it 62% of the time.
- Look through up to 500 random seeds. If no such pair turns up, serve a normal lobby.
- The generator doesn't change. A practice lobby is an ordinary seed, so its link works for anyone.
- Targeted drills are saved with the question they tested. They stay out of the table, the weak spot and the habits, and get their own line: the score on the tested question only.
- The weak spot uses the last 20 normal drills. The table uses all normal drills.
- Practice follows the weak spot after every drill. A tie picks one at random.
- **(call)** If the weak spot goes away, the results say practice is over and the next lobby is a normal one.
- **(call)** Reloading keeps practice going and remembers whether each recent lobby was targeted. A target is dropped if a site update means the lobby no longer fits it. This lives in the tab's session storage, so a shared link never carries it.

## Approaches

| Approach | For | Against |
|---|---|---|
| **A. Pick from normal lobbies (chosen)** | Links work, boards stay realistic | Only situations that already occur |
| B. Build special lobbies | More control | A second set of rules, less realistic boards |
| C. Ask only the weak question | Faster | Loses the full scouting habit |

## Structure

- `src/core/practice.ts`: which lobbies fit a question, and the search
- `src/core/report.ts`: last-20 weak spot, practice scores
- `src/ui/practice.ts`: starts, continues and remembers practice
- `src/ui/PracticePanel.tsx`: what the lobby was testing
