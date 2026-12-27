# Scouting report design

Status: approved by Jeff on 2026-12-27. Items marked **(call)** were settled while writing this up.

## Intent

Show a player which scouting question they get wrong, and how, so they know what to practise. It uses drills already saved in the browser.

**Not included:** accuracy by stage (every lobby is 4-2), progress over time, syncing between devices, any overall score or rank.

## The page

`/report`, titled "Your report", linked from the header and the results screen.

1. **Weak spot.** The question with the fewest right answers in the last 20 normal drills (see the [adaptive drills design](2026-12-27-adaptive-drills-design.md)). Ties name every tied question. Needs 10 drills. Before that, say how many more are needed. With no wrong answers, say there is no weak spot.
2. **Habits.** Needs 5 misses on that question, from drills that saved the right answers.
   - Copies left: whether misses are usually too many or too few, and by how much on average in that direction. An even split gives no size.
   - Holders: how many wrong answers missed a player who has the unit, and how many named one who doesn't. Both numbers always show, because one answer can do both.
3. **Table.** Four questions by timer, plus all timers. Boxes show "2 of 6". A percentage joins the count at 10 drills.
4. **Clear my drills.** Asks for confirmation, because it can't be undone.

## Rules

- Only the first finished try at a lobby counts. A lobby is a seed plus a generator version.
- Drills from every generator version count.
- Saved data is checked entry by entry. Damaged entries are skipped.
- Each new drill saves its answer key. Older drills have none, so they count toward accuracy but not habits.
- **(call)** Timer columns are the current timers plus any other timer found in saved drills, so the columns always add up to "All".
- **(call)** The site exports with trailing slashes, so `/report/` opens directly on any static host.

## Approaches

| Approach | For | Against |
|---|---|---|
| **A. Its own page (chosen)** | Room for the table, easy to find | One click away |
| B. A panel under each result | Always seen | Crowds a long screen |
| C. Send drills to a server | Works across devices | Needs accounts |

## Structure

- `src/core/report.ts`: pure calculations from a list of attempts
- `src/ui/attempts.ts`: reads, checks, saves and clears saved drills
- `src/ui/Report.tsx`, `src/app/report/page.tsx`: the page
