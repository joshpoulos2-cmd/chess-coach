import { Chess } from 'chess.js';
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { go, store, useStore } from '../app';
import { exchange, NAME, parseUci, replay, sanOf, START_FEN, tryMove, uciOf } from '../core/chess';
import { findClue, lookFor } from '../core/clue';
import { getEngine } from '../core/engine';
import { judge, type Verdict as Judged } from '../core/judge';
import { analyseLink } from '../core/position';
import { playedOut, PuzzleRun, untouched } from '../core/puzzle';
import { play } from '../core/sound';
import { themeLabel } from '../core/stats';
import { mainTheme, THEMES } from '../core/themes';
import type { Color, Puzzle } from '../core/types';
import { loadOutcomes, outcomeText, type Outcomes } from '../core/outcome';
import { buildWalk } from '../core/walk';
import type { Mark } from '../core/why';
import { Overlay } from './Overlay';
import { Board, type Arrow } from './Board';
import { Button } from './common';
import { Act, PuzzleShell, ScoreCard, Verdict } from './PuzzleShell';
import { TurnChip } from './TurnChip';

export interface PuzzleResult { wrong: boolean; hint: boolean; ms: number; moves: number }

interface Props {
  puzzle: Puzzle;
  title: string;
  sub?: ComponentChildren;
  right?: ComponentChildren;
  onBack: () => void;
  /** Called once: at the first mistake or hint, or at a clean solve. */
  onResult: (r: PuzzleResult) => void;
  /** The line was finished, cleanly or not. */
  onSolved?: (clean: boolean) => void;
  /** Review grading waits for the end, so a hint is not the same as a miss. */
  gradeAtEnd?: boolean;
  /** One attempt only, no help (rush and placement). */
  strict?: boolean;
  /** A timed run: nothing from the rated puzzles, such as your Elo or level, is shown. */
  run?: boolean;
  /** Rated puzzle training: a run of clean solves is remarked on. */
  runs?: boolean;
  /** Offers to pass on this puzzle without answering (streak). */
  onSkip?: () => void;
  revealTheme?: boolean;
  /** Explain this theme first when the puzzle has several. */
  focusTheme?: string;
  /** Something to offer at the top of the bubble once you have moved, such as a lesson. */
  offer?: { text: string; onClick: () => void };
  /** Guided practice: the clue is told before the first move. */
  clueNamed?: boolean;
  /** Opens straight on the solution, for going back over a miss. */
  study?: boolean;
  /** After a miss, offers another on the same pattern. */
  onSimilar?: (theme: string) => void;
  /** Time already spent on this puzzle, in an earlier sitting. */
  spent?: number;
  /** Told the time spent when the puzzle is left or the app is put away. Time away is then not counted. */
  onSpent?: (ms: number) => void;
  doneActions?: ComponentChildren;
  onNext: () => void;
  nextLabel?: string;
  /** The same in a word, for the narrow button beside a solution. */
  nextShort?: string;
  /** Inside a lesson: back to the step before, offered until the puzzle is solved or shown. */
  onPrev?: () => void;
  /** A puzzle done before, opened solved. Nothing about it is recorded, a retry included. */
  done?: boolean;
  /** Offered while this puzzle is untouched: the one finished before it. */
  onLast?: () => void;
}

type Status = 'waiting' | 'your' | 'good' | 'wrong' | 'solved' | 'showing';
interface Miss { san: string; text: string; also: boolean; judged: boolean }
interface Hint { step: number; text: string; marks: Mark[] }

const NO_HINT: Hint = { step: 0, text: '', marks: [] };

/** What can be said at once, before the engine has looked. */
function atOnce(fen: string, uci: string): string {
  const probe = new Chess(fen);
  const m = tryMove(probe, uci)!;
  return exchange(probe, m.to) > (m.captured ? { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }[m.captured] : 0)
    ? `Your ${NAME[m.promotion ?? m.piece]} on ${m.to} can be taken and you lose material in that trade.`
    : 'That is not the move. Watch what they can do now.';
}

