// A step's test: twelve positions, one try each, no hints. Kept as it goes, so that it can be left and carried on.
import { Chess } from 'chess.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { sanOf, tryMove } from '../core/chess';
import { buildCourse, type Stop } from '../core/course';
import { getEngine } from '../core/engine';
import {
  buildTest, clearEarlier, earlierOpen, finishTest, lessonAsk, readItem, TEST_COUNT, TEST_PASS, testKey, type Ask, type Item,
} from '../core/ladder';
import { pause, pausedAt, unpause } from '../core/paused';
import { PuzzleRun } from '../core/puzzle';
import { puzzleById } from '../core/puzzleData';
import { recordMiss, recordPuzzle, seenPuzzles } from '../core/record';
import { play } from '../core/sound';
import { themeLabel } from '../core/stats';
import { mainTheme, THEMES } from '../core/themes';
import { judgeMove } from '../core/trackJudge';
import { recordTrackMiss } from '../core/trackRecord';
import { findUnit, type Track } from '../core/tracks';
import type { Puzzle } from '../core/types';
import { buildWalk } from '../core/walk';
import { Board, type Arrow } from '../ui/Board';
import { BoardScreen, Button, Feedback, List, Loading, Page, Progress, Row } from '../ui/common';
import { useTracks } from '../ui/useTracks';
import { celebrate } from '../ui/Celebrate';
import '../styles/ladder.css';

/** The last result of each step's test, so that the list of misses is still there on coming back from a lesson. */
const results = new Map<number, Item[]>();
/** Tests passed for the first time whose result has not been seen yet. */
const toCheer = new Set<number>();

interface Frame {
  to: number;
  title: string;
  progress: number;
  onBack: () => void;
  onNext: () => void;
}
interface Said { right: boolean; title: string; text: string }

function Screen({ frame, board, said, ask, side }: {
  frame: Frame; board: preact.ComponentChildren; said: Said | null; ask: string; side: 'w' | 'b';
}) {
  return (
    <BoardScreen title={frame.title} sub={`The ${frame.to} test`} onBack={frame.onBack}
      above={<div class="test-bar"><Progress value={frame.progress} /></div>} board={board}
      panel={said ? <Feedback tone={said.right ? 'good' : 'bad'} title={said.title}>{said.text}</Feedback>
        : <Feedback title={`${side === 'w' ? 'White' : 'Black'} to move`}>{ask}</Feedback>}
      actions={said ? <Button variant="primary" onClick={frame.onNext}>Next</Button> : null} />
  );
}

const last = (uci: string): [string, string] => [uci.slice(0, 2), uci.slice(2, 4)];
const arrow = (uci: string): Arrow => ({ from: uci.slice(0, 2), to: uci.slice(2, 4) });
/** The rest of the winning line, or nothing when it is a single move. */
const lineOf = (fen: string, moves: string[]) => {
  const c = new Chess(fen);
  const sans = moves.slice(0, 7).map((u) => tryMove(c, u)?.san).filter(Boolean);
  return sans.length > 1 ? ` The line goes ${sans.join(', ')}.` : '';
};
const after = (fen: string, uci: string) => { const c = new Chess(fen); tryMove(c, uci); return c.fen(); };

function LessonQuestion({ frame, ask, onAnswer }: { frame: Frame; ask: Ask; onAnswer: (right: boolean) => void }) {
  const [view, setView] = useState<{ fen: string; last: [string, string] | null }>({ fen: ask.fen, last: null });
  const [said, setSaid] = useState<Said | null>(null);
  const [checking, setChecking] = useState(false);
  const [rev, setRev] = useState(0);
  const leave = useRef(new AbortController());
  useEffect(() => () => leave.current.abort(), []);

  const answer = (uci: string, right: boolean) => {
    const san = sanOf(ask.fen, ask.main);
    // The right move is on the board either way: yours, or the one that was wanted.
    const shown = right ? uci : ask.main;
    setRev((n) => n + 1);
    setView({ fen: after(ask.fen, shown), last: last(shown) });
    setChecking(false);
    setSaid({ right, title: right ? 'Right' : `Not that one. The move is ${san}`, text: right && uci !== ask.main ? `${sanOf(ask.fen, uci)} is good too. The lesson plays ${san}. ${ask.why}` : right ? ask.why : ask.why + lineOf(ask.fen, ask.line ?? []) });
    play(right ? 'success' : 'fail');
    onAnswer(right);
  };

  const onMove = async (uci: string) => {
    if (said || checking) return;
    if (ask.accept.includes(uci)) return answer(uci, true);
    // A move the lesson does not list may still be as good, as in the lessons.
    setChecking(true);
    setView({ fen: after(ask.fen, uci), last: last(uci) });
    let good = false;
    try {
      const found = await judgeMove(getEngine(), ask.fen, uci, ask.main, leave.current.signal);
      good = found.good || found.mate;
    } catch (e) { if ((e as Error).name === 'AbortError') return; }
    answer(uci, good);
  };

  const side = ask.side === 'w' ? 'white' : 'black';
  return (
    <Screen frame={frame} side={ask.side} said={said} ask={checking ? 'Checking that move.' : ask.ask}
      board={<Board key={rev} fen={view.fen} orientation={side} lastMove={view.last} arrows={said && !said.right ? [arrow(ask.main)] : []}
        movable={said || checking ? false : ask.fen.split(' ')[1] === 'w' ? 'white' : 'black'} onMove={(u) => void onMove(u)} />} />
  );
}

