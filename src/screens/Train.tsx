import { useEffect, useRef, useState } from 'preact/hooks';
import { back, store, useStore } from '../app';
import { fetchPuzzle, loadIndex } from '../core/puzzleData';
import { recordPuzzle, seenPuzzles } from '../core/record';
import { pickTheme, targetRating } from '../core/select';
import { themeLabel } from '../core/stats';
import type { Puzzle } from '../core/types';
import { BoardScreen, Button, Feedback, Loading } from '../ui/common';
import { usePlanStep } from '../ui/PlanNext';
import { PuzzleSolver } from '../ui/PuzzleSolver';

async function nextPuzzle(theme?: string): Promise<Puzzle> {
  const { profile: p, log } = store.data;
  if (!theme && p.pending) return p.pending;
  const chosen = theme ?? pickTheme(p, (await loadIndex()).available);
  const opts = { target: targetRating(p.elo.puzzle), seen: seenPuzzles(log) };
  const puzzle = await fetchPuzzle({ ...opts, themes: chosen ? [chosen] : undefined })
    .catch((e) => { if (theme) throw e; return fetchPuzzle(opts); });
  if (!theme) await store.commit((tx) => { tx.profile.pending = puzzle; });
  return puzzle;
}

export function Train({ theme }: { theme?: string }) {
  const s = useStore();
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [error, setError] = useState('');
  const eloBefore = useRef(s.data.profile.elo.puzzle);
  const plan = usePlanStep('puzzles');
  const title = theme ? themeLabel(theme) : 'Training';

  const load = () => {
    setError('');
    setPuzzle(null);
    eloBefore.current = store.data.profile.elo.puzzle;
    nextPuzzle(theme).then(setPuzzle, (e: Error) => setError(e.message));
  };
  useEffect(load, [theme]);

  if (!puzzle) {
    return (
      <BoardScreen title={title} onBack={() => back('/puzzles')} board={<div class="board" />}
        panel={error ? <Feedback tone="warn" title="No puzzle">{error}</Feedback> : <Loading />}
        actions={error ? <Button onClick={load}>Try again</Button> : null} />
    );
  }
  const elo = s.data.profile.elo.puzzle;
  const delta = elo - eloBefore.current;
  const step = s.data.profile.plan?.steps.find((x) => x.kind === 'puzzles');
  return (
    <PuzzleSolver
      key={puzzle.id} puzzle={puzzle} focusTheme={theme} title={title} onBack={() => back('/puzzles')}
      sub={step && step.done < step.target ? `Today: ${step.done} of ${step.target}` : `Your Elo ${elo}`}
      right={delta !== 0 ? <span style={{ color: delta > 0 ? 'var(--accent)' : 'var(--bad)' }}>{delta > 0 ? '+' : ''}{delta}</span> : null}
      onResult={(r) => void recordPuzzle(store, puzzle, { ok: !r.wrong && !r.hint, ms: r.ms, mode: theme ? 'theme' : 'train' })}
      onNext={plan.complete ? plan.next : load} nextLabel={plan.complete ? 'Continue plan' : undefined}
      doneActions={plan.complete ? <Button onClick={load}>One more</Button> : null}
    />
  );
}
