import type { Lobby } from "@/core/types";
import { HOME_PATH } from "./homePath";
import { championOf } from "./names";

const portraitUrl = (championId: string) => `${HOME_PATH}champions/${championId}.webp`;

/** Decorative: the champion's name is always written next to it. */
export function Portrait({ championId, className }: { championId: string; className: string }) {
  return (
    // Next's image component needs a server to resize images, and this site has none.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      data-cost={championOf(championId).cost}
      src={portraitUrl(championId)}
      alt=""
      width={128}
      height={128}
      draggable={false}
    />
  );
}

/** Fetches a lobby's portraits early, so none pop in while the clock runs. */
export function preloadPortraits(lobby: Lobby): void {
  const units = [lobby.me, ...lobby.opponents].flatMap((p) => [...p.board, ...p.bench]);
  for (const id of new Set(units.map((u) => u.championId))) new Image().src = portraitUrl(id);
}
