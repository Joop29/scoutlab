import { COPIES_FOR_TWO_STAR } from "@/config/drill";
import type { Lobby } from "@/core/types";
import { championOf } from "./names";

export function Facts({ lobby }: { lobby: Lobby }) {
  const target = championOf(lobby.targetId).name;
  return (
    <ul className="facts" aria-label="Your situation">
      <li>Level {lobby.level}</li>
      <li>{lobby.gold} gold</li>
      <li>
        You hold {COPIES_FOR_TWO_STAR - lobby.copiesNeeded} {target}
      </li>
      <li>You need {lobby.copiesNeeded} more for 2-star</li>
      <li className="facts-next">Next fight: {lobby.opponents[lobby.nextOpponent].name}</li>
    </ul>
  );
}
