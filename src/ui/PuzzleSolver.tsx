import { Chess } from 'chess.js';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { exchange, NAME, replay, sanOf, tryMove, uciOf, VALUE } from '../core/chess';
import { getEngine } from '../core/engine';
import { go } from '../app';
import { analyseLink } from '../core/position';
import { whyLine, whyNot, type Refutation } from '../core/why';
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
  /** Offers to pass on this puzzle without answering (streak). */
  onSkip?: () => void;
  revealTheme?: boolean;
  /** Explain this theme first when the puzzle has several. */
  focusTheme?: string;
  doneActions?: ComponentChildren;
  onNext: () => void;
  nextLabel?: string;
}

type Status = 'waiting' | 'your' | 'good' | 'wrong' | 'solved' | 'showing';

const SHOWN = 3;

export function PuzzleSolver(p: Props) {
  const run = useRef(new PuzzleRun(p.puzzle)).current;
  if (import.meta.env.DEV) Object.assign(window, { __run: run });
  const [view, setView] = useState<{ fen: string; last: [string, string] | null }>({ fen: p.puzzle.fen, last: null });
  const [status, setStatus] = useState<Status>('waiting');
  const [why, setWhy] = useState('');
  const [arrows, setArrows] = useState<Arrow[]>([]);
  /** The last wrong move, and what the engine says about it. */
  const [wrong, setWrong] = useState<{ fen: string; uci: string; san: string } | null>(null);
  const [refuted, setRefuted] = useState<Refutation | 'looking' | null>(null);
  /** After solving: how many moves of the line are on the board. */
  const [at, setAt] = useState<number | null>(null);
  const [more, setMore] = useState(false);
  const engineAbort = useRef(new AbortController());
  useEffect(() => () => engineAbort.current.abort(), []);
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
    setWrong(null);
    const probe = new Chess(before);
    const m = tryMove(probe, uci);
    const outcome = run.attempt(uci);
    if (outcome === 'wrong') {
      play('fail');
      setWhy(whyWrong(before, uci, run.expected!));
      setStatus('wrong');
      if (m) setWrong({ fen: before, uci: uciOf(m), san: m.san });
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

  const whyNotWrong = async () => {
    const w = wrong!;
    setRefuted('looking');
    const after = new Chess(w.fen);
    tryMove(after, w.uci);
    setView({ fen: after.fen(), last: [w.uci.slice(0, 2), w.uci.slice(2, 4)] });
    const solution = p.puzzle.moves.slice(run.index);
    try {
      const found = after.isGameOver()
        ? { cp: 0, mate: null, best: '', lines: [] }
        : await getEngine().analyse(after.fen(), { depth: 12, signal: engineAbort.current.signal });
      setRefuted(whyNot(w.fen, w.uci, solution, found));
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setRefuted({ text: `The engine could not check it. The move here was ${sanOf(w.fen, solution[0]!)}.` });
    }
  };
  const backToPuzzle = () => {
    engineAbort.current.abort();
    engineAbort.current = new AbortController();
    setRefuted(null);
    setWrong(null);
    setStatus('your');
    show();
  };

  // The line as it was really played, for the explanation and for stepping through.
  const solved = status === 'solved';
  const played = solved ? run.chess.history({ verbose: true }).map(uciOf) : [];
  const explained = solved && !p.strict ? whyLine(p.puzzle.fen, played) : null;
  const line = solved ? replay(p.puzzle.fen, played) : null;
  const shown = at ?? played.length;
  const step = (n: number) => {
    const to = Math.max(0, Math.min(played.length, n));
    const u = played[to - 1];
    setAt(to);
    setView({ fen: line!.fens[to]!, last: u ? [u.slice(0, 2), u.slice(2, 4)] : null });
  };
  const sentences = explained ? [...explained.moves, ...(explained.result ? [explained.result] : [])] : [];
  // Folded: the first moves and always the outcome.
  const folded = sentences.length > SHOWN && !more
    ? [...sentences.slice(0, SHOWN - 1), sentences.at(-1)!] : sentences;

  const side = run.color === 'white' ? 'White' : 'Black';
  const theme = [p.focusTheme, ...p.puzzle.themes].find((t) => t && p.puzzle.themes.includes(t) && THEME_WHY[t]);
  const clean = run.score === 1;
  const solvedTitle = clean ? 'Solved' : run.usedHelp && !run.failed ? 'Solved with help' : 'Got there';
  const panel =
    refuted ? (
      <Feedback tone="bad" title={`Why not ${wrong!.san}?`}>{refuted === 'looking' ? 'Looking for the reply.' : refuted.text}</Feedback>
    ) : solved && explained ? (
      <div class={`feedback why ${clean ? 'good' : 'info'}`}>
        <strong>{theme && p.revealTheme !== false ? `${themeLabel(theme)}. ${THEME_WHY[theme]}` : solvedTitle}</strong>
        {folded.map((t) => <p key={t}>{t}</p>)}
        {sentences.length > SHOWN && <button type="button" class="more" onClick={() => setMore(!more)}>{more ? 'Less' : 'More'}</button>}
      </div>
    ) : solved ? (
      <Feedback tone={clean ? 'good' : 'info'} title={solvedTitle}>Well calculated.</Feedback>
    ) : status === 'wrong' ? (
      <Feedback tone="bad" title="Not that one">{why}</Feedback>
    ) : status === 'good' ? (
      <Feedback tone="good" title="Good move">Keep going. Find the follow up.</Feedback>
    ) : status === 'showing' ? (
      <Feedback title="Solution">Watch how each move forces the next.</Feedback>
    ) : (
      <Feedback title={`${side} to move`}>{status === 'waiting' ? 'Watch the last move.' : 'Find the best move.'}</Feedback>
    );

  const actions = p.strict ? (
    p.onSkip && !solved && status !== 'wrong' ? <Button onClick={p.onSkip}>Skip this one</Button> : null
  ) : refuted ? (
    <Button variant="primary" onClick={backToPuzzle}>Back to puzzle</Button>
  ) : status === 'solved' ? (
    <>
      <Button icon="back" label="Previous move" disabled={shown === 0} onClick={() => step(shown - 1)} />
      <Button icon="next" label="Next move" disabled={shown === played.length} onClick={() => step(shown + 1)} />
      <Button icon="search" label="Analyse" onClick={() => go(analyseLink(p.puzzle.fen, played))} />
      {p.doneActions}
      <Button variant="primary" onClick={p.onNext}>{p.nextLabel ?? 'Next puzzle'}</Button>
    </>
  ) : status === 'wrong' && wrong ? (
    <>
      <Button onClick={() => void whyNotWrong()}>{`Why not ${wrong.san}?`}</Button>
      <Button icon="hint" label="Hint" onClick={hint} />
      <Button icon="eye" label="Solution" onClick={() => { setWrong(null); solution(); }} />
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
      board={<Board fen={view.fen} lastMove={view.last} orientation={run.color}
        arrows={refuted && refuted !== 'looking' && refuted.arrow ? [{ ...refuted.arrow, color: 'red' }] : arrows}
        movable={refuted ? false : status === 'your' || status === 'good' || (status === 'wrong' && !p.strict && view.fen === run.chess.fen()) ? run.color : false}
        onMove={onMove} />}
      panel={panel} actions={actions}
    />
  );
}
