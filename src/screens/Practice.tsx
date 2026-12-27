import { MiniBoard } from '../ui/MiniBoard';
import { useEffect, useRef, useState } from 'preact/hooks';
import { back, go, leave as leaveFor, store, useStore } from '../app';
import { dailyBand, dailyFraction, validDate } from '../core/dailyPuzzle';
import { nextSquare, streakTarget } from '../core/practice';
import { fetchPuzzle, puzzleAt, puzzleById } from '../core/puzzleData';
import { recordDaily, recordPuzzle, recordSolved, seenPuzzles } from '../core/record';
import { dropRun, readStreak, saveStreak } from '../core/resume';
import { play } from '../core/sound';
import { dayKey } from '../core/stats';
import type { Color, Puzzle } from '../core/types';
import { BoardScreen, Button, Feedback, Loading, Segmented } from '../ui/common';
import { MissList, MissView } from '../ui/Misses';
import { PuzzleSolver } from '../ui/PuzzleSolver';
import { celebrate } from '../ui/Celebrate';

/** Something to look at before the first puzzle. */
const FORK = 'r3k3/2N5/8/8/8/8/5PPP/6K1 w - - 0 1';

const saveBest = (key: string, score: number) =>
  store.commit((tx) => { if (score > (tx.profile.best?.[key] ?? 0)) tx.profile.best = { ...tx.profile.best, [key]: score }; });

export function Streak() {
  const best = useStore().data.profile.best?.streak ?? 0;
  // A run that was under way when the phone closed the app simply carries on.
  const [was] = useState(() => readStreak());
  const [phase, setPhase] = useState<'ready' | 'run' | 'over'>(was ? 'run' : 'ready');
  const [puzzle, setPuzzle] = useState<Puzzle | null>(was?.puzzle ?? null);
  const [score, setScore] = useState(was?.score ?? 0);
  const [skipped, setSkipped] = useState(was?.skipped ?? false);
  const [error, setError] = useState('');
  /** `before` is the best when the run began: beating it is said once, when the run ends. */
  const tally = useRef({ score: was?.score ?? 0, missed: was?.missed ?? false, skipped: was?.skipped ?? false, before: was?.before ?? best });
  const misses = useRef<Puzzle[]>(was?.misses ?? []);
  const [going, setGoing] = useState<Puzzle | null>(null);
  const here = useRef(true);
  const current = useRef<Puzzle | null>(was?.puzzle ?? null);
  const keepRun = () => saveStreak({ ...tally.current, puzzle: current.current, misses: misses.current });

  const load = () => {
    current.current = null;
    if (tally.current.missed) {
      dropRun('streak');
      if (tally.current.score > tally.current.before) celebrate('small');
      return setPhase('over');
    }
    keepRun();
    setPuzzle(null);
    fetchPuzzle({ target: streakTarget(store.data.profile.elo.puzzle, tally.current.score), seen: seenPuzzles(store.data.log) })
      .then((next) => {
        if (!here.current) return;
        current.current = next;
        keepRun();
        setPuzzle(next);
      }, (e: Error) => { setError(e.message); setPhase('ready'); });
  };
  const start = () => {
    tally.current = { score: 0, missed: false, skipped: false, before: store.data.profile.best?.streak ?? 0 };
    misses.current = [];
    setScore(0); setSkipped(false); setError('');
    setPhase('run');
    load();
  };
  // Leaving the screen ends the run. Being closed by the phone does not come through here.
  useEffect(() => {
    if (was && (was.missed || !was.puzzle)) load();
    return () => { here.current = false; dropRun('streak'); };
  }, []);

  if (going) return <MissView puzzle={going} onDone={() => setGoing(null)} />;
  if (phase === 'run' && puzzle) {
    return (
      <PuzzleSolver
        key={puzzle.id} puzzle={puzzle} strict revealTheme={false} title={`Streak ${score}`} sub={`Best ${Math.max(best, score)}`}
        onBack={() => back('/puzzles')} onSkip={skipped ? undefined : () => { tally.current.skipped = true; setSkipped(true); load(); }}
        onResult={(r) => {
          if (r.wrong) { tally.current.missed = true; misses.current.push(puzzle); }
          else { setScore(++tally.current.score); void saveBest('streak', tally.current.score); }
          // Answered: it is not to be had again.
          current.current = null;
          keepRun();
          void recordPuzzle(store, puzzle, { ok: !r.wrong, ms: r.ms, mode: 'streak' });
        }}
        onNext={load}
      />
    );
  }
  return (
    <BoardScreen
      title="Puzzle Streak" onBack={() => back('/puzzles')} board={<div class="board still"><MiniBoard fen={FORK} /></div>}
      panel={
        phase === 'run' ? <Loading /> :
        error ? <Feedback tone="warn" title="Could not start">{error}</Feedback> :
        phase === 'over' ? <>
          <Feedback tone="good" title={`Streak of ${score}`}>Best: {best}. The one you missed is now in your reviews.</Feedback>
          <MissList missed={misses.current} onOpen={setGoing} />
        </> :
        <Feedback title="One miss ends it">No clock. Starts easy, gets harder, and you may skip one. It does not change your Elo. Your best is {best}.</Feedback>
      }
      actions={phase === 'run' ? null : <Button variant="primary" onClick={start}>{phase === 'over' ? 'Play again' : 'Start'}</Button>}
    />
  );
}

/** The puzzle for one date: the one already kept for it, else the one the date picks. */
async function dailyFor(date: string): Promise<Puzzle> {
  const p = store.data.profile;
  if (p.daily?.date === date) return p.daily.puzzle;
  const kept = p.dailies?.[date];
  const found = (kept && await puzzleById(kept.id, kept.rating)) ?? await puzzleAt(dailyBand(date), dailyFraction(date));
  if (!found) throw new Error('No puzzles are available for this day.');
  return found;
}

