import type { PieceSymbol } from 'chess.js';
import { useState } from 'preact/hooks';
import { store } from '../../app';
import { loadEvals, puzzleNear, solvingFen } from '../../core/positions';
import { play } from '../../core/sound';
import { boardFen, pieceMap, rebuildScore, trimPieces } from '../../core/memory';
import { pick } from '../../core/vision';
import { Board } from '../../ui/Board';
import { BoardScreen, Button, Feedback } from '../../ui/common';
import { pieceUrl } from '../../ui/piece';
import { leave, Series, type ItemProps } from '../../ui/Round';
import { SquarePicker } from '../../ui/SquarePicker';
import { useCountdown } from '../../ui/useCountdown';

const PIECES = [3, 4, 5, 6, 7, 8, 10, 12];
const PALETTE = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'];
const WORD: Record<PieceSymbol, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

interface Item { pieces: Record<string, string>; from: string }

async function load(level: number): Promise<Item[]> {
  const n = PIECES[level - 1]!;
  const real = (await loadEvals()).map((r) => r[0]);
  const seen = new Set<string>();
  for (let i = 0; i < 12; i++) real.push(solvingFen(await puzzleNear(store.data.profile.elo.puzzle, seen)));
  const exact = real.filter((f) => Object.keys(pieceMap(f)).length === n);
  const out: Item[] = [];
  while (out.length < 3) {
    if (exact.length > 3) out.push({ pieces: pieceMap(exact.splice(Math.floor(Math.random() * exact.length), 1)[0]!), from: 'From a real game' });
    else {
      const full = pieceMap(pick(real.filter((f) => Object.keys(pieceMap(f)).length >= n)));
      out.push({ pieces: trimPieces(full, n), from: 'Some pieces from a real game' });
    }
  }
  return out;
}

function Item({ item, level, title, sub, onScore, onNext, nextLabel }: ItemProps<Item>) {
  const count = Object.keys(item.pieces).length;
  const [phase, setPhase] = useState<'look' | 'build' | 'result'>('look');
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [hand, setHand] = useState('wK');
  const left = useCountdown(4 + level, phase === 'look', () => setPhase('build'));
  const score = rebuildScore(item.pieces, placed);
  // Once shown, the true position; your misses are marked.
  const marks: Record<string, string> = {};
  if (phase === 'result') {
    for (const [s, p] of Object.entries(item.pieces)) marks[s] = placed[s] === p ? 'right' : 'wrong';
    for (const s of Object.keys(placed)) if (!item.pieces[s]) marks[s] = 'wrong';
  }

  const tap = (square: string) => {
    if (phase !== 'build') return;
    const next = { ...placed };
    if (next[square] === hand) delete next[square];
    else next[square] = hand;
    setPlaced(next);
    play('tick');
  };
  const check = () => {
    setPhase('result');
    play(score.right === count && !score.extra ? 'success' : 'fail');
    onScore(score.right, count + score.extra);
  };

  return (
    <BoardScreen
      title={title} sub={sub} onBack={leave} right={phase === 'look' ? `0:${String(left).padStart(2, '0')}` : undefined}
      board={
        <Board fen={boardFen(phase === 'build' ? placed : item.pieces)} orientation="white">
          <SquarePicker orientation="white" marks={marks} onPick={phase === 'build' ? tap : undefined} />
        </Board>
      }
      panel={phase === 'look'
        ? <Feedback title={`Memorise these ${count} pieces`}>Look for groups: a castled king, a pawn chain, a battery.<span class="source">{item.from}</span></Feedback>
        : phase === 'build' ? <>
          <div class="palette" role="group" aria-label="Pieces">
            {PALETTE.map((p) => (
              <button type="button" key={p} class={p === hand ? 'on' : ''} aria-pressed={p === hand}
                aria-label={`${p[0] === 'w' ? 'White' : 'Black'} ${WORD[p[1]!.toLowerCase() as PieceSymbol]}`} onClick={() => setHand(p)}>
                <img src={pieceUrl(p)} alt="" />
              </button>
            ))}
          </div>
          <p class="muted center">{Object.keys(placed).length} of {count} placed. Tap again to remove.</p>
        </> : (
          <Feedback tone={score.right === count && !score.extra ? 'good' : 'bad'} title={`${score.right} of ${count} in place`}>
            This is the real position. Green you had, red you missed or added{score.extra ? ` (${score.extra} extra)` : ''}.
          </Feedback>
        )}
      actions={phase === 'look' ? <Button variant="primary" onClick={() => setPhase('build')}>Ready</Button>
        : phase === 'build' ? <Button variant="primary" onClick={check}>Check</Button>
          : <Button variant="primary" onClick={onNext}>{nextLabel}</Button>}
    />
  );
}

export const MemoryTrainer = () => (
  <Series id="memory" load={load} Item={Item} about="Look at a position for a few seconds, then set it up again from memory. Three positions." />
);
