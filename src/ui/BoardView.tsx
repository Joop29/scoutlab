import { copiesOf } from "@/core/pool";
import type { Player, Unit } from "@/core/types";
import { championOf, copiesText } from "./names";
import { Portrait } from "./Portrait";

type Evidence = { targetId: string; showCarry: boolean };
type Props = { player: Player; evidence?: Evidence; note?: string };

export function BoardView({ player, evidence, note }: Props) {
  const title = player.name === "You" ? "Your board" : `${player.name}'s board`;
  return (
    <section className="board" aria-label={title}>
      <h2 className="board-title">
        {title}
        {note && <span className="board-note">{note}</span>}
      </h2>
      <div className="hexes">
        {[0, 1, 2, 3].flatMap((row) =>
          [0, 1, 2, 3, 4, 5, 6].map((col) => {
            const unit = player.board.find((u) => u.hex!.row === row && u.hex!.col === col);
            return (
              <div
                key={`${row}-${col}`}
                className="hex"
                style={{ gridRow: row + 1, gridColumn: `${col * 2 + 1 + (row % 2)} / span 2` }}
              >
                {unit && <UnitTile unit={unit} evidence={evidence} />}
              </div>
            );
          }),
        )}
      </div>
      <div className="bench">
        <span className="bench-label">Bench</span>
        {player.bench.map((unit, i) => (
          <UnitTile key={i} unit={unit} evidence={evidence} />
        ))}
      </div>
    </section>
  );
}

const LONG_WORD = 8;
const hasLongWord = (name: string) => name.split(" ").some((word) => word.length >= LONG_WORD);

function UnitTile({ unit, evidence }: { unit: Unit; evidence?: Evidence }) {
  const { name, cost } = championOf(unit.championId);
  const marks: string[] = [];
  if (evidence?.showCarry && unit.items.length === 3) marks.push("Carry");
  if (evidence?.targetId === unit.championId) marks.push(copiesText(copiesOf(unit.star)));

  return (
    <div className="unit" data-cost={cost} data-evidence={marks.length > 0 || undefined}>
      <span className="unit-art">
        <Portrait championId={unit.championId} className="unit-portrait" />
        <span className="unit-cost" title={`${cost}-cost`}>
          {cost}
        </span>
        <span className="unit-stars" role="img" aria-label={`${unit.star}-star`}>
          {"★".repeat(unit.star)}
        </span>
        {unit.items.length > 0 && (
          <span
            className="unit-items"
            role="img"
            aria-label={`Items: ${unit.items.join(", ")}`}
            title={unit.items.join(", ")}
          >
            {unit.items.map((item) => (
              <i key={item} />
            ))}
          </span>
        )}
      </span>
      <span className="unit-name" data-long={hasLongWord(name) || undefined}>
        {name}
      </span>
      {marks.length > 0 && <span className="unit-mark">{marks.join(", ")}</span>}
    </div>
  );
}
