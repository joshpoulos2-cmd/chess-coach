import { useEffect, useRef, useState } from 'preact/hooks';
import { back, store, useStore } from '../app';
import { dayFraction, nextSquare, streakTarget } from '../core/practice';
import { fetchPuzzle } from '../core/puzzleData';
import { recordPuzzle, recordSolved, seenPuzzles } from '../core/record';
import { play } from '../core/sound';
import { dayKey } from '../core/stats';
import type { Color, Puzzle } from '../core/types';
import { BoardScreen, Button, Feedback, Loading, Segmented } from '../ui/common';
import { MissList, MissView } from '../ui/Misses';
import { PuzzleSolver } from '../ui/PuzzleSolver';

const saveBest = (key: string, score: number) =>
  store.commit((tx) => { if (score > (tx.profile.best?.[key] ?? 0)) tx.profile.best = { ...tx.profile.best, [key]: score }; });

export function Streak() {
  const best = useStore().data.profile.best?.streak ?? 0;
  const [phase, setPhase] = useState<'ready' | 'run' | 'over'>('ready');
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [score, setScore] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const [error, setError] = useState('');
  const tally = useRef({ score: 0, missed: false });
  const misses = useRef<Puzzle[]>([]);
  const [going, setGoing] = useState<Puzzle | null>(null);

  const load = () => {
    if (tally.current.missed) return setPhase('over');
    setPuzzle(null);
    fetchPuzzle({ target: streakTarget(store.data.profile.elo.puzzle, tally.current.score), seen: seenPuzzles(store.data.log) })
      .then(setPuzzle, (e: Error) => { setError(e.message); setPhase('ready'); });
  };
  const start = () => {
    tally.current = { score: 0, missed: false };
    misses.current = [];
    setScore(0); setSkipped(false); setError('');
    setPhase('run');
    load();
  };

  if (going) return <MissView puzzle={going} onDone={() => setGoing(null)} />;
  if (phase === 'run' && puzzle) {
    return (
      <PuzzleSolver
        key={puzzle.id} puzzle={puzzle} strict revealTheme={false} title={`Streak ${score}`} sub={`Best ${Math.max(best, score)}`}
        onBack={() => back('/puzzles')} onSkip={skipped ? undefined : () => { setSkipped(true); load(); }}
        onResult={(r) => {
          if (r.wrong) { tally.current.missed = true; misses.current.push(puzzle); }
          else { setScore(++tally.current.score); void saveBest('streak', tally.current.score); }
          void recordPuzzle(store, puzzle, { ok: !r.wrong, ms: r.ms, mode: 'streak' });
        }}
        onNext={load}
      />
    );
  }
  return (
    <BoardScreen
      title="Puzzle Streak" onBack={() => back('/puzzles')} board={<div class="board" />}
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

export function Daily() {
  const p = useStore().data.profile;
  const [date] = useState(() => dayKey());
  const daily = p.daily?.date === date ? p.daily : null;
  const [error, setError] = useState('');

  useEffect(() => {
    if (daily) return;
    const fraction = dayFraction(date);
    fetchPuzzle({ target: store.data.profile.elo.puzzle, seen: seenPuzzles(store.data.log), rng: () => fraction }).then(
      (puzzle) => void store.commit((tx) => { if (tx.profile.daily?.date !== date) tx.profile.daily = { date, puzzle }; }),
      (e: Error) => setError(e.message));
  }, [date, !!daily]);

  if (!daily) {
    return (
      <BoardScreen title="Daily puzzle" onBack={() => back('/puzzles')} board={<div class="board" />}
        panel={error ? <Feedback tone="warn" title="Could not load">{error}</Feedback> : <Loading />} actions={null} />
    );
  }
  return (
    <PuzzleSolver
      key={daily.puzzle.id} puzzle={daily.puzzle} title="Daily puzzle" sub={daily.done ? 'Done for today' : undefined}
      onBack={() => back('/puzzles')} nextLabel="Done" onNext={() => back('/puzzles')}
      onResult={(r) => {
        if (store.data.profile.daily?.done) return;
        void recordPuzzle(store, daily.puzzle, { ok: !r.wrong && !r.hint, ms: r.ms, mode: 'daily' });
        void store.commit((tx) => { if (tx.profile.daily) tx.profile.daily = { ...tx.profile.daily, done: true }; });
      }}
      onSolved={(clean) => void recordSolved(store, daily.puzzle.id, clean)}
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
