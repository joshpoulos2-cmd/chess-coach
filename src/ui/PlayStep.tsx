import { Chess } from 'chess.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Step } from '#lessons';
import { tryMove } from '../core/chess';
import { getEngine } from '../core/engine';
import { play } from '../core/sound';
import { Board } from './Board';
import { BoardScreen, Button, Feedback } from './common';

interface Props { step: Extract<Step, { k: 'play' }>; title: string; sub: string; onBack: () => void; onNext: () => void }
const HOLD_MOVES = 30;

/** Play a position out against the full strength engine. */
export function PlayStep({ step, title, sub, onBack, onNext }: Props) {
  const me = step.fen.split(' ')[1] as 'w' | 'b';
  const color = me === 'w' ? 'white' : 'black';
  const chess = useRef(new Chess(step.fen));
  const count = useRef(0);
  const [view, setView] = useState<{ fen: string; last: [string, string] | null }>({ fen: step.fen, last: null });
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState('');
  const abort = useRef(new AbortController());
  useEffect(() => () => abort.current.abort(), []);

  const judge = (): { ok: boolean; text: string } | null => {
    const c = chess.current;
    if (c.isCheckmate()) {
      return c.turn() !== me ? { ok: true, text: 'Checkmate. Well done.' } : { ok: false, text: 'You were checkmated.' };
    }
    if (c.isDraw()) {
      const how = c.isStalemate() ? 'Stalemate' : c.isThreefoldRepetition() ? 'Repetition' : c.isInsufficientMaterial() ? 'Not enough material' : 'Fifty move rule';
      return step.goal === 'draw' ? { ok: true, text: `${how}. You held the draw.` } : { ok: false, text: `${how}. That is only a draw.` };
    }
    return null;
  };

  const after = (from: string, to: string, captured: boolean) => {
    play(captured ? 'capture' : 'move');
    setView({ fen: chess.current.fen(), last: [from, to] });
    const r = judge();
    if (r) { setResult(r); play(r.ok ? 'success' : 'fail'); }
    return r;
  };

  const reply = async () => {
    setThinking(true);
    setError('');
    try {
      const engine = getEngine();
      const signal = abort.current.signal;
      const a = await engine.analyse(chess.current.fen(), { movetime: 500, signal });
      const m = tryMove(chess.current, a.best);
      if (!m || after(m.from, m.to, !!m.captured)) return;
      if (step.goal === 'draw' && count.current >= HOLD_MOVES) {
        const e = await engine.analyse(chess.current.fen(), { movetime: 800, signal });
        const mine = me === 'w' ? e.cp : -e.cp;
        const holds = mine >= -150;
        setResult({ ok: holds, text: holds ? `${HOLD_MOVES} moves and still holding. That is a draw.` : 'The position can no longer be held.' });
      }
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError((e as Error).message);
    } finally {
      setThinking(false);
    }
  };

  const onMove = (uci: string) => {
    const m = tryMove(chess.current, uci);
    if (!m) return;
    count.current++;
    if (!after(m.from, m.to, !!m.captured)) void reply();
  };

  const retry = () => {
    abort.current.abort();
    abort.current = new AbortController();
    chess.current = new Chess(step.fen);
    count.current = 0;
    setResult(null);
    setError('');
    setView({ fen: step.fen, last: null });
  };

  return (
    <BoardScreen title={title} sub={sub} onBack={onBack}
      board={<Board fen={view.fen} lastMove={view.last} orientation={color}
        movable={result || thinking || error ? false : color} onMove={onMove} />}
      panel={
        result ? <Feedback tone={result.ok ? 'good' : 'bad'} title={result.ok ? 'Goal reached' : 'Try again'}>{result.text}</Feedback> :
        error ? <Feedback tone="warn" title="Engine problem">{error}</Feedback> :
        <Feedback title={thinking ? 'Thinking' : step.goal === 'win' ? 'Win this' : 'Hold the draw'}>
          {step.text} {step.goal === 'draw' && `Move ${count.current} of ${HOLD_MOVES}.`}
        </Feedback>
      }
      actions={
        result?.ok ? <Button variant="primary" onClick={onNext}>Continue</Button> : <>
          <Button icon="refresh" onClick={retry}>Restart</Button>
          {error && <Button onClick={() => void reply()}>Retry engine</Button>}
          <Button variant="ghost" onClick={onNext}>Skip</Button>
        </>
      } />
  );
}