function PuzzleQuestion({ frame, puzzle, onAnswer }: { frame: Frame; puzzle: Puzzle; onAnswer: (right: boolean, ms: number) => void }) {
  const run = useRef(new PuzzleRun(puzzle));
  if (import.meta.env.DEV) Object.assign(window, { __run: run.current });
  const [view, setView] = useState<{ fen: string; last: [string, string] | null }>({ fen: puzzle.fen, last: null });
  const [yours, setYours] = useState(false);
  const [said, setSaid] = useState<Said | null>(null);
  const [arrows, setArrows] = useState<Arrow[]>([]);
  const [rev, setRev] = useState(0);
  const started = useRef(Date.now());
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const show = () => {
    const r = run.current;
    setView({ fen: r.chess.fen(), last: r.last ? [r.last.from, r.last.to] : null });
  };
  const opponent = () => {
    const m = run.current.advance();
    if (m) play(m.captured ? 'capture' : 'move');
    show();
    setYours(true);
  };
  useEffect(() => {
    later(() => { opponent(); started.current = Date.now(); }, 280);
    return () => timers.current.forEach(clearTimeout);
  }, []);

  /** What is said of your move at `ply` of the line, or what to remember about the pattern. */
  const reason = (ply: number) => {
    const theme = mainTheme(puzzle.themes);
    const said = buildWalk(puzzle, puzzle.moves).steps.find((s) => s.ply >= ply && s.kind === 'you' && s.text)?.text;
    // A move with nothing to say for itself gets the pattern's rule instead.
    return said && !said.startsWith('You play') ? said : theme ? THEMES[theme]!.remember : 'Look at checks and captures first.';
  };

  const onMove = (uci: string) => {
    if (!yours || said) return;
    const r = run.current;
    const before = r.chess.fen();
    const want = r.expected!;
    const ply = r.index + 1;
    const outcome = r.attempt(uci);
    if (outcome === 'wrong') {
      setRev((n) => n + 1);
      setView({ fen: after(before, want), last: last(want) });
      setArrows([arrow(want)]);
      setSaid({ right: false, title: `Not that one. The move is ${sanOf(before, want)}`, text: reason(ply) + lineOf(before, puzzle.moves.slice(r.index)) });
      play('fail');
      return onAnswer(false, Date.now() - started.current);
    }
    show();
    if (outcome === 'solved') {
      setSaid({ right: true, title: 'Right', text: reason(2) });
      play('success');
      return onAnswer(true, Date.now() - started.current);
    }
    setYours(false);
    later(opponent, 250);
  };

  const color = run.current.color;
  return (
    <Screen frame={frame} side={color === 'white' ? 'w' : 'b'} said={said} ask="Find the best move."
      board={<Board key={rev} fen={view.fen} orientation={color} lastMove={view.last} arrows={arrows}
        movable={yours && !said ? color : false} onMove={onMove} />} />
  );
}

