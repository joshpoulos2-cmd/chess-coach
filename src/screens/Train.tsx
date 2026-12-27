import { useEffect, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { fetchPuzzle, loadIndex } from '../core/puzzleData';
import { firstTry, recordPuzzle, recordSolved, seenPuzzles } from '../core/record';
import { lessonFirst, noteTaught } from '../core/puzzleNext';
import { pickTheme, targetRating } from '../core/select';
import { themeLabel } from '../core/stats';
import { mainTheme, THEMES } from '../core/themes';
import type { Puzzle } from '../core/types';
import { Board } from '../ui/Board';
import { Button } from '../ui/common';
import { prefs, PuzzleShell, ScoreCard } from '../ui/PuzzleShell';
import { usePlanStep } from '../ui/PlanNext';
import { PuzzleSolver } from '../ui/PuzzleSolver';

const unseen = (theme: string) => {
  const p = store.data.profile;
  return !!THEMES[theme] && !p.seenThemes?.includes(theme) && !p.themes[theme]?.n;
};

/** Misses by theme since the app was opened, and what has been shown unasked. */
const missed: Record<string, number> = {};
const offered = new Set<string>();

/** Null when a lesson should come first. */
async function nextPuzzle(theme: string | undefined, teach: (theme: string) => void): Promise<Puzzle | null> {
  const { profile: p, log } = store.data;
  if (!theme && p.pending) return p.pending;
  const { difficulty, side } = prefs(p);
  // The only lesson offered unasked is the one the Puzzles tab names beside its button.
  const lesson = !theme && lessonFirst(p);
  if (lesson) {
    noteTaught();
    teach(lesson);
    return null;
  }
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
  /** A theme missed twice this sitting, whose short lesson is on offer. */
  const [offer, setOffer] = useState('');
  const plan = usePlanStep('puzzles');
  const title = theme ? themeLabel(theme) : 'Puzzles';

  const load = (like?: { theme: string; than: Puzzle }) => {
    // A pattern chosen for you in training is taught before it is first tested.
    if (theme && !like && unseen(theme)) return go(`/puzzles/theme/${theme}`, true);
    setError('');
    setShown(null);
    setOffer('');
    (like ? easier(like.theme, like.than) : nextPuzzle(theme, (t) => go(`/puzzles/theme/${t}/back`)))
      .then((puzzle) => puzzle && setShown({ puzzle, theme: like?.theme ?? theme }), (e: Error) => setError(e.message));
  };
  useEffect(() => load(), [theme]);

  if (!shown) {
    return (
      <PuzzleShell title={title} onBack={() => back('/puzzles')} board={<Board fen="8/8/8/8/8/8/8/8 w - - 0 1" orientation="white" />}
        head={<strong>{error ? 'No puzzle yet' : 'Finding your next puzzle'}</strong>} say={error && <p>{error}</p>} card={<ScoreCard />}
        actions={error ? <Button variant="primary" onClick={() => load()}>Try again</Button> : null} />
    );
  }
  const { puzzle } = shown;
  const step = store.data.profile.plan?.steps.find((x) => x.kind === 'puzzles');
  return (
    <PuzzleSolver
      key={puzzle.id} puzzle={puzzle} runs focusTheme={shown.theme} title={title} onBack={() => back('/puzzles')}
      sub={step && step.done < step.target ? `Today: ${step.done} of ${step.target}` : undefined}
      onResult={(r) => {
        const ok = firstTry(r);
        void recordPuzzle(store, puzzle, { ok, ms: r.ms, mode: shown.theme ? 'theme' : 'train' });
        const main = shown.theme ?? mainTheme(puzzle.themes);
        if (ok || !main) return;
        missed[main] = (missed[main] ?? 0) + 1;
        if (missed[main]! >= 2 && !offered.has(main)) setOffer(main);
      }}
      offer={offer ? {
        text: `Two misses on ${themeLabel(offer).toLowerCase()} today. See the short lesson.`,
        onClick: () => { offered.add(offer); go(`/puzzles/theme/${offer}/short`); },
      } : undefined}
      onSolved={(clean) => void recordSolved(store, puzzle.id, clean)}
      onSimilar={(t) => load({ theme: t, than: puzzle })}
      onNext={plan.complete ? plan.next : () => load()} nextLabel={plan.complete ? 'Continue plan' : undefined}
      doneActions={plan.complete ? <Button onClick={() => load()}>One more</Button> : null}
    />
  );
}
