import { useEffect, useState } from 'preact/hooks';
import { go, leave, store, useStore } from '../app';
import { listsPuzzles } from '../core/trail';
import { fetchPuzzle, loadIndex } from '../core/puzzleData';
import { firstTry, recordPuzzle, recordSolved, seenPuzzles } from '../core/record';
import { lessonFirst, noteTaught } from '../core/puzzleNext';
import { pickTheme, patternTarget, targetRating } from '../core/select';
import { forgetSet, keepSet, keptSet, newSet, type PatternSet } from '../core/patternSet';
import { dayKey } from '../core/stats';
import { themeLabel } from '../core/stats';
import { mainTheme, THEMES } from '../core/themes';
import type { Puzzle } from '../core/types';
import { Board } from '../ui/Board';
import { Button } from '../ui/common';
import { prefs, PuzzleShell, ScoreCard } from '../ui/PuzzleShell';
import { usePlanStep } from '../ui/PlanNext';
import { PuzzleSolver } from '../ui/PuzzleSolver';
import { SetEnd } from '../ui/SetEnd';

const unseen = (theme: string) => {
  const p = store.data.profile;
  return !!THEMES[theme] && !p.seenThemes?.includes(theme) && !p.themes[theme]?.n;
};

/** Misses by theme since the app was opened, and what has been shown unasked. */
const missed: Record<string, number> = {};
const offered = new Set<string>();
/** The last puzzle finished since the app was opened, to look at once more. */
let done: Puzzle | null = null;
/** The puzzle left waiting while the last one is looked at, should Analysis take you away from both. */
let waiting: { puzzle: Puzzle; theme?: string; route?: string } | null = null;

/** The arrow never goes back into a lesson, or into a training screen already gone by. */
const toPuzzles = () => leave(listsPuzzles, '/puzzles');

/** Null when a lesson should come first. `set`: the set of this pattern under way, which the target follows. */
async function nextPuzzle(theme: string | undefined, teach: (theme: string) => void, set: PatternSet | null): Promise<Puzzle | null> {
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
  const target = theme ? patternTarget(p.elo.puzzle, p.themes[theme], set?.harder, set?.results) : targetRating(p.elo.puzzle);
  const opts = { target: target + difficulty, side, seen: seenPuzzles(log) };
  const puzzle = await fetchPuzzle({ ...opts, themes: chosen ? [chosen] : undefined })
    .catch((e) => { if (theme) throw e; return fetchPuzzle(opts); });
  if (!theme) await store.commit((tx) => { tx.profile.pending = puzzle; });
  return puzzle;
}

/** The set under way of a pattern, or the one about to begin. */
const setOf = (theme: string) => keptSet(store.data.profile, theme) ?? newSet(store.data.profile, theme, dayKey());

/** Another on the same pattern, a little easier than the one just missed. */
const easier = (theme: string, than: Puzzle) =>
  fetchPuzzle({ target: than.rating - 100, side: prefs(store.data.profile).side, themes: [theme], seen: seenPuzzles(store.data.log).add(than.id) });