export function PuzzleSolver(p: Props) {
  const latest = useRef(p);
  latest.current = p;
  const [before] = useState(() => (p.done ? playedOut(p.puzzle) : null));
  const run = useRef(before ?? new PuzzleRun(p.puzzle));
  if (import.meta.env.DEV) Object.assign(window, { __run: run.current });
  const color = run.current.color;
  const opening = useMemo(() => replay(p.puzzle.fen, p.puzzle.moves.slice(0, 1)).fens[1]!, []);
  const [view, setView] = useState<{ fen: string; last: [string, string] | null }>(() => before
    ? { fen: before.chess.fen(), last: before.last ? [before.last.from, before.last.to] : null }
    : p.study
    ? { fen: opening, last: [p.puzzle.moves[0]!.slice(0, 2), p.puzzle.moves[0]!.slice(2, 4)] }
    : { fen: p.puzzle.fen, last: null });
  const [status, setStatus] = useState<Status>(before ? 'solved' : p.study ? 'showing' : 'waiting');
  const [hint, setHint] = useState<Hint>(NO_HINT);
  const [miss, setMiss] = useState<Miss | null>(null);
  const [arrows, setArrows] = useState<Arrow[]>([]);
  /** Which half-move of the explained line is on the board. */
  const [cursor, setCursor] = useState<number | null>(p.study ? 1 : null);
  const [now, setNow] = useState(Date.now());
  const [solvedMs, setSolvedMs] = useState<number | null>(null);
  const started = useRef(Date.now());
  const reported = useRef(false);
  /** A move has been tried. */
  const moved = useRef(false);
  /** Any miss or help on this puzzle, kept across retries. */
  const stained = useRef(false);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const stopTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  /** The wrong move still waiting for the engine's verdict. */
  const pending = useRef<{ settle: (v: Judged | null) => void; skipped: boolean } | null>(null);
  const abort = useRef(new AbortController());
  const eloAtStart = useRef(store.data.profile.elo.puzzle);
  const elo = useStore().data.profile.elo.puzzle;
  const moves = Math.max(1, Math.floor(p.puzzle.moves.length / 2));

  const report = () => {
    if (reported.current || latest.current.study || latest.current.done) return;
    reported.current = true;
    const r = run.current;
    latest.current.onResult({ wrong: r.failed, hint: r.usedHelp, ms: Date.now() - started.current, moves });
  };

  const show = () => {
    const r = run.current;
    setView({ fen: r.chess.fen(), last: r.last ? [r.last.from, r.last.to] : null });
  };

  const opponent = (then: Status) => {
    const m = run.current.advance();
    if (m) play(m.captured ? 'capture' : 'move');
    show();
    setStatus(then);
  };

  const running = useRef(false);
  const begin = () => later(() => { opponent('your'); started.current = Date.now() - (p.spent ?? 0); running.current = true; }, 280);

  useEffect(() => {
    if (!p.onSpent) return;
    let awayAt = document.hidden ? Date.now() : 0;
    const tell = () => { if (running.current && !reported.current) latest.current.onSpent?.((awayAt || Date.now()) - started.current); };
    const turn = () => {
      if (document.hidden) { awayAt ||= Date.now(); tell(); } else if (awayAt) { started.current += Date.now() - awayAt; awayAt = 0; }
    };
    document.addEventListener('visibilitychange', turn);
    addEventListener('pagehide', tell);
    return () => { document.removeEventListener('visibilitychange', turn); removeEventListener('pagehide', tell); tell(); };
  }, []);

  useEffect(() => {
    if (!p.study && !p.done) begin();
    // The engine takes a moment to start, so wake it before it is needed.
    if (!p.strict) void getEngine().analyse(START_FEN, { depth: 1 }).catch(() => {});
    return () => {
      stopTimers();
      abort.current.abort();
      // Leaving before the verdict arrived still counts the miss.
      pending.current?.settle(null);
    };
  }, []);

  useEffect(() => {
    if (solvedMs !== null || p.study) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [solvedMs]);

  /** Puts the puzzle's own position back after a wrong move. */
  const takeBack = () => {
    stopTimers();
    if (pending.current) pending.current.skipped = true;
    setArrows([]);
    show();
  };

  const wrongMove = (before: string, uci: string, rest: string[], wasFailed: boolean) => {
    const probe = new Chess(before);
    const m = tryMove(probe, uci)!;
    setStatus('wrong');
    setView({ fen: probe.fen(), last: [m.from, m.to] });
    setMiss({ san: m.san, text: atOnce(before, uci), also: false, judged: false });
    const at = Date.now();
    const job = {
      skipped: false,
      settle: (v: Judged | null) => {
        if (pending.current !== job) return;
        pending.current = null;
        if (v?.also) run.current.failed = wasFailed;
        else {
          stained.current = true;
          if (!latest.current.gradeAtEnd) report();
        }
        setMiss((x) => x && { ...x, judged: true, also: !!v?.also, text: v?.text ?? x.text });
        if (job.skipped) return;
        const wait = Math.max(0, 350 - (Date.now() - at));
        if (v?.also) later(takeBack, wait + 650);
        else if (v?.arrow) {
          later(() => {
            const after = new Chess(probe.fen());
            const reply = tryMove(after, v.arrow!.from + v.arrow!.to) ?? tryMove(after, `${v.arrow!.from}${v.arrow!.to}q`);
            if (!reply) return takeBack();
            play(reply.captured ? 'capture' : 'move');
            setView({ fen: after.fen(), last: [reply.from, reply.to] });
            setArrows([{ ...v.arrow!, color: 'red' }]);
            later(takeBack, 1500);
          }, wait);
        } else later(takeBack, wait + 650);
      },
    };
    pending.current = job;
    judge(getEngine(), before, uci, rest, abort.current.signal).then(job.settle, () => job.settle(null));
    later(() => job.settle(null), 5000);
  };

  const onMove = (uci: string) => {
    moved.current = true;
    const r = run.current;
    const before = r.chess.fen();
    const wasFailed = r.failed;
    const rest = p.puzzle.moves.slice(r.index);
    setArrows([]);
    setMiss(null);
    const m = tryMove(new Chess(before), uci);
    const outcome = r.attempt(uci);
    if (outcome === 'wrong') {
      play('fail');
      if (p.strict) {
        const probe = new Chess(before);
        const x = tryMove(probe, uci)!;
        setView({ fen: probe.fen(), last: [x.from, x.to] });
        setStatus('wrong');
        setMiss({ san: x.san, text: atOnce(before, uci), also: false, judged: true });
        report();
        later(() => latest.current.onNext(), 650);
      } else wrongMove(before, uci, rest, wasFailed);
      return;
    }
    show();
    setHint(NO_HINT);
    if (outcome === 'solved') {
      play('success');
      setStatus('solved');
      setSolvedMs(Date.now() - started.current);
      report();
      p.onSolved?.(!stained.current && r.score === 1);
      if (p.strict) later(() => latest.current.onNext(), 400);
      return;
    }
    play(m?.captured ? 'capture' : 'move');
    setStatus('waiting');
    later(() => opponent('good'), 220);
  };

  /** What came just before the position now on the board, for the clue. */
  const previous = () => {
    const i = run.current.index - 1;
    return { fen: replay(p.puzzle.fen, p.puzzle.moves.slice(0, i)).fens.at(-1)!, move: p.puzzle.moves[i]! };
  };

  const askHint = () => {
    const r = run.current;
    takeBack();
    const step = Math.min(3, hint.step + 1);
    const u = r.expected!;
    const { from, to } = parseUci(u);
    const piece = NAME[r.chess.get(from)!.type];
    setHint(step === 1
      ? { step, text: lookFor(r.chess.fen(), p.puzzle.moves.slice(r.index), previous(), p.puzzle.themes), marks: [] }
      : step === 2 ? { step, text: `Move your ${piece} on ${from}.`, marks: [{ from, color: 'blue' }] }
        : { step, text: `Play ${sanOf(r.chess.fen(), u)}.`, marks: [{ from, to, color: 'blue' }] });
    r.hint();
    stained.current = true;
    setMiss(null);
    setStatus(r.index > 1 ? 'good' : 'your');
    if (!p.gradeAtEnd) report();
  };

  const solution = () => {
    pending.current?.settle(null);
    stopTimers();
    run.current.usedHelp = true;
    stained.current = true;
    report();
    setSolvedMs(Date.now() - started.current);
    setMiss(null);
    setHint(NO_HINT);
    setStatus('showing');
    goTo(1);
  };

  /** Back to the start to play it again. Nothing is rated twice. */
  const playIt = () => {
    stopTimers();
    run.current = new PuzzleRun(p.puzzle);
    if (import.meta.env.DEV) Object.assign(window, { __run: run.current });
    if (p.study) run.current.usedHelp = true;
    setArrows([]);
    setCursor(null);
    setMiss(null);
    setHint(NO_HINT);
    setView({ fen: p.puzzle.fen, last: null });
    setStatus('waiting');
    begin();
  };

  const solved = status === 'solved';
  const explaining = (solved || status === 'showing') && !p.strict;
  // The line as really played once solved (another mate may have ended it), else the puzzle's.
  const walk = useMemo(
    () => (explaining ? buildWalk(p.puzzle, solved ? run.current.chess.history({ verbose: true }).map(uciOf) : p.puzzle.moves) : null),
    [explaining, solved],
  );
  const last = walk ? walk.line.length : 1;

  // How the engine judged where the line ends, for the lines the board alone says nothing good about.
  const [outcomes, setOutcomes] = useState<Outcomes | null>(null);
  useEffect(() => { if (walk && !outcomes) void loadOutcomes().then(setOutcomes); }, [walk]);
  // The judgement belongs to the puzzle's own line, not to another mate you found.
  const own = walk && walk.line.join(' ') === p.puzzle.moves.join(' ');
  const result = walk && outcomeText(walk.result, walk.reason, own ? outcomes?.get(p.puzzle.id) : undefined);

  function goTo(ply: number) {
    const w = walk ?? buildWalk(p.puzzle, p.puzzle.moves);
    const to = Math.max(1, Math.min(w.line.length, ply));
    const u = w.line[to - 1]!;
    setCursor(to);
    setView({ fen: w.fens[to]!, last: [u.slice(0, 2), u.slice(2, 4)] });
  }

  // Keep the sentence for the move on the board in sight.
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = list.current?.closest('.ps-text');
    const item = list.current?.querySelector('.on');
    if (box) box.scrollTop = item && cursor !== null && cursor > 1
      ? box.scrollTop + item.getBoundingClientRect().top - box.getBoundingClientRect().top - 8 : 0;
  }, [cursor, status]);

  // Studying a miss: open the walk on the clue.
  useEffect(() => { if (p.study) goTo(1); }, []);

  // The clue for guided practice, worked out once.
  const told = useMemo(() => {
    if (!p.clueNamed) return null;
    const rest = p.puzzle.moves.slice(1);
    return findClue(opening, rest, { fen: p.puzzle.fen, move: p.puzzle.moves[0]! }, p.puzzle.themes)?.text
      // Name what to look at, not the square to go to.
      .replace(/ from [a-h][1-8]\.$/, ' by one move.').replace(/one move to [a-h][1-8] hits/, 'one move hits') ?? null;
  }, []);

  const theme = p.focusTheme && p.puzzle.themes.includes(p.focusTheme) ? p.focusTheme : mainTheme(p.puzzle.themes);
  const side: Color = color;
  const missed = stained.current || run.current.failed;
  const step = walk?.steps.find((s) => s.ply === cursor);
  const playedSan = run.current.last?.san;

  // A quiet move nothing certain could be said about: no general saying in its place.
  const quiet = walk?.steps.some((s) => s.kind === 'you' && s.text.startsWith(`You play ${s.san}.`));
  const offer = p.offer && <p class="offer"><button type="button" onClick={p.offer.onClick}>{p.offer.text}</button></p>;
  const explanation = walk && (
    <div class="walk" ref={list}>
      {walk.steps.filter((s) => s.text).map((s) => (
        <button type="button" key={s.ply} class={s.ply === cursor ? 'on' : ''} onClick={() => goTo(s.ply)}>
          {s.kind === 'clue' && <b>The clue</b>}{s.text}
        </button>
      ))}
      {result && <p class="note">{result}</p>}
      {theme && p.revealTheme !== false && !(quiet && (theme === 'zugzwang' || theme === 'quietMove')) && <p class="note"><b>What to remember</b>{THEMES[theme]!.remember}</p>}
      <p class="note quiet">
        Puzzle {p.puzzle.rating}{solved && solvedMs !== null && !p.study ? `, solved in ${Math.max(1, Math.round(solvedMs / 1000))} s` : ''}
      </p>
      {p.revealTheme !== false && (
        <div class="chips">
          {p.puzzle.themes.map((t) => <button type="button" key={t} class="chip" onClick={() => go(`/puzzles/theme/${t}/back`)}>{themeLabel(t)}</button>)}
        </div>
      )}
      <div>
        {missed && theme && p.onSimilar && <Button onClick={() => p.onSimilar!(theme)}>One more like this</Button>}
        {solved && p.doneActions}
      </div>
    </div>
  );

  const head =
    status === 'showing' ? <Verdict over tone="info" color={side} san={step?.kind === 'you' ? step.san : undefined} title={cursor === last ? 'That is the solution' : 'Solution'} />
      : solved ? (
        <Verdict over tone="good" color={side} san={playedSan}
          title={p.done && solvedMs === null ? 'The answer' : !missed ? 'Solved' : run.current.usedHelp && !run.current.failed ? 'Solved with help' : 'Got there'} />
      ) : hint.step ? <Verdict tone="info" color={side} title={['', 'Look for this', 'The piece', 'The move'][hint.step]!} />
        : status === 'wrong' && miss ? <Verdict tone={miss.also ? 'info' : 'bad'} color={side} san={miss.san} title={miss.also ? 'Also good' : 'Not that one'} />
          : status === 'good' ? <Verdict tone="good" color={side} san={run.current.chess.history().at(-2)} title="Good move, keep going" />
            : <TurnChip color={side} />;
  const tone = solved || (status === 'good' && !hint.step) ? 'good' : status === 'wrong' && miss && !miss.also && !hint.step ? 'bad' : undefined;

  const say =
    status === 'showing' || solved ? <>{offer}{explanation}</>
      : hint.step ? <><p>{hint.text}</p>{!p.gradeAtEnd && <p class="quiet">A hint counts as a miss. It is still the better way to learn.</p>}</>
        : status === 'wrong' && miss ? <><p>{miss.text}</p>{offer}</>
          : told ? <p>The clue: {told}</p> : status === 'your' ? <p class="ask">Find the best move.</p> : null;

  const canAsk = status === 'your' || status === 'good' || (status === 'wrong' && !!miss?.judged);
  const hintAct = <Act icon="hint" label={['Hint', 'Which piece', 'The move', 'Hint'][hint.step]!} onClick={askHint} disabled={!canAsk || hint.step === 3} />;
  const solutionAct = <Act icon="eye" label="Solution" onClick={solution} disabled={!canAsk} />;
  const nextLabel = p.nextLabel ?? 'Next';

  const prevAct = p.onPrev && <Act icon="back" label="Back" onClick={p.onPrev} />;
  const actions = p.strict ? (
    p.onSkip && !solved && status !== 'wrong' ? <Button onClick={p.onSkip}>Skip this one</Button> : null
  ) : status === 'showing' ? (
    <>
      <Act icon="back" label="Previous" disabled={cursor === 1} onClick={() => goTo((cursor ?? 2) - 1)} />
      {cursor === last
        ? <Button variant="primary" icon="refresh" onClick={playIt}>Play it</Button>
        : <Button variant="primary" icon="next" onClick={() => goTo((cursor ?? 0) + 1)}>Next move</Button>}
      <Act icon="arrow" label={p.nextShort ?? p.nextLabel ?? 'Next puzzle'} onClick={p.onNext} />
    </>
  ) : solved ? (
    <>
      <Act icon="search" label="Analysis" onClick={() => go(analyseLink(p.puzzle.fen, walk!.line))} />
      <Act icon="back" label="Previous" disabled={cursor === 1} onClick={() => goTo((cursor ?? last) - 1)} />
      <Button variant="primary" onClick={p.onNext}>{nextLabel}</Button>
      <Act icon="next" label="Step" disabled={cursor === last} onClick={() => goTo((cursor ?? 0) + 1)} />
      <Act icon="refresh" label="Retry" onClick={playIt} />
    </>
  ) : status === 'wrong' ? (
    <>
      {prevAct}
      {hintAct}
      <Button variant="primary" icon="refresh" onClick={() => { takeBack(); setStatus(run.current.index > 1 ? 'good' : 'your'); setMiss(null); }}
        disabled={!miss?.judged}>Retry</Button>
      {solutionAct}
    </>
  ) : (
    <>
      {prevAct}
      {hintAct}
      {p.onLast && untouched({ status, moved: moved.current, hint: hint.step, reported: reported.current })
        ? <Button variant="ghost" onClick={p.onLast}>Last puzzle</Button> : <span class="gap" />}
      {solutionAct}
    </>
  );

  const onBoard = view.last?.[1];
  // On your move only, never on the reply that punishes it.
  const badge = !onBoard ? null
    : solved && (cursor === null || cursor === last) ? { square: onBoard, cls: 'right' as const }
      : status === 'wrong' && miss && !p.strict && view.fen.split(' ')[1] !== color[0] ? { square: onBoard, cls: miss.also ? 'good' as const : 'wrong' as const } : null;
  const marks: Arrow[] = explaining ? step?.marks ?? [] : arrows.length ? arrows : hint.marks;
  const open = status === 'your' || status === 'good' || (status === 'wrong' && !p.strict && !!miss?.judged && view.fen === run.current.chess.fen());

  return (
    <PuzzleShell
      title={p.title} sub={p.sub} right={p.right} onBack={p.onBack} gear={!p.strict} noLevel={p.run}
      head={head} tone={tone} say={say}
      board={<Board fen={view.fen} lastMove={view.last} orientation={color} arrows={marks} movable={open ? color : false} onMove={onMove}>
        <Overlay orientation={color} badge={badge} />
      </Board>}
      card={!p.run && <ScoreCard runs={p.runs} delta={elo - eloAtStart.current} ms={p.study || p.done ? undefined : solvedMs ?? (status === 'waiting' && run.current.index === 0 ? 0 : now - started.current)} />}
      actions={actions}
      onTap={status === 'wrong' && !p.strict && view.fen !== run.current.chess.fen() ? takeBack : undefined}
    />
  );
}
