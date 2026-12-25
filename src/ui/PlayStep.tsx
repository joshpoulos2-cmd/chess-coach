import { Chess } from 'chess.js';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Step } from '#lessons';
import { tryMove } from '../core/chess';
import { getEngine } from '../core/engine';
import { play } from '../core/sound';
import { Board } from './Board';
import { Throwaway, type Shown } from './Throwaway';
import { BoardScreen, Button, Feedback } from './common';
import { SpeakButton, Spoken } from './Speak';
import { Terms } from './Terms';

interface Props {
  step: Extract<Step, { k: 'play' }>; title: string; sub: string; onBack: () => void; onNext: () => void;
  /** Your own move budget: a win must come within it, a draw is safe once you survive it. */
  maxMoves?: number;
  before?: string[];
  /** A hint shown on request. */
  tip?: string;
  /** Once per attempt. abandoned = restarted before it ended. */
  onResult?: (ok: boolean, moves: number, abandoned: boolean) => void;
  /** After a failed attempt, find and show the move that threw the result away. */
  explain?: boolean;
  /** Replaces the lesson's buttons once an attempt ends. */
  finished?: (ok: boolean, retry: () => void) => ComponentChildren;
  /** Puts the board, feedback and buttons in another screen's frame. */
  layout?: (parts: { board: ComponentChildren; panel: ComponentChildren; actions: ComponentChildren }) => preact.JSX.Element;
}
const HOLD_MOVES = 30;

/** Play a position out against the full strength engine. */
export function PlayStep({ step, title, sub, onBack, onNext, maxMoves, tip, onResult, finished, explain, before, layout }: Props) {
  const hold = maxMoves ?? HOLD_MOVES;
  const [tipOpen, setTipOpen] = useState(false);
  const me = step.fen.split(' ')[1] as 'w' | 'b';
  const color = me === 'w' ? 'white' : 'black';
  const chess = useRef(new Chess(step.fen));
  const count = useRef(0);
  const [view, setView] = useState<{ fen: string; last: [string, string] | null }>({ fen: step.fen, last: null });
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState('');
  const played = useRef<string[]>([]);
  const [shown, setShown] = useState<Shown | null>(null);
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

  const finish = (r: { ok: boolean; text: string }) => {
    setResult(r);
    play(r.ok ? 'success' : 'fail');
    onResult?.(r.ok, count.current, false);
  };

  const after = (from: string, to: string, captured: boolean) => {
    play(captured ? 'capture' : 'move');
    setView({ fen: chess.current.fen(), last: [from, to] });
    const r = judge();
    if (r) finish(r);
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
      if (m) played.current.push(a.best);
      if (!m || after(m.from, m.to, !!m.captured)) return;
      if (step.goal === 'draw' && count.current >= hold) {
        const e = await engine.analyse(chess.current.fen(), { movetime: 800, signal });
        const mine = me === 'w' ? e.cp : -e.cp;
        const holds = mine >= -250;
        finish({ ok: holds, text: holds ? `${hold} moves and still holding. That is a draw.` : 'The position can no longer be held.' });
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
    played.current.push(uci);
    if (after(m.from, m.to, !!m.captured)) return;
    if (step.goal === 'win' && maxMoves && count.current >= maxMoves)
      finish({ ok: false, text: `That took more than ${maxMoves} moves. Try again and head straight for the plan.` });
    else void reply();
  };

  const retry = () => {
    if (!result && count.current) onResult?.(false, count.current, true);
    abort.current.abort();
    abort.current = new AbortController();
    chess.current = new Chess(step.fen);
    count.current = 0;
    played.current = [];
    setShown(null);
    setResult(null);
    setError('');
    setView({ fen: step.fen, last: null });
  };

  const parts = {
    board: <Board fen={shown?.fen ?? view.fen} lastMove={shown ? null : view.last} arrows={shown?.arrows ?? []} orientation={color}
        movable={result || thinking || error ? false : color} onMove={onMove} />,
    panel: <>
        <Spoken text={result ? result.text : (tipOpen ? tip : undefined) ?? step.text} />
        {result ? <Feedback tone={result.ok ? 'good' : 'bad'} title={result.ok ? 'Goal reached' : 'Try again'}>
          {result.text}{result.ok && maxMoves ? ` ${count.current} ${count.current === 1 ? 'move' : 'moves'}.` : ''}
          {explain && !result.ok && <Throwaway start={step.fen} moves={played.current} goal={step.goal} show={setShown} />}
        </Feedback> :
        error ? <Feedback tone="warn" title="Engine problem">{error}</Feedback> :
        <Feedback title={thinking ? 'Thinking' : step.goal === 'win' ? 'Win this' : 'Hold the draw'}>
          <Terms key={String(tipOpen)} text={(tipOpen ? tip : undefined) ?? step.text} before={before} /> {(maxMoves || step.goal === 'draw') && `Moves: ${count.current} of ${hold}.`}
        </Feedback>}
      </>,
    actions:
        result && finished ? finished(result.ok, retry)
          : result?.ok ? <Button variant="primary" onClick={onNext}>Continue</Button> : <>
            <Button icon="refresh" onClick={retry}>Restart</Button>
            {error && <Button onClick={() => void reply()}>Retry engine</Button>}
            {tip && !result && <Button icon="hint" onClick={() => setTipOpen(!tipOpen)}>{tipOpen ? 'Goal' : 'Tip'}</Button>}
            {(!finished || layout) && <Button variant="ghost" onClick={onNext}>Skip</Button>}
          </>,
  };
  return layout ? layout(parts) : <BoardScreen title={title} sub={sub} onBack={onBack} right={<SpeakButton />} {...parts} />;
}
