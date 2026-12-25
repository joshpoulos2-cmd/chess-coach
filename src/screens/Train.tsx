import { useEffect, useState } from 'preact/hooks';
import { back, store, useStore } from '../app';
import { fetchPuzzle, loadIndex } from '../core/puzzleData';
import { recordPuzzle, recordSolved, seenPuzzles } from '../core/record';
import { pickTheme, targetRating } from '../core/select';
import { themeLabel } from '../core/stats';
import type { Puzzle } from '../core/types';
import { Board } from '../ui/Board';
import { Button } from '../ui/common';
import { prefs, PuzzleShell, ScoreCard } from '../ui/PuzzleShell';
import { usePlanStep } from '../ui/PlanNext';
import { PuzzleSolver } from '../ui/PuzzleSolver';

async function nextPuzzle(theme?: string): Promise<Puzzle> {
  const { profile: p, log } = store.data;
  if (!theme && p.pending) return p.pending;
  const { difficulty, side } = prefs(p);
  const chosen = theme ?? pickTheme(p, (await loadIndex()).available);
  const opts = { target: targetRating(p.elo.puzzle) + difficulty, side, seen: seenPuzzles(log) };
  const puzzle = await fetchPuzzle({ ...opts, themes: chosen ? [chosen] : undefined })
    .catch((e) => { if (theme) throw e; return fetchPuzzle(opts); });
  if (!theme) await store.commit((tx) => { tx.profile.pending = puzzle; });
  return puzzle;
}

/** Another on the same pattern, a little easier than the one just missed. */
const easier = (theme: string, than: Puzzle) =>
  fetchPuzzle({ target: than.rating - 100, side: prefs(store.data.profile).side, themes: [theme], seen: seenPuzzles(store.data.log).add(than.id) });

export function Train({ theme }: { theme?: string }) {
  useStore();
  const [shown, setShown] = useState<{ puzzle: Puzzle; theme?: string } | null>(null);
  const [error, setError] = useState('');
  const plan = usePlanStep('puzzles');
  const title = theme ? themeLabel(theme) : 'Puzzles';

  const load = (like?: { theme: string; than: Puzzle }) => {
    setError('');
    setShown(null);
    (like ? easier(like.theme, like.than) : nextPuzzle(theme))
      .then((puzzle) => setShown({ puzzle, theme: like?.theme ?? theme }), (e: Error) => setError(e.message));
  };
  useEffect(() => load(), [theme]);

  if (!shown) {
    return (
      <PuzzleShell title={title} onBack={() => back('/puzzles')} board={<Board fen="8/8/8/8/8/8/8/8 w - - 0 1" orientation="white" />}
        say={<p>{error || 'Finding your next puzzle.'}</p>} card={<ScoreCard />}
        actions={error ? <Button variant="primary" onClick={() => load()}>Try again</Button> : null} />
    );
  }
  const { puzzle } = shown;
  const step = store.data.profile.plan?.steps.find((x) => x.kind === 'puzzles');
  return (
    <PuzzleSolver
      key={puzzle.id} puzzle={puzzle} focusTheme={shown.theme} title={title} onBack={() => back('/puzzles')}
      sub={step && step.done < step.target ? `Today: ${step.done} of ${step.target}` : undefined}
      onResult={(r) => void recordPuzzle(store, puzzle, { ok: !r.wrong && !r.hint, ms: r.ms, mode: shown.theme ? 'theme' : 'train' })}
      onSolved={(clean) => void recordSolved(store, puzzle.id, clean)}
      onSimilar={(t) => load({ theme: t, than: puzzle })}
      onNext={plan.complete ? plan.next : () => load()} nextLabel={plan.complete ? 'Continue plan' : undefined}
      doneActions={plan.complete ? <Button onClick={() => load()}>One more</Button> : null}
    />
  );
}
