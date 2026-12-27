# Daily Lobby design

Status: approved by Jeff on 2026-12-27. Items marked **(call)** were settled while writing this up.

## Intent

One lobby a day that everyone shares, so players can compare how they did. No server.

**Not included:** past daily lobbies, reminders, streaks, ranks, a leaderboard, seeing how others did.

## How it works

The date is the seed: 28 December 2026 is `20261228`. A check of 365 days gave 365 different lobbies, 186 roll and 179 pass, with carries split 183 left and 182 right.

## What the player sees

`/daily`, linked as **Daily** from the header.

1. **Brief.** "Daily Lobby, 28 December. Everyone gets this lobby today. You have 15 seconds and one try." One **Start** button.
2. **Scout and quiz.** Same as any drill.
3. **Results.** Same as any drill, plus the time to the next lobby and **Copy result**. Coming back the same day opens this.

Copied text: `ScoutLab Daily, 28 December: 3 of 4`, then `Holders ✅ Copies ❌ Carry ✅ Roll ✅`. No answers and no web address.

## Rules

- One try a day, saved with its date. It counts as a normal drill in the report, unless that lobby was already played from a `?seed=` link. The report only counts first tries.
- Everyone gets 15 seconds.
- The day changes at the player's own midnight. A drill in progress finishes the day it started.
- **(call)** If the brief was left open past midnight, Start loads the new day's brief instead of starting the old one.
- **(call)** If the day was finished in another tab, that first result stands.
- **(call)** If copying is blocked, the text is shown so the player can copy it by hand.
- **(call)** If a site update changed how lobbies are made since the try, only the score is shown, because the boards would no longer match.

## Limits

It runs on trust: reloading mid-scout, changing the clock or clearing drills allows another try. The date is the seed, so a `?seed=` link can show any day's lobby early. If the browser blocks storage, the page says the result wasn't saved. A site update can change that day's lobby, so update near midnight.

## Approaches

| Approach | For | Against |
|---|---|---|
| **A. Use the date (chosen)** | No server, works offline | Runs on trust |
| B. Hand-picked list | Better lobbies | Someone has to keep adding them |
| C. A server | Stops cheating, compares players | Hosting and accounts |

## Structure

- `src/ui/day.ts`: the player's date, its seed, its name, and the time to the next one
- `src/ui/Daily.tsx`, `src/app/daily/page.tsx`: the page
- `src/ui/DailyPanel.tsx`: countdown and Copy result
