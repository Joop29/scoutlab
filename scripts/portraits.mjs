// Downloads a portrait for every champion in the config from Riot's Data Dragon.
// Run with: npm run portraits
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import sharp from "sharp";

const HOST = "https://ddragon.leagueoflegends.com";
const OUT = new URL("../public/champions/", import.meta.url);

async function get(path) {
  const response = await fetch(`${HOST}/${path}`);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response;
}

const letters = (text) => text.toLowerCase().replace(/[^a-z]/g, "");

/** Two champions can share a name and cost, such as the two Akalis. Riot's id tells them apart. */
function findImage(champion, riot) {
  const id = letters(champion.id);
  const sameCost = riot.filter((r) => r.cost === champion.cost);
  let found = sameCost.filter((r) => letters(r.name) === id);
  if (found.length === 0) {
    found = sameCost.filter((r) => {
      const name = letters(r.name);
      return id.startsWith(name) && letters(r.id).includes(id.slice(name.length));
    });
  }
  if (found.length !== 1) throw new Error(`${champion.id}: expected 1 match, found ${found.length}`);
  return found[0].image.icon;
}

const { champions } = JSON.parse(await readFile(new URL("../src/config/set19.json", import.meta.url), "utf8"));
const [version] = await (await get("api/versions.json")).json();
const { data } = await (await get(`cdn/${version}/data/en_US/tft-champion.json`)).json();

// Match them all before replacing anything.
const images = champions.map((c) => ({ id: c.id, file: findImage(c, Object.values(data)) }));
const portraits = await Promise.all(
  images.map(async ({ id, file }) => {
    const png = await (await get(`cdn/${version}/img/tft-champion/${file}`)).arrayBuffer();
    return { id, webp: await sharp(Buffer.from(png)).webp({ quality: 84 }).toBuffer() };
  }),
);

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
for (const { id, webp } of portraits) await writeFile(new URL(`${id}.webp`, OUT), webp);
console.log(`Saved ${portraits.length} portraits from Data Dragon ${version}`);
