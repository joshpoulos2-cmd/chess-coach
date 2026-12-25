import { useEffect, useState } from 'preact/hooks';
import { store, useStore } from '../app';
import { PLACEMENT_K } from '../core/elo';
import { fetchPuzzle } from '../core/puzzleData';
import { recordPuzzle, seenPuzzles } from '../core/record';
import type { Puzzle } from '../core/types';
import { BoardScreen, Button, Feedback, Loading } from '../ui/common';
import { PuzzleSolver } from '../ui/PuzzleSolver';

/** Ten puzzles that move quickly towards the right rating. */
export function Placement({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const elo = useStore().data.profile.elo.puzzle;
  const [n, setN] = useState(0);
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
    if (n + 1 >= PLACEMENT_K.length) return onDone();
    setN(n + 1);
    load();
  };

  if (!puzzle) {
    return (
      <BoardScreen title="Placement" onBack={onBack} board={<div class="board" />}
        panel={error ? <Feedback tone="warn" title="Puzzles unavailable">{error}</Feedback> : <Loading />}
        actions={error ? <><Button onClick={load}>Try again</Button><Button variant="primary" onClick={onDone}>Skip placement</Button></> : null} />
    );
  }
  return (
    <PuzzleSolver key={puzzle.id} puzzle={puzzle} strict revealTheme={false}
      title={`Puzzle ${n + 1} of ${PLACEMENT_K.length}`} sub={`Estimate ${elo}`} onBack={onBack}
      right={<Button variant="ghost" onClick={onDone}>Skip test</Button>}
      onResult={(r) => void recordPuzzle(store, puzzle, { ok: !r.wrong, ms: r.ms, mode: 'placement', placementIndex: n })}
      onNext={next} />
  );
}
