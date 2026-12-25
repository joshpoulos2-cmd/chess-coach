/** The best one to three lines, written out, each move playable. */
import { Chess } from 'chess.js';
import { useState } from 'preact/hooks';
import type { Analysis } from '../core/engine';
import { lineFrom, moveNumber } from '../core/lines';
import { Segmented } from './common';
import { evalText } from './EvalBar';
import type { Player } from './LinePlayer';
import '../styles/deep.css';

const NTH = ['Best line', 'Second line', 'Third line'];

/** Kept while the app is open. */
let shown = 3;

export function EngineLines({ fen, a, player }: { fen: string; a: Analysis | null; player: Player }) {
  const [count, setCount] = useState(shown);
  if (new Chess(fen).isGameOver()) return <p class="muted">The game is over in this position.</p>;
  const lines = (a?.lines ?? []).slice(0, count).map((l) => ({ ...l, ...lineFrom(fen, l.pv, 10) })).filter((l) => l.sans.length);
  return (
    <div class="lines">
      {!lines.length && <p class="muted small">The engine is calculating.</p>}
      {lines.map((l, n) => (
        <div class="line-row" key={n}>
          <b>{evalText(l)}</b>
          <div class="line-moves">
            {l.sans.map((san, k) => (
              <>
                {moveNumber(fen, k) && <span>{moveNumber(fen, k)}</span>}
                <button type="button" onClick={() => player.open({ sans: l.sans, ucis: l.ucis, fens: l.fens, cp: l.cp, mate: l.mate, title: `${NTH[n]}, ${evalText(l)}` }, k + 1)}>{san}</button>
              </>
            ))}
          </div>
        </div>
      ))}
      <div class="lines-head">
        <p class="muted small">{lines.length ? 'Tap a move to see it. Plus favours White.' : ''}</p>
        <Segmented label="Number of lines" value={count} onChange={(n) => { shown = n; setCount(n); }} options={[[1, '1'], [2, '2'], [3, '3']]} />
      </div>
    </div>
  );
}