export function Train({ theme }: { theme?: string }) {
  useStore();
  /** `set` is the pattern's set as it stood when the puzzle was chosen, so `set.results.length + 1` is its number. */
  const [shown, setShown] = useState<{ puzzle: Puzzle; theme?: string; set: PatternSet | null } | null>(null);
  /** A set just finished, on its end page. */
  const [ended, setEnded] = useState<PatternSet | null>(null);
  const [error, setError] = useState('');
  /** A theme missed twice this sitting, whose short lesson is on offer. */
  const [offer, setOffer] = useState('');
  /** The last puzzle, while it is on screen again. */
  const [again, setAgain] = useState<Puzzle | null>(null);
  const plan = usePlanStep('puzzles');
  const title = theme ? themeLabel(theme) : 'Puzzles';

  const load = (like?: { theme: string; than: Puzzle }) => {
    // A pattern chosen for you in training is taught before it is first tested.
    if (theme && !like && unseen(theme)) return go(`/puzzles/theme/${theme}`, true);
    setError('');
    setShown(null);
    setOffer('');
    setEnded(null);
    const set = theme ? setOf(theme) : null;
    // Finished: shown once, then forgotten.
    if (theme && set && set.results.length >= set.of) {
      void forgetSet(store, theme);
      return setEnded(set);
    }
    const kept = !like && waiting && waiting.route === theme ? waiting : null;
    waiting = null;
    if (kept) return setShown({ puzzle: kept.puzzle, theme: kept.theme, set });
    (like ? easier(like.theme, like.than) : nextPuzzle(theme, (t) => go(`/puzzles/theme/${t}/first`, true), set))
      .then((puzzle) => puzzle && setShown({ puzzle, theme: like?.theme ?? theme, set }), (e: Error) => setError(e.message));
  };
  useEffect(() => load(), [theme]);

  if (ended && theme) {
    return <SetEnd theme={theme} set={ended} onBack={() => toPuzzles()}
      onMore={(harder) => { void keepSet(store, theme, newSet(store.data.profile, theme, dayKey(), harder)); load(); }} />;
  }
  if (!shown) {
    return (
      <PuzzleShell title={title} onBack={() => toPuzzles()} board={<Board fen="8/8/8/8/8/8/8/8 w - - 0 1" orientation="white" />}
        head={<strong>{error ? 'No puzzle yet' : 'Finding your next puzzle'}</strong>} say={error && <p>{error}</p>} card={<ScoreCard />}
        actions={error ? <Button variant="primary" onClick={() => load()}>Try again</Button> : null} />
    );
  }
  const { puzzle } = shown;
  const step = store.data.profile.plan?.steps.find((x) => x.kind === 'puzzles');
  // Not worked out afresh once a puzzle is recorded: the plan has moved by then, and a new set is sized by it.
  const set = theme ? keptSet(store.data.profile, theme) ?? shown.set : null;
  /** Every puzzle of the set has been recorded: what comes next is its end page. */
  const full = !!set && set.results.length >= set.of;
  if (again) {
    const toNew = () => { waiting = null; setAgain(null); };
    return (
      <PuzzleSolver key={`last:${again.id}`} puzzle={again} done title="Last puzzle" onBack={toNew}
        onResult={() => {}} onNext={toNew} nextLabel="Back to your puzzle" nextShort="Back" />
    );
  }
  return (
    <PuzzleSolver
      key={puzzle.id} puzzle={puzzle} runs focusTheme={shown.theme} title={title} onBack={() => toPuzzles()}
      sub={set ? `${shown.set!.results.length + 1} of ${set.of}` : step && step.done < step.target ? `Today: ${step.done} of ${step.target}` : undefined}
      onResult={(r) => {
        const ok = firstTry(r);
        void recordPuzzle(store, puzzle, { ok, ms: r.ms, mode: shown.theme ? 'theme' : 'train' });
        if (theme) {
          const now = keptSet(store.data.profile, theme) ?? shown.set!;
          void keepSet(store, theme, { ...now, results: [...now.results, ok] });
        }
        const main = shown.theme ?? mainTheme(puzzle.themes);
        if (ok || !main) return;
        missed[main] = (missed[main] ?? 0) + 1;
        if (missed[main]! >= 2 && !offered.has(main)) setOffer(main);
      }}
      offer={offer ? {
        text: `Two misses on ${themeLabel(offer).toLowerCase()} today. See the short lesson.`,
        onClick: () => { offered.add(offer); go(`/puzzles/theme/${offer}/short`); },
      } : undefined}
      onSolved={(clean) => { done = puzzle; void recordSolved(store, puzzle.id, clean); }}
      onSimilar={full ? undefined : (t) => { done = puzzle; load({ theme: t, than: puzzle }); }}
      onLast={done && done.id !== puzzle.id ? () => { waiting = { puzzle, theme: shown.theme, route: theme }; setAgain(done); } : undefined}
      // In a set the plan is moved on from its end page, not in the middle of it.
      onNext={() => { done = puzzle; if (!set && plan.complete) plan.next(); else load(); }}
      nextLabel={set ? (full ? 'See results' : undefined) : plan.complete ? 'Continue plan' : undefined}
      doneActions={!set && plan.complete ? <Button onClick={() => { done = puzzle; load(); }}>One more</Button> : null}
    />
  );
}
