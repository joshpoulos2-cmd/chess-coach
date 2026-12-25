import type { Opening } from '#openings';
import { useMemo, useState } from 'preact/hooks';
import { replay, START_FEN } from '../core/chess';
import { buildLine } from '../core/pgn';
import { Board } from './Board';
import { Button } from './common';
import { Explorer } from './Explorer';

/** The moves every line of the opening shares. */
function shared(o: Opening): string[] {
  const lines = o.lines.map((l) => buildLine(l.pgn).map((m) => m.uci));
  const first = lines[0] ?? [];
  const n = first.findIndex((uci, i) => lines.some((l) => l[i] !== uci));
  // With one line there is nothing to share out, so stop early enough to have something to explore.
  return first.slice(0, lines.length < 2 || n < 0 ? 4 : n);
}

/** A closed section of the opening page, so nothing is looked up until you ask. */
export function OpeningExplorer({ opening }: { opening: Opening }) {
  const base = useMemo(() => shared(opening), [opening.id]);
  const [moves, setMoves] = useState<string[] | null>(null);
  if (!moves) return <Button block icon="learn" onClick={() => setMoves(base)}>Explore what masters play</Button>;
  const fen = replay(START_FEN, moves).fens.at(-1)!;
  const last = moves.at(-1);
  const play = (uci: string) => setMoves([...moves, uci]);
  return (
    <section class="opening-explorer">
      <h3>Explorer</h3>
      <Board fen={fen} orientation={opening.side} movable="both" onMove={play}
        lastMove={last ? [last.slice(0, 2), last.slice(2, 4)] : null} />
      <div class="buttons">
        <Button icon="back" disabled={!moves.length} onClick={() => setMoves(moves.slice(0, -1))}>Back a move</Button>
        <Button icon="close" onClick={() => setMoves(null)}>Close</Button>
      </div>
      <Explorer startFen={START_FEN} moves={moves} onPlay={play} />
    </section>
  );
}
