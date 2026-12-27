# ScoutLab

**Play it: [joop29.github.io/scoutlab](https://joop29.github.io/scoutlab/)**

A side project: a practice site for reading boards in Teamfight Tactics. You get a board, a target unit and a timer. You look through seven opponents' boards, answer four questions from memory, then see what a wrong copy count does to your odds.

![A drill in progress. The heading says "Find every Xayah" with 22 seconds left, above Player 7's board and bench.](docs/images/drill.png)

Afterwards you see what you missed and what it cost:

![The results page. A count of 5 copies left suggested a 70% chance, but the real chance was 39%.](docs/images/results.png)

Every copy you were looking for is circled:

![Two boards with each Xayah circled in red and labeled with how many copies it counts for.](docs/images/boards.png)

Your report shows which question you miss most. It uses drills saved in your browser. After 10 drills, **Practice this** picks lobbies that test that question.

The Daily Lobby is the same for everyone on a given date. The date is the seed, so raising `GENERATOR_VERSION` changes that day's lobby. Update near midnight.

Everything runs in the browser. There is no server, account or live-game data. Boards are simulated, so it isn't a tool to use during a match.

Built with Next.js, React and TypeScript.

## Run it

Needs Node.js 24 or newer.

```
git clone https://github.com/Joop29/scoutlab.git
cd scoutlab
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
| `npm run portraits` | Downloads champion portraits from Riot's Data Dragon |

Every push to `main` runs the checks, then publishes the site to GitHub Pages. The steps are in `.github/workflows/publish.yml`.

## Where things are

- `src/core`: pool, odds, generator, answers and grading. Plain TypeScript with no UI.
- `src/config`: set data, comp templates and drill settings.
- `public/champions`: a portrait for each champion, from Riot's Data Dragon.
- `src/ui`: the brief, scout, quiz, results, report and daily screens.
- `docs`: the design, the build plan and where the Set 19 numbers came from.

## Update for a new patch

1. Check pool sizes, shop odds, costs and unlocks against the sources in `docs/data/set19-source.md`.
2. Edit `src/config/set19.json`, and `templates.json` if comps changed. Update the source file too. If champions changed, run `npm run portraits`.
3. Raise `GENERATOR_VERSION` in `src/config/drill.ts`. Do this for any change to code, config or templates that changes what a seed produces.
4. Update the expected numbers in `src/config/config.test.ts`, then run `npm test`.

## Riot's rules

Riot's [general policies](https://developer.riotgames.com/policies/general) and [TFT policies](https://developer.riotgames.com/docs/tft) apply to this site. Riot requires products that serve players to be registered, and doesn't allow live scouting tools or skill ratings.

ScoutLab isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

ScoutLab was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.
