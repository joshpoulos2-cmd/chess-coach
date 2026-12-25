import { Chess } from 'chess.js';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { exchange, NAME, tryMove, VALUE } from '../core/chess';
import { PuzzleRun } from '../core/puzzle';
import { play } from '../core/sound';
import { themeLabel } from '../core/stats';
import type { Puzzle } from '../core/types';
import { Board, type Arrow } from './Board';
import { BoardScreen, Button, Feedback } from './common';

export const THEME_WHY: Record<string, string> = {
  fork: 'One piece attacked two targets, so only one could be saved.',
  pin: 'A piece could not move without giving up something bigger behind it.',
  skewer: 'The valuable piece had to move and left the one behind it.',
  hangingPiece: 'A piece had no defender. Always count attackers and defenders.',
  mateIn1: 'The king had no square, no block and no capture.',
  mateIn2: 'A forcing first move left only replies that allowed mate.',
  mateIn3: 'Each check removed options until none were left.',
  backRankMate: 'The king was shut in by its own pawns.',
  smotheredMate: 'The king was boxed in by its own pieces and a knight finished it.',
  discoveredAttack: 'Moving one piece opened the line of another.',
  doubleCheck: 'Two checks at once force the king to move.',
  deflection: 'A defender was forced away from its job.',
  attraction: 'A piece was drawn onto a square where it could be hit.',
  trappedPiece: 'A piece ran out of safe squares.',
  capturingDefender: 'Removing the guard left the target loose.',
  interference: 'A piece was placed to cut the link between defenders.',
  clearance: 'A square or line was cleared for a stronger follow up.',
  intermezzo: 'A stronger in-between threat came before the recapture.',
  quietMove: 'A calm move made a threat with no good answer.',
  defensiveMove: 'Stopping the threat first kept the position.',
  sacrifice: 'Material was given up for something worth more.',
  promotion: 'The pawn was worth a new queen.',
  advancedPawn: 'A far advanced pawn ties the defence down.',
  xRayAttack: 'A piece defended or attacked straight through another.',
  zugzwang: 'Every move available made things worse.',
  kingsideAttack: 'More attackers than defenders near the king.',
  exposedKing: 'A king without cover can be chased with checks.',
};

function whyWrong(fen: string, uci: string, expected: string): string {
  const probe = new Chess(fen);
  const m = tryMove(probe, uci);
  if (!m) return 'That move is not possible here.';
  const loss = exchange(probe, m.to) - (m.captured ? VALUE[m.captured] : 0);
  if (loss > 0) return `Your ${NAME[m.promotion ?? m.piece]} on ${m.to} can be taken and you come out behind.`;
  const best = tryMove(new Chess(fen), expected);
  if (best?.san.includes('+') && !m.san.includes('+')) return 'It lets the king rest. Look at your checks first.';
  if (best?.captured && !m.captured) return 'Check every capture before you decide.';
  return 'It gives your opponent time. Look for checks, captures and threats.';
}

export interface PuzzleResult { wrong: boolean; hint: boolean; ms: number; moves: number }

interface Props {
  puzzle: Puzzle;
  title: string;
  sub?: ComponentChildren;
  right?: ComponentChildren;
  onBack: () => void;
  /** Called once: at the first mistake or hint, or at a clean solve. */
  onResult: (r: PuzzleResult) => void;
  /** Review grading waits for the end, so a hint is not the same as a miss. */
  gradeAtEnd?: boolean;
  /** One attempt only, no help (rush and placement). */
  strict?: boolean;
  revealTheme?: boolean;
  /** Explain this theme first when the puzzle has several. */
  focusTheme?: string;
  doneActions?: ComponentChildren;
  onNext: () => void;
  nextLabel?: string;
}

type Status = 'waiting' | 'your' | 'good' | 'wrong' | 'solved' | 'showing';

