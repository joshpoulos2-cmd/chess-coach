import { useEffect, useState } from 'preact/hooks';
import { store, useStore } from '../app';
import { pause, stepsDone } from '../core/paused';
import { puzzleText } from '../core/rating';
import { fetchPuzzle } from '../core/puzzleData';
import { recordPuzzle, seenPuzzles } from '../core/record';
import type { Puzzle } from '../core/types';
import { BoardScreen, Button, Feedback, Loading } from '../ui/common';
import { PuzzleSolver } from '../ui/PuzzleSolver';

export const COUNT = 10;
export const PLACEMENT = 'placement';

/** Ten puzzles that move quickly towards the right rating. `finished` is false when you stop early. */
export function Placement({ onDone, onBack }: { onDone: (finished: boolean) => void; onBack: () => void }) {
  const { profile } = useStore().data;
  const stop = () => onDone(false);
  // Puzzles answered before the app was left. All ten answered never reaches here: see Onboarding.
  const [n, setN] = useState(() => stepsDone(store.data.profile, PLACEMENT, COUNT - 1));
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    setPuzzle(null);
    fetchPuzzle({ target: store.data.profile.elo.puzzle, seen: seenPuzzles(store.data.log) })
      .then(setPuzzle, (e: Error) => setError(e.message));
  };
  useEffect(load, []);

  const next = () => {
    if (n + 1 >= COUNT) return onDone(true);
    setN(n + 1);
    load();
  };

  if (!puzzle) {
    return (
      <BoardScreen title="Placement" onBack={onBack} board={<div class="board" />}
        panel={error ? <Feedback tone="warn" title="Puzzles unavailable">{error}</Feedback> : <Loading />}
        actions={error ? <><Button onClick={load}>Try again</Button><Button variant="primary" onClick={stop}>Skip placement</Button></> : null} />
    );
  }
  return (
    <PuzzleSolver key={puzzle.id} puzzle={puzzle} strict revealTheme={false}
      title={`Puzzle ${n + 1} of ${COUNT}`} sub={`Estimate ${puzzleText(profile)}`} onBack={onBack}
      right={<Button variant="ghost" onClick={stop}>Skip test</Button>}
      onResult={(r) => {
        void recordPuzzle(store, puzzle, { ok: !r.wrong, ms: r.ms, mode: 'placement' });
        void pause(store, PLACEMENT, { fen: '', moves: [], n: n + 1 });
      }}
      onNext={next} />
  );
}
