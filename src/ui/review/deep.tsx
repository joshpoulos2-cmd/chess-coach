/** The slower second pass, asked for from the summary. It runs on while you look at the moves. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { store } from '../../app';
import { duration } from '../../core/timeUse';
import type { Game, GameReview } from '../../core/types';
import { Button, Progress } from '../common';
import { analyseOnly, saveReview } from '../reviewJob';
import '../../styles/deep.css';

export const DEEP_MS = 1500;

export function useDeep(game: Game, review: GameReview, positions: number) {
  const run = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [outcome, setOutcome] = useState('');
  useEffect(() => () => run.current?.abort(), []);

  const start = async () => {
    const abort = (run.current = new AbortController());
    setOutcome('');
    setProgress(0);
    const show = (f: number) => { if (!abort.signal.aborted) setProgress(f); };
    try {
      await saveReview(game, await analyseOnly(game, show, abort.signal, DEEP_MS), show, abort.signal);
      const fresh = store.data.games[game.id]?.review;
      if (fresh) {
        const n = fresh.moves.filter((m, i) => m.cls !== review.moves[i]?.cls).length;
        setOutcome(n ? `The deeper look changed the grade of ${n} ${n === 1 ? 'move' : 'moves'}.` : 'The deeper look changed no grades.');
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setOutcome(`Deep review failed. ${(e as Error).message}`);
    } finally {
      if (run.current === abort) { run.current = null; setProgress(null); }
    }
  };
  const cancel = () => { run.current?.abort(); run.current = null; setProgress(null); setOutcome('Deep review cancelled. The earlier grades are unchanged.'); };

  // The last few percent are the review cards, after every position is done.
  const done = Math.min(positions, Math.round(((progress ?? 0) / 0.92) * positions));
  const left = ((positions - done) * DEEP_MS) / 1000;
  return {
    running: progress !== null,
    box: (
      <section class="deep-box">
        <p class="muted small">{review.deep ? `This is a deep review: ${DEEP_MS / 1000} s on each position.` : 'This is a quick review.'}</p>
        {progress !== null ? (
          <div class="deep-run" role="status">
            <p>{done < positions ? `Deep review: ${done} of ${positions} positions. About ${duration(Math.max(1, Math.round(left)))} left.` : 'Deep review: saving.'}</p>
            <Progress value={progress} />
            <Button onClick={cancel}>Cancel</Button>
          </div>
        ) : !review.deep && <Button onClick={() => void start()}>Deep review, about {duration(Math.round((positions * DEEP_MS) / 1000))}</Button>}
        {outcome && <p class="small" role="status">{outcome}</p>}
      </section>
    ),
  };
}