export function PuzzleSolver(p: Props) {
  const run = useRef(new PuzzleRun(p.puzzle)).current;
  if (import.meta.env.DEV) Object.assign(window, { __run: run });
  const [view, setView] = useState<{ fen: string; last: [string, string] | null }>({ fen: p.puzzle.fen, last: null });
  const [status, setStatus] = useState<Status>('waiting');
  const [why, setWhy] = useState('');
  const [arrows, setArrows] = useState<Arrow[]>([]);
  const started = useRef(Date.now());
  const reported = useRef(false);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const moves = Math.max(1, Math.floor(p.puzzle.moves.length / 2));

  const report = () => {
    if (reported.current) return;
    reported.current = true;
    p.onResult({ wrong: run.failed, hint: run.usedHelp, ms: Date.now() - started.current, moves });
  };

  const show = () => setView({ fen: run.chess.fen(), last: run.last ? [run.last.from, run.last.to] : null });

  const opponent = (then: Status) => {
    const m = run.advance();
    if (m) play(m.captured ? 'capture' : 'move');
    show();
    setStatus(then);
  };

  useEffect(() => {
    later(() => { opponent('your'); started.current = Date.now(); }, 450);
    return () => timers.current.forEach(clearTimeout);
  }, []);

  const onMove = (uci: string) => {
    const before = run.chess.fen();
    setArrows([]);
    const probe = new Chess(before);
    const m = tryMove(probe, uci);
    const outcome = run.attempt(uci);
    if (outcome === 'wrong') {
      play('fail');
      setWhy(whyWrong(before, uci, run.expected!));
      setStatus('wrong');
      if (m) setView({ fen: probe.fen(), last: [m.from, m.to] });
      if (!p.gradeAtEnd || p.strict) report();
      if (p.strict) later(p.onNext, 900);
      else later(show, 650);
      return;
    }
    show();
    if (outcome === 'solved') {
      play('success');
      setStatus('solved');
      report();
      if (p.strict) later(p.onNext, 600);
      return;
    }
    play(m?.captured ? 'capture' : 'move');
    setStatus('waiting');
    later(() => opponent('good'), 400);
  };

  const hint = () => {
    const from = run.hint();
    if (from) setArrows([{ from, color: 'blue' }]);
    if (!p.gradeAtEnd) report();
  };

  const solution = () => {
    run.usedHelp = true;
    if (!p.gradeAtEnd) report();
    setStatus('showing');
    setArrows([]);
    const step = () => {
      const u = run.expected;
      if (!u) return;
      setArrows([{ from: u.slice(0, 2), to: u.slice(2, 4) }]);
      later(() => {
        setArrows([]);
        if (run.attempt(u) === 'solved') { show(); report(); setStatus('solved'); return; }
        show();
        later(() => { opponent('showing'); step(); }, 450);
      }, 800);
    };
    step();
  };

  const side = run.color === 'white' ? 'White' : 'Black';
  const theme = [p.focusTheme, ...p.puzzle.themes].find((t) => t && p.puzzle.themes.includes(t) && THEME_WHY[t]);
  const clean = run.score === 1;
  const panel =
    status === 'solved' ? (
      <Feedback tone={clean ? 'good' : 'info'} title={clean ? 'Solved' : run.usedHelp && !run.failed ? 'Solved with help' : 'Got there'}>
        {theme && p.revealTheme !== false ? `${themeLabel(theme)}. ${THEME_WHY[theme]}` : 'Well calculated.'}
      </Feedback>
    ) : status === 'wrong' ? (
      <Feedback tone="bad" title="Not that one">{why}</Feedback>
    ) : status === 'good' ? (
      <Feedback tone="good" title="Good move">Keep going. Find the follow up.</Feedback>
    ) : status === 'showing' ? (
      <Feedback title="Solution">Watch how each move forces the next.</Feedback>
    ) : (
      <Feedback title={`${side} to move`}>{status === 'waiting' ? 'Watch the last move.' : 'Find the best move.'}</Feedback>
    );

  const actions = p.strict ? null : status === 'solved' ? (
    <>
      {p.doneActions}
      <Button variant="primary" onClick={p.onNext}>{p.nextLabel ?? 'Next puzzle'}</Button>
    </>
  ) : (
    <>
      <Button icon="hint" onClick={hint} disabled={status === 'waiting' || status === 'showing'}>Hint</Button>
      <Button icon="eye" onClick={solution} disabled={status === 'waiting' || status === 'showing'}>Solution</Button>
    </>
  );

  return (
    <BoardScreen
      title={p.title} sub={p.sub} right={p.right} onBack={p.onBack}
      board={<Board fen={view.fen} lastMove={view.last} orientation={run.color} arrows={arrows}
        movable={status === 'your' || status === 'good' || (status === 'wrong' && !p.strict && view.fen === run.chess.fen()) ? run.color : false}
        onMove={onMove} />}
      panel={panel} actions={actions}
    />
  );
}
