/** What the engine expects after the move just shown, to be played through on the board. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { getEngine } from '../../core/engine';
import { lineFrom, outcome, quietLength } from '../../core/lines';
import { terminalEval } from '../../core/review';
import { isSlip } from '../../core/classify';
import type { Game, GameReview, MoveClass } from '../../core/types';
import type { Player } from '../LinePlayer';

const WINS: MoveClass[] = ['brilliant', 'great', 'best'];

export function useFollow(game: Game, review: GameReview, fens: string[], at: number, player: Player) {
  const run = useRef<AbortController | null>(null);
  const [asking, setAsking] = useState<'busy' | 'failed' | null>(null);
  useEffect(() => { setAsking(null); return () => run.current?.abort(); }, [at, review]);
  const move = at > 0 ? review.moves[at - 1]! : null;
  const side = fens[0]!.split(' ')[1] === (game.userColor === 'white' ? 'w' : 'b') ? 0 : 1;

  const show = async () => {
    run.current?.abort();
    const abort = (run.current = new AbortController());
    setAsking('busy');
    try {
      const after = fens[at]!;
      const end = terminalEval(after);
      const a = end ? null : await getEngine().analyse(after, { movetime: 1200, signal: abort.signal });
      if (abort.signal.aborted) return;
      const reply = a ? a.lines[0]?.pv ?? [] : [];
      const line = lineFrom(fens[at - 1]!, [game.moves[at - 1]!, ...reply.slice(0, quietLength(after, reply))]);
      const e = a ?? end!;
      setAsking(null);
      player.open({ ...line, cp: e.cp, mate: e.mate, title: `After ${move!.san}`, note: outcome(line, e, (at - 1) % 2 === side) }, 1, true);
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setAsking('failed');
    }
  };

  return {
    /** Only a move that won or lost something has more to show. */
    can: !!move && (isSlip(move.cls) || WINS.includes(move.cls)),
    busy: asking === 'busy',
    failed: asking === 'failed',
    show,
  };
}
