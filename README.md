# ScoutLab

A practice site for Teamfight Tactics scouting. You get a board, a target unit and a timer. You look through seven opponents' boards, answer four questions from memory, then see what a wrong copy count does to your odds.

Your report, at `/report`, shows which question you miss most. It uses drills saved in your browser. After 10 drills, **Practice this** picks lobbies that test that question.

The Daily Lobby, at `/daily`, is the same for everyone on a given date. The date is the seed, so raising `GENERATOR_VERSION` changes that day's lobby. Update near midnight.

Everything runs in the browser. There is no server, account or live-game data. Boards are simulated.

## Run it

Needs Node.js 24 or newer.

```
npm install
npm run dev
```

Open http://localhost:3000. Add `?seed=42` to the address to replay a lobby.

| Command | What it does |
|---|---|
| `npm test` | Runs all tests, including 10,000 generated lobbies |
| `npm run typecheck` | Checks types |
| `npm run lint` | Checks code style |
| `npm run build` | Writes the static site to `out/` |

## Where things are

- `src/core`: pool, odds, generator, answers and grading. Plain TypeScript with no UI.
- `src/config`: set data, comp templates and drill settings.
- `src/ui`: the brief, scout, quiz, results, report and daily screens.
- `docs`: the design, the build plan and where the Set 19 numbers came from.

## Update for a new patch

1. Check pool sizes, shop odds, costs and unlocks against the sources in `docs/data/set19-source.md`.
2. Edit `src/config/set19.json`, and `templates.json` if comps changed. Update the source file too.
3. Raise `GENERATOR_VERSION` in `src/config/drill.ts`. Do this for any change to code, config or templates that changes what a seed produces.
4. Update the expected numbers in `src/config/config.test.ts`, then run `npm test`.

## Before you launch

From Riot's [general policies](https://developer.riotgames.com/policies/general) and [TFT policies](https://developer.riotgames.com/docs/tft), read on 2026-12-26. Read them again before launch.

- **Register the site first.** Riot requires this for any product that serves players, even one that doesn't use their API. Changes need to be submitted too.
- Riot doesn't allow games made with its IP, or products that closely resemble its games. ScoutLab is a training tool with its own look. Describe it that way when you register.
- Don't add an MMR, Elo or other skill rating.
- Charging money needs approval from Riot first, and a free version has to stay available.
- Don't turn this into something that reads or advises on a live game. Riot lists live scouting tools as not approved.
- Keep Riot's notice in the footer.
