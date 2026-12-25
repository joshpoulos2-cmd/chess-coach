import { useEffect, useState } from 'preact/hooks';
import { getEngine } from '../core/engine';
import { lichess } from '../core/lichess';
import { fetchTablebase } from '../core/tablebase';
import { findSlip, type Finding, type Slip } from '../core/throwaway';
import type { Arrow } from './Board';
import { Button } from './common';
import './explorer.css';

export interface Shown { fen: string; arrows: Arrow[] }

/** After a failed endgame attempt: which move let it go, shown on the board. */
export function Throwaway(
  { start, moves, goal, show }: { start: string; moves: string[]; goal: 'win' | 'draw'; show: (s: Shown | null) => void },
) {
  const [found, setFound] = useState<Finding | null>(null);
  const [on, setOn] = useState(true);

  useEffect(() => {
    const abort = new AbortController();
    const { signal } = abort;
    findSlip(start, moves, goal, {
      tablebase: (fen) => fetchTablebase(lichess(), fen, signal),
      engine: (fen) => getEngine().analyse(fen, { movetime: 600, signal }),
    }).then(setFound).catch(() => { if (!signal.aborted) setFound({ kind: 'unknown' }); });
    return () => { abort.abort(); show(null); };
  }, []);

  const view = (s: Slip): Shown => ({
    fen: s.fen,
    arrows: [
      ...(s.better ? [{ from: s.better.uci.slice(0, 2), to: s.better.uci.slice(2, 4), color: 'green' as const }] : []),
      // Drawn last, so it stays visible when both go the same way.
      { from: s.uci.slice(0, 2), to: s.uci.slice(2, 4), color: 'red' },
    ],
  });
  useEffect(() => { if (found?.kind === 'slip') show(on ? view(found.slip) : null); }, [found, on]);

  if (!found) return <span class="throw">Finding where it slipped.</span>;
  if (found.kind === 'unknown') return <span class="throw">I could not pin it on a single move.</span>;
  const sure = goal === 'win' ? 'win' : 'draw';
  if (found.kind === 'kept') {
    return (
      <span class="throw">
        {found.estimate ? `The engine thinks the ${sure} was still there at the end.` : `The ${sure} was still there at the end.`} It was not lost, just not finished in time.
      </span>
    );
  }
  const { slip } = found;
  return (
    <span class="throw">
      <span>
        {slip.estimate
          ? `Engine estimate: your move ${slip.n}, ${slip.san}, seems to have let the ${sure} slip.`
          : `Your move ${slip.n}, ${slip.san}, let the ${sure} slip.`}
        {slip.better && ` ${slip.better.san} ${slip.estimate ? 'looked better' : 'kept it'}.`}
      </span>
      <Button icon="eye" onClick={() => setOn(!on)}>{on ? 'Show the final position' : 'Show that move'}</Button>
    </span>
  );
}
