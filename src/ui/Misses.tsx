import type { Puzzle } from '../core/types';
import { PuzzleSolver } from './PuzzleSolver';

/** The misses of a run, as buttons that open each one with its full explanation. */
export function MissList({ missed, onOpen }: { missed: Puzzle[]; onOpen: (p: Puzzle) => void }) {
  if (!missed.length) return null;
  return (
    <div class="misses">
      <span>Go over</span>
      {missed.map((p, i) => <button type="button" key={p.id} onClick={() => onOpen(p)}>{`Miss ${i + 1}, ${p.rating}`}</button>)}
    </div>
  );
}

export const MissView = ({ puzzle, onDone }: { puzzle: Puzzle; onDone: () => void }) => (
  <PuzzleSolver puzzle={puzzle} study title="Your miss" onBack={onDone} onNext={onDone} nextLabel="Done" onResult={() => {}} />
);
