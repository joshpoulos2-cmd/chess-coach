import type { Pattern } from '#patterns';
import { useEffect, useRef, useState } from 'preact/hooks';
import { parseUci, sanOf, tryMove } from '../core/chess';
import { mateIn, tryPattern } from '../core/patterns';
import { play } from '../core/sound';
import { Chess } from 'chess.js';
import type { Attempt } from '../core/srs';
import type { Color } from '../core/types';
import { Board } from './Board';
import { BoardScreen, Button, Feedback } from './common';
import { Spoken } from './Speak';
import { turnIn } from './TurnChip';

interface Props {
  pattern: Pattern; title: string; sub?: string; onBack: () => void;
  /** Once, when solved. */
  onResult: (a: Attempt) => void;
  onNext: () => void; nextLabel?: string;
}

/** Deliver the mate from memory. The name is kept back until you have found it. */
export function PatternSolve({ pattern, title, sub, onBack, onResult, onNext, nextLabel = 'Next' }: Props) {
  const color: Color = pattern.fen.split(' ')[1] === 'w' ? 'white' : 'black';
  const [at, setAt] = useState<{ fen: string; ply: number; last: [string, string] | null }>({ fen: pattern.fen, ply: 0, last: null });
  const [misses, setMisses] = useState(0);
  const [hint, setHint] = useState(false);
  const [solved, setSolved] = useState(false);
  const started = useRef(Date.now());
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onMove = (uci: string) => {
    const r = tryPattern(pattern, at.fen, at.ply, uci);
    if (!r) {
      play('fail');
      setMisses((n) => n + 1);
      return;
    }
    setAt({ fen: r.fen, ply: r.ply, last: [r.from, r.to] });
    if (r.solved) {
      play('success');
      setSolved(true);
      onResult({ wrong: misses > 0, hint, ms: Date.now() - started.current, moves: mateIn(pattern) });
      return;
    }
    play('move');
    timer.current = window.setTimeout(() => {
      const c = new Chess(r.fen);
      const m = tryMove(c, pattern.line[r.ply]!);
      if (!m) return;
      play(m.captured ? 'capture' : 'move');
      setAt({ fen: c.fen(), ply: r.ply + 1, last: [m.from, m.to] });
    }, 250);
  };

  const myTurn = !solved && at.ply % 2 === 0;
  const answer = myTurn ? parseUci(pattern.line[at.ply]!) : null;
  const arrows = !answer ? []
    : misses >= 2 ? [{ from: answer.from, to: answer.to }]
    : hint ? [{ from: answer.from, color: 'blue' as const }] : [];
  const n = mateIn(pattern);
  const goal = n === 1 ? 'Give mate in one move.' : `Force mate in ${n} moves.`;

  return (
    <BoardScreen title={title} sub={sub} onBack={onBack} turn={solved ? undefined : turnIn(at.fen)}
      board={<Board sync={misses} fen={at.fen} lastMove={at.last} orientation={color} movable={myTurn ? color : false} onMove={onMove} arrows={arrows} />}
      panel={solved
        ? <><Feedback tone="good" title={pattern.name}>{pattern.why}</Feedback><Spoken text={`${pattern.name}. ${pattern.why}`} /></>
        : misses >= 2 && answer ? <Feedback tone="bad" title={`Play ${sanOf(at.fen, pattern.line[at.ply]!)}`}>{pattern.idea}</Feedback>
        : misses > 0 ? <Feedback tone="bad" title="Not that one">{goal}</Feedback>
        : <Feedback>{at.ply ? 'Now finish it.' : goal}</Feedback>}
      actions={solved
        ? <Button variant="primary" onClick={onNext}>{nextLabel}</Button>
        : <Button icon="hint" onClick={() => setHint(true)} disabled={hint || misses >= 2}>Hint</Button>} />
  );
}
