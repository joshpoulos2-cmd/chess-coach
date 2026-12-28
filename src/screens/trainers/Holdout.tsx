import { Chess } from 'chess.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { go, store } from '../../app';
import { botMove } from '../../core/bot';
import { sanOf, tryMove, uciOf } from '../../core/chess';
import { getEngine, type Analysis } from '../../core/engine';
import { explain } from '../../core/explain';
import { CONVERT_RANGE, DEFEND_RANGE, holdouts, loadEvals, type Holdout } from '../../core/positions';
import { analyseLink } from '../../core/position';
import { terminalEval, winDrop } from '../../core/review';
import { play } from '../../core/sound';
import { HOLDOUT_MOVES, holdoutVerdict, recordRound, type HoldoutMode } from '../../core/trainers';
import { Board, type Arrow } from '../../ui/Board';
import { turnIn } from '../../ui/TurnChip';
import { BoardScreen, Button, Feedback, Loading } from '../../ui/common';
import { evalText } from '../../ui/EvalBar';
import { leave, Record, useTrainer } from '../../ui/Round';

/** Opponent strength by level; 0 is full strength. */
const ELO: Record<HoldoutMode, number[]> = { convert: [1000, 1400, 1600, 1900, 0], defend: [1000, 1300, 1600, 1900, 0] };
const ABOUT: Record<HoldoutMode, string> = {
  convert: `You start well ahead, in your own games where possible. Make ${HOLDOUT_MOVES} moves, or mate, without letting the lead slip. Trade pieces, keep your king safe, check what your opponent threatens.`,
  defend: `You start behind, in your own games where possible. Make ${HOLDOUT_MOVES} moves without getting much worse. Stay calm, guard what is attacked and look for counterplay.`,
};

interface Shown { fen: string; last: [string, string] | null }
interface Note { tone: 'info' | 'good' | 'bad' | 'warn'; title: string; text: string; arrows?: Arrow[] }