export function Daily({ date: asked }: { date?: string }) {
  const p = useStore().data.profile;
  const [today] = useState(() => dayKey());
  const date = asked ?? today;
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [error, setError] = useState('');
  const allowed = date === today || !!p.dailies?.[date] || validDate(date, today);

  useEffect(() => {
    if (!allowed) return;
    dailyFor(date).then((found) => {
      setPuzzle(found);
      // Today's puzzle is fixed once shown.
      if (date === today && store.data.profile.daily?.date !== date)
        void store.commit((tx) => { tx.profile.daily = { date, puzzle: found, done: !!tx.profile.dailies?.[date] }; });
    }, (e: Error) => setError(e.message));
  }, [date]);

  if (!allowed) { go('/puzzles/daily/calendar', true); return null; }
  const leave = () => back('/puzzles');
  const days = () => go('/puzzles/daily/calendar');
  const toHome = () => leaveFor((r) => r === '/home' || r === '/', '/home');
  const title = date === today ? 'Daily puzzle' : new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
  if (!puzzle) {
    return (
      <BoardScreen title={title} onBack={leave} board={<div class="board" />}
        panel={error ? <Feedback tone="warn" title="Could not load">{error}</Feedback> : <Loading />} actions={null} />
    );
  }
  const record = p.dailies?.[date];
  return (
    <PuzzleSolver
      key={puzzle.id} puzzle={puzzle} title={title} sub={record?.solved ? 'Solved' : undefined}
      right={<Button variant="ghost" onClick={days}>Past days</Button>}
      onBack={leave} nextLabel="Back to Home" nextShort="Home" onNext={toHome}
      onResult={(r) => {
        // Only the first try of a date is recorded.
        if (store.data.profile.dailies?.[date]) return;
        void recordPuzzle(store, puzzle, { ok: !r.wrong && !r.hint, ms: r.ms, mode: 'daily' });
        void recordDaily(store, date, puzzle, false);
      }}
      onSolved={(clean) => {
        void recordDaily(store, date, puzzle, true);
        void recordSolved(store, puzzle.id, clean);
      }}
    />
  );
}

const SECONDS = 30;

export function Coords() {
  const p = useStore().data.profile;
  const [side, setSide] = useState<Color>('white');
  const [labels, setLabels] = useState(false);
  const [phase, setPhase] = useState<'ready' | 'run' | 'over'>('ready');
  const [target, setTarget] = useState('e4');
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [flash, setFlash] = useState<{ square: string; ok: boolean } | null>(null);
  const run = useRef({ end: 0, score: 0, target: 'e4' });
  const key = `coords-${side}${labels ? '-labels' : ''}`;
  const best = p.best?.[key] ?? 0;

  useEffect(() => {
    if (phase !== 'run') return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((run.current.end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { setPhase('over'); setFlash(null); void saveBest(key, run.current.score); }
    }, 200);
    return () => clearInterval(t);
  }, [phase]);

  const next = () => {
    run.current.target = nextSquare(run.current.target);
    setTarget(run.current.target);
  };
  const start = () => {
    run.current = { end: Date.now() + SECONDS * 1000, score: 0, target: run.current.target };
    setScore(0); setLeft(SECONDS); setFlash(null); setPhase('run');
    next();
  };
  const tap = (square: string) => {
    if (phase !== 'run') return;
    const ok = square === run.current.target;
    setFlash({ square, ok });
    if (!ok) return play('fail');
    play('tick');
    setScore(++run.current.score);
    next();
  };

  const files = side === 'white' ? [...'abcdefgh'] : [...'hgfedcba'];
  const ranks = side === 'white' ? [...'87654321'] : [...'12345678'];
  return (
    <BoardScreen
      title="Coordinates" sub={phase === 'run' ? `Score ${score}` : `Best ${best}`} right={phase === 'run' ? `0:${String(left).padStart(2, '0')}` : undefined}
      onBack={() => back('/puzzles')}
      board={
        <div class="coord-board">
          {ranks.map((r, y) => files.map((f, x) => (
            <button type="button" key={f + r} aria-label={labels ? f + r : 'Square'} data-square={f + r} onClick={() => tap(f + r)}
              class={`${(x + y) % 2 ? 'dark' : 'light'}${flash?.square === f + r ? (flash.ok ? ' right' : ' wrong') : ''}`}>
              {labels && x === 0 && <i class="rank">{r}</i>}
              {labels && y === 7 && <i class="file">{f}</i>}
            </button>
          )))}
        </div>
      }
      panel={phase === 'run' ? <div class="coord-target">{target}</div> : (
        <>
          {phase === 'over'
            ? <Feedback tone="good" title={`${score} squares`}>Best: {Math.max(best, score)}.</Feedback>
            : <Feedback title="Tap the named square">Thirty seconds. {side === 'white' ? 'White' : 'Black'} is at the bottom.</Feedback>}
          <Segmented label="Side" value={side} onChange={(v) => { setSide(v); setPhase('ready'); }} options={[['white', 'White side'], ['black', 'Black side']]} />
          <Segmented label="Coordinates" value={labels ? 'labels' : 'plain'} onChange={(v) => { setLabels(v === 'labels'); setPhase('ready'); }} options={[['plain', 'Plain board'], ['labels', 'With coordinates']]} />
        </>
      )}
      actions={phase === 'run' ? <Button onClick={() => { setPhase('ready'); setFlash(null); }}>Stop</Button>
        : <Button variant="primary" onClick={start}>{phase === 'over' ? 'Play again' : 'Start'}</Button>}
    />
  );
}