/** One question of the test, found again from how it was kept. */
function Question({ item, stops, tracks, frame, onAnswer, onStale }: {
  item: Item; stops: Stop[]; tracks: Track[]; frame: Frame; onAnswer: (right: boolean) => void; onStale: () => void;
}) {
  const kept = readItem(item);
  const [lesson] = useState(() => (kept.kind === 'P' ? null : lessonAsk(item, stops, tracks)));
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [error, setError] = useState('');
  const load = () => {
    setError('');
    puzzleById(kept.id, kept.n).then((z) => (z ? setPuzzle(z) : onStale()), (e: Error) => setError(e.message));
  };
  useEffect(() => {
    if (kept.kind === 'P') load();
    else if (!lesson) onStale();
  }, []);

  if (lesson) {
    return <LessonQuestion frame={frame} ask={lesson.ask} onAnswer={(right) => {
      const { ask, stop } = lesson;
      if (!right && stop.kind === 'unit') {
        const track = findUnit(tracks, stop.ref)!.track;
        void recordTrackMiss(store, track.id, { fen: ask.fen, accept: ask.accept, main: ask.main, why: ask.why, ask: ask.ask });
      } else if (!right) {
        void recordMiss(store, stop.ref.split('/')[0]!, { id: stop.key, k: 'move', fen: ask.fen, prev: null, uci: ask.main, san: sanOf(ask.fen, ask.main), why: ask.why, accept: ask.accept });
      }
      onAnswer(right);
    }} />;
  }
  if (puzzle) {
    return <PuzzleQuestion frame={frame} puzzle={puzzle} onAnswer={(right, ms) => {
      void recordPuzzle(store, puzzle, { ok: right, ms, mode: 'test' });
      onAnswer(right);
    }} />;
  }
  return (
    <BoardScreen title={frame.title} sub={`The ${frame.to} test`} onBack={frame.onBack} board={<div class="board" />}
      panel={error ? <Feedback tone="warn" title="Puzzles unavailable">{error}</Feedback> : <Loading />}
      actions={error ? <Button variant="primary" onClick={load}>Try again</Button> : null} />
  );
}

function Result({ to, items, stops, onAgain }: { to: number; items: Item[]; stops: Stop[]; onAgain: () => void }) {
  const profile = useStore().data.profile;
  const [cleared, setCleared] = useState(false);
  const all = items.map(readItem);
  const ok = all.filter((x) => x.right).length;
  const passed = ok >= TEST_PASS;
  const earlier = passed ? earlierOpen(stops, to) : [];

  const lessons = new Map<Stop, number>();
  const themes = new Map<string, number>();
  for (const x of all.filter((x) => !x.right)) {
    if (x.kind === 'P') {
      const entry = [...store.data.log].reverse().find((e) => e.k === 'puzzle' && e.pid === x.id);
      const theme = entry?.k === 'puzzle' ? mainTheme(entry.themes) : undefined;
      if (theme) themes.set(theme, (themes.get(theme) ?? 0) + 1);
    } else {
      const stop = stops.find((s) => (x.kind === 'L' ? s.ref === x.id && s.kind === 'unit' : s.key === x.id));
      if (stop) lessons.set(stop, (lessons.get(stop) ?? 0) + 1);
    }
  }
  const missed = (n: number) => `${n} missed`;
  // Also when the pass is filed after this page is up: every answer was in and the app was closed.
  useEffect(() => { if (toCheer.delete(to)) celebrate('big'); }, [profile.steps?.[to]?.passed]);

  return (
    <Page title={`The ${to} test`} back={() => back('/learn')}>
      <div role="status"><h2 class="test-score">{ok} of {items.length}. {passed ? `You passed the ${to} test.` : `You need ${TEST_PASS}.`}</h2></div>
      {passed && <p>The lessons in this step are ticked off.</p>}
      {(earlier.length > 0 || cleared) && (
        <>
          {cleared ? <p>The earlier steps are ticked off too.</p> : (
            <>
              <Button block onClick={() => { void clearEarlier(store, to, stops); setCleared(true); }}>Clear the earlier steps too</Button>
              <p class="muted small">This marks their lessons as known. They stay open to play.</p>
            </>
          )}
        </>
      )}
      {(lessons.size > 0 || themes.size > 0) && (
        <section class="section">
          <h3>Go over these</h3>
          <List>
            {[...lessons].map(([stop, n]) => <Row key={stop.key} title={stop.title} sub={`Lesson, ${missed(n)}`} onClick={() => go(stop.to)} />)}
            {[...themes].map(([theme, n]) => <Row key={theme} title={themeLabel(theme)} sub={`Puzzles, ${missed(n)}. Practise this.`} onClick={() => go(`/puzzles/theme/${theme}/back`)} />)}
          </List>
        </section>
      )}
      {passed || profile.steps?.[to]?.passed
        ? <Button variant="primary" block onClick={() => go('/learn')}>Continue</Button>
        : <>
          <Button variant="primary" block onClick={onAgain}>Take it again</Button>
          <Button variant="ghost" block onClick={() => go('/learn')}>Back to Learn</Button>
        </>}
    </Page>
  );
}