export function HoldoutTrainer({ mode }: { mode: HoldoutMode }) {
  const { def, level } = useTrainer(mode);
  const [phase, setPhase] = useState<'intro' | 'loading' | 'move' | 'thinking' | 'over'>('intro');
  const [pos, setPos] = useState<Holdout | null>(null);
  const [view, setView] = useState<Shown>({ fen: '8/8/8/8/8/8/8/8 w - - 0 1', last: null });
  const [note, setNote] = useState<Note | null>(null);
  const [value, setValue] = useState(0);
  const run = useRef({ moves: 0, level: 1, recorded: false, chess: new Chess(), history: [] as string[] });
  const abort = useRef(new AbortController());
  const before = useRef<Promise<Analysis> | null>(null);
  useEffect(() => () => abort.current.abort(), []);

  const look = (fen: string) => getEngine().analyse(fen, { movetime: 600, signal: abort.current.signal });
  const failed = (e: Error) => {
    if (e.name === 'AbortError') return;
    setNote({ tone: 'warn', title: 'Something went wrong', text: e.message });
    setPhase('over');
  };
  const prepare = (fen: string) => {
    before.current = look(fen);
    before.current.catch(() => {});
  };

  const begin = (p: Holdout) => {
    abort.current.abort();
    abort.current = new AbortController();
    run.current = { ...run.current, moves: 0, chess: new Chess(p.fen), history: [] };
    setPos(p);
    setValue(p.cp);
    setView({ fen: p.fen, last: null });
    setNote(null);
    setPhase('move');
    prepare(p.fen);
  };
  const start = () => {
    setPhase('loading');
    run.current.level = level;
    run.current.recorded = false;
    loadEvals().then((rows) => {
      const found = holdouts(store.data, rows, (mode === 'convert' ? CONVERT_RANGE : DEFEND_RANGE)[level - 1]!);
      if (!found) throw new Error('No suitable position was found.');
      begin(found);
    }).catch(failed);
  };

  const end = (won: boolean, title: string, text: string, arrows?: Arrow[]) => {
    // Only the first go at a position counts.
    if (!run.current.recorded) {
      run.current.recorded = true;
      void recordRound(store, mode, Number(won), 1);
    }
    play(won ? 'success' : 'fail');
    setNote({ tone: won ? 'good' : 'bad', title, text, ...(arrows ? { arrows } : {}) });
    setPhase('over');
  };

  const onMove = async (uci: string) => {
    const r = run.current;
    const fen = r.chess.fen();
    const m = tryMove(r.chess, uci);
    if (!m) return;
    r.moves++;
    const played = uciOf(m);
    const side = pos!.side;
    const sign = side === 'w' ? 1 : -1;
    play(m.captured ? 'capture' : 'move');
    setView({ fen: r.chess.fen(), last: [m.from, m.to] });
    setNote(null);
    setPhase('thinking');
    try {
      const signal = abort.current.signal;
      const was = await before.current!;
      const after: Analysis = terminalEval(r.chess.fen())
        ? { ...terminalEval(r.chess.fen())!, best: '', lines: [] } : await look(r.chess.fen());
      if (r.chess.isCheckmate()) return end(true, 'Checkmate', `${m.san} mates. Finished.`);
      if (r.chess.isDraw()) {
        return mode === 'defend' ? end(true, 'Draw held', 'A draw from a worse position is a good result.')
          : end(false, 'Only a draw', `${m.san} ends the game as a draw. Keep the other king a legal move until you can mate.`, [arrow(was.best, 'green')]);
      }
      const now = after.cp * sign;
      setValue(now);
      const verdict = holdoutVerdict(mode, pos!.cp, now, r.moves);
      const best = sanOf(fen, was.best);
      const slip = played !== was.best && winDrop(was, after, side) >= 8;
      const why = () => explain({ fen, played, before: was, after, bestPv: was.lines[0]?.pv ?? [was.best], replyPv: after.lines[0]?.pv ?? [] }).text;
      if (verdict === 'lost') {
        // Back to the position before the move, with both moves drawn on it.
        setView({ fen, last: null });
        return end(false, mode === 'convert' ? 'The lead slipped' : 'It got too bad',
          slip ? `${why()} Green was stronger, red is what you played.` : `The position drifted to ${evalText({ cp: after.cp * sign, mate: after.mate && after.mate * sign })}. ${best} was the engine's move here.`,
          [arrow(was.best, 'green'), ...(played !== was.best ? [arrow(played, 'red' as const)] : [])]);
      }
      if (verdict === 'won') return end(true, mode === 'convert' ? 'Lead kept' : 'Held', `${HOLDOUT_MOVES} moves played and the position is ${evalText({ cp: now, mate: after.mate && after.mate * sign })} for you.`);

      const elo = ELO[mode][r.level - 1]!;
      const reply = elo ? await botMove(getEngine(), r.chess.fen(), elo, signal, 500) : after.best;
      const their = tryMove(r.chess, reply);
      if (!their) throw new Error('The engine had no reply.');
      play(their.captured ? 'capture' : 'move');
      setView({ fen: r.chess.fen(), last: [their.from, their.to] });
      if (r.chess.isCheckmate()) return end(false, 'You were mated', `${their.san} is mate. Look for your opponent's checks before every move.`);
      if (r.chess.isDraw()) return mode === 'defend' ? end(true, 'Draw held', 'A draw from a worse position is a good result.') : end(false, 'Only a draw', 'The game ended as a draw.');
      setNote(slip ? { tone: 'warn', title: `${m.san} let something go`, text: why() }
        : { tone: 'good', title: `${m.san} keeps you on track`, text: `${their.san} was the reply.` });
      setPhase('move');
      prepare(r.chess.fen());
    } catch (e) {
      failed(e as Error);
    }
  };

  const color = pos?.side === 'b' ? 'black' : 'white';
  const running = phase === 'move' || phase === 'thinking';
  return (
    <BoardScreen
      title={def.title} onBack={leave} turn={running ? turnIn(view.fen) : undefined}
      sub={pos && phase !== 'intro' ? `Move ${Math.min(HOLDOUT_MOVES, run.current.moves + (running ? 1 : 0))} of ${HOLDOUT_MOVES} · Level ${run.current.level}` : undefined}
      right={pos && phase !== 'intro' ? (Math.abs(value) >= 9000 ? 'Mate' : evalText({ cp: value, mate: null })) : undefined}
      board={<Board fen={view.fen} lastMove={view.last} orientation={color} arrows={note?.arrows}
        movable={phase === 'move' ? color : false} onMove={(u) => void onMove(u)} />}
      panel={
        phase === 'intro' ? <><Feedback title={def.sub}>{ABOUT[mode]}</Feedback><Record id={mode} pick holdout /></>
          : phase === 'loading' ? <Loading text="Finding a position" />
            : phase === 'thinking' ? <Feedback title="Thinking">Checking your move.</Feedback>
              : note ? <><Feedback tone={note.tone} title={note.title}>{note.text}</Feedback>{phase === 'over' && <Record id={mode} holdout />}</>
                : <Feedback title={`You are ${mode === 'convert' ? 'ahead' : 'behind'} by the engine's count`}>
                  The number at the top is its value for you.{run.current.recorded && ' This go is practice and is not scored.'}<span class="source">{pos!.from}</span>
                </Feedback>
      }
      actions={
        phase === 'intro' ? <Button variant="primary" onClick={start}>Start</Button>
          : phase === 'over' ? <>
            {pos && <Button icon="search" label="Analyse" onClick={() => go(analyseLink(pos.fen))} />}
            {pos && <Button onClick={() => begin(pos)}>Same again</Button>}
            <Button variant="primary" onClick={start}>New position</Button>
          </> : null
      }
    />
  );
}

const arrow = (uci: string, color: 'green' | 'red'): Arrow => ({ from: uci.slice(0, 2), to: uci.slice(2, 4), color });
