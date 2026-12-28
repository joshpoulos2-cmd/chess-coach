import { Chess, type Square } from 'chess.js';
import { useState } from 'preact/hooks';
import { store } from '../app';
import { tryMove, uciOf } from '../core/chess';
import { pause, stepsDone, unpause } from '../core/paused';
import { play } from '../core/sound';
import { Board } from '../ui/Board';
import { BoardScreen, Button, Feedback } from '../ui/common';

interface Step { title: string; text: string; fen: string; accept: (uci: string, san: string) => boolean; show: string; done: string }
const to = (sq: string) => (u: string) => u.slice(2, 4) === sq;

export const PRIMER: Step[] = [
  { title: 'The rook', text: 'Rooks move in straight lines. Take the black pawn.', fen: '7k/8/8/3p4/8/8/8/K2R4 w - - 0 1', accept: to('d5'), show: 'd1d5', done: 'Any distance, up, down or sideways, until something is in the way.' },
  { title: 'The bishop', text: 'Bishops move diagonally. Take the pawn.', fen: '7k/8/8/6p1/8/8/8/K1B5 w - - 0 1', accept: to('g5'), show: 'c1g5', done: 'A bishop stays on one colour for the whole game.' },
  { title: 'The queen', text: 'The queen moves like a rook or a bishop. Take the pawn.', fen: '7k/8/8/7p/8/8/8/K2Q4 w - - 0 1', accept: to('h5'), show: 'd1h5', done: 'The most powerful piece. Look after it.' },
  { title: 'The knight', text: 'Knights move in an L shape and jump over pieces. Take the pawn.', fen: '7k/8/8/8/8/2p5/PP6/KN6 w - - 0 1', accept: to('c3'), show: 'b1c3', done: 'Two squares one way, then one to the side.' },
  { title: 'The king', text: 'The king moves one square in any direction. Step forward.', fen: '7k/8/8/8/8/8/8/4K3 w - - 0 1', accept: () => true, show: 'e1e2', done: 'You may never move your king onto an attacked square.' },
  { title: 'The pawn', text: 'Pawns move forward. On its first move a pawn may go two squares. Try it.', fen: '7k/8/8/8/8/8/4P3/K7 w - - 0 1', accept: to('e4'), show: 'e2e4', done: 'Pawns never move backwards.' },
  { title: 'Pawn captures', text: 'Pawns capture one square diagonally. Take the knight.', fen: '7k/8/8/3n4/4P3/8/8/K7 w - - 0 1', accept: to('d5'), show: 'e4d5', done: 'They cannot capture straight ahead.' },
  { title: 'Castling', text: 'Move the king two squares towards the rook.', fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1', accept: (_, san) => san.startsWith('O-O'), show: 'e1g1', done: 'The rook jumps over. Only if neither has moved and the king passes no attacked square.' },
  { title: 'Promotion', text: 'Push the pawn to the last rank and choose a piece.', fen: '7k/P7/8/8/8/8/8/K7 w - - 0 1', accept: (u) => u.length === 5, show: 'a7a8', done: 'A pawn that reaches the end becomes a queen, rook, bishop or knight.' },
  { title: 'En passant', text: 'The black pawn just moved two squares past yours. Capture it as if it moved one.', fen: '7k/8/8/3pP3/8/8/8/K7 w - d6 0 1', accept: to('d6'), show: 'e5d6', done: 'This is only allowed on the very next move.' },
  { title: 'Check', text: 'Your king is attacked. You must get out of check.', fen: '4r2k/8/8/8/8/8/3P4/4K3 w - - 0 1', accept: () => true, show: 'e1f1', done: 'Move, block or capture. If none work, it is checkmate.' },
];

export function Primer({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  // Back to the page reached, if it was left part way.
  const [i, setI] = useState(() => stepsDone(store.data.profile, 'primer', PRIMER.length - 1));
  const [after, setAfter] = useState<{ fen: string; last: [string, string] } | null>(null);
  const [miss, setMiss] = useState(0);
  const step = PRIMER[i]!;

  const onMove = (uci: string) => {
    const c = new Chess(step.fen);
    const m = tryMove(c, uci);
    if (m && step.accept(uciOf(m), m.san)) {
      play('success');
      setAfter({ fen: c.fen(), last: [m.from, m.to] });
    } else {
      play('fail');
      setMiss((n) => n + 1);
    }
  };
  const done = () => {
    void unpause(store, 'primer');
    onDone();
  };
  const next = () => {
    if (i + 1 >= PRIMER.length) return done();
    if (i + 1 > stepsDone(store.data.profile, 'primer', PRIMER.length - 1)) void pause(store, 'primer', { fen: '', moves: [], n: i + 1 });
    setI(i + 1);
    setAfter(null);
    setMiss(0);
  };
  const piece = new Chess(step.fen).get(step.show.slice(0, 2) as Square);
  return (
    <BoardScreen turn={after || !piece ? undefined : 'white'} title={step.title} sub={`${i + 1} of ${PRIMER.length}`} onBack={i ? () => { setI(i - 1); setAfter(null); setMiss(0); } : onBack}
      right={<Button variant="ghost" onClick={done}>Skip</Button>}
      board={<Board scene={i} sync={miss} fen={after?.fen ?? step.fen} lastMove={after?.last} orientation="white"
        movable={after || !piece ? false : 'white'} onMove={onMove}
        arrows={after ? [] : [{ from: step.show.slice(0, 2), to: step.show.slice(2, 4) }]} />}
      panel={after ? <Feedback tone="good" title="Yes">{step.done}</Feedback>
        : <Feedback tone={miss ? 'warn' : 'info'} title={miss ? 'Follow the arrow' : undefined}>{step.text}</Feedback>}
      actions={after ? <Button variant="primary" onClick={next}>{i + 1 >= PRIMER.length ? 'Continue' : 'Next'}</Button> : null} />
  );
}