export function StepTest({ to }: { to: number }) {
  const { data } = useStore();
  const tracks = useTracks();
  const key = testKey(to);
  const [items, setItems] = useState<Item[] | null>(() => pausedAt(store.data.profile, key)?.moves ?? results.get(to) ?? null);
  const open = (list: Item[]) => list.findIndex((x) => readItem(x).right === undefined);
  const [at, setAt] = useState(() => (items ? open(items) : -1));
  const [asked, setAsked] = useState(() => !!pausedAt(store.data.profile, key));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const marked = useRef(items ?? []);
  const state = data.profile.steps?.[to];

  const finish = (list: Item[]) => {
    results.set(to, list);
    const ok = list.filter((x) => readItem(x).right).length;
    if (ok >= TEST_PASS && !store.data.profile.steps?.[to]?.passed) toCheer.add(to);
    void finishTest(store, to, ok, list.length, buildCourse(store.data.profile, tracks!).stops);
  };
  // Every question answered and the app closed before it was filed.
  useEffect(() => {
    if (tracks && asked && items && open(items) < 0) { finish(items); setAsked(false); }
  }, [!!tracks]);

  if (!tracks) return <Page title={`The ${to} test`} back={() => back('/learn')}><Loading /></Page>;
  const stops = buildCourse(data.profile, tracks).stops;
  if (!stops.some((s) => s.part.to === to)) { go('/learn', true); return null; }

  const start = async () => {
    setBusy(true);
    setError('');
    try {
      const list = await buildTest(store.data.profile, to, seenPuzzles(store.data.log), stops, tracks);
      if (list.length < TEST_COUNT) throw new Error('Puzzle files are missing. Reconnect once and try again.');
      results.delete(to);
      marked.current = list;
      await pause(store, key, { fen: '', moves: list, n: 0, found: 0 });
      setItems(list);
      setAt(0);
      setAsked(true);
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };

  if (asked && items && at >= 0) {
    const answered = marked.current.filter((x) => readItem(x).right !== undefined).length;
    const frame: Frame = {
      to, title: `Question ${at + 1} of ${items.length}`, progress: answered / items.length, onBack: () => back('/learn'),
      onNext: () => {
        const n = open(marked.current);
        if (n < 0) { setItems(marked.current); setAsked(false); } else setAt(n);
      },
    };
    const answer = (right: boolean) => {
      const list = marked.current.map((x, i) => (i === at ? `${readItem(x).item}|${right ? '+' : '-'}` : x));
      marked.current = list;
      const n = list.filter((x) => readItem(x).right !== undefined).length;
      if (n >= list.length) finish(list);
      else void pause(store, key, { fen: '', moves: list, n, found: list.filter((x) => readItem(x).right).length });
    };
    const stale = () => {
      void unpause(store, key);
      setItems(null);
      setAsked(false);
      setError('The lessons have changed since you began this test. Start it again.');
    };
    return <Question key={items[at]} item={items[at]!} stops={stops} tracks={tracks} frame={frame} onAnswer={answer} onStale={stale} />;
  }

  if (items && open(items) < 0) return <Result to={to} items={items} stops={stops} onAgain={() => void start()} />;

  return (
    <Page title={`The ${to} test`} back={() => back('/learn')}>
      <p class="test-score">{TEST_COUNT} positions, one try each, no hints. {TEST_PASS} right passes.</p>
      <p>Six come from the lessons of this step and six are puzzles you have not seen. You can leave and carry on later.</p>
      {state?.test && <p class="muted">{state.passed ? 'You have passed it.' : 'Not passed yet.'} Last time: {state.test.ok} of {state.test.of}.</p>}
      {error && <Feedback tone="warn" title="Not ready">{error}</Feedback>}
      <Button variant="primary" block disabled={busy} onClick={() => void start()}>{busy ? 'Getting it ready' : state?.test ? 'Take it again' : 'Start the test'}</Button>
    </Page>
  );
}
