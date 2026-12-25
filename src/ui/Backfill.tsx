import { useEffect, useRef, useState } from 'preact/hooks';
import { store, useStore } from '../app';
import { unreviewed } from '../core/insights';
import { runReview } from '../screens/Analysis';
import { Button, Progress } from './common';

export const BATCH = 3;

/** Reviews the latest few games while you stay on this screen. Leaving it stops the work. */
export function Backfill() {
  const waiting = unreviewed(useStore().data.games);
  const [job, setJob] = useState<{ n: number; of: number; part: number } | null>(null);
  const [error, setError] = useState('');
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  const start = async () => {
    const control = new AbortController();
    abort.current = control;
    const list = waiting.slice(0, BATCH);
    setError('');
    try {
      for (const [n, game] of list.entries()) {
        const at = (part: number) => { if (!control.signal.aborted) setJob({ n: n + 1, of: list.length, part }); };
        at(0);
        await runReview(store.data.games[game.id]!, at, control.signal);
        if (control.signal.aborted) return;
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    }
    if (!control.signal.aborted) setJob(null);
  };
  const stop = () => { abort.current?.abort(); setJob(null); };

  if (!waiting.length) return null;
  const n = Math.min(BATCH, waiting.length);
  return (
    <section class="panel">
      {job ? <>
        <p>Reviewing game {job.n} of {job.of}. It stops if you leave this screen.</p>
        <Progress value={(job.n - 1 + job.part) / job.of} />
        <Button onClick={stop}>Stop</Button>
      </> : <>
        <p>{waiting.length === 1 ? '1 game is not reviewed yet, so it is' : `${waiting.length} games are not reviewed yet, so they are`} not counted here.</p>
        {error && <p class="muted small">{error}</p>}
        <Button onClick={() => void start()}>Review the latest {n === 1 ? 'one' : n}</Button>
      </>}
    </section>
  );
}
