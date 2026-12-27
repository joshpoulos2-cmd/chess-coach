import { useEffect, useRef, useState } from 'preact/hooks';
import { back, store, useStore } from '../app';
import { fetchPuzzle } from '../core/puzzleData';
import { recordPuzzle, seenPuzzles } from '../core/record';
import { dropRun, readRush, saveRush } from '../core/resume';
import type { Puzzle } from '../core/types';
import { BoardScreen, Button, Feedback, Loading, Segmented } from '../ui/common';
import { MissList, MissView } from '../ui/Misses';
import { MiniBoard } from '../ui/MiniBoard';
import { PuzzleSolver } from '../ui/PuzzleSolver';
import { celebrate } from '../ui/Celebrate';

/** Something to look at before the clock starts. */
const FORK = 'r3k3/2N5/8/8/8/8/5PPP/6K1 w - - 0 1';
type Minutes = 3 | 5;
// Kept while the app is open.
let chosen: Minutes = 3;

const secondsTo = (end: number) => Math.max(0, Math.ceil((end - Date.now()) / 1000));

export function Rush() {
  const profile = useStore().data.profile;
  // A run that was under way when the phone closed the app carries on. Its clock never stopped.
  const [was] = useState(() => readRush());
  const [minutes, setMinutes] = useState<Minutes>(() => (was ? (chosen = was.minutes) : chosen));
  const SECONDS = minutes * 60;
  // The 3 minute best keeps its original field.
  const best = minutes === 3 ? profile.rushBest : profile.best?.rush5 ?? 0;
  const [phase, setPhase] = useState<'ready' | 'run' | 'over'>(() => (!was ? 'ready' : secondsTo(was.end) && was.strikes < 3 ? 'run' : 'over'));
  const [puzzle, setPuzzle] = useState<Puzzle | null>(was?.puzzle ?? null);
  const [score, setScore] = useState(was?.score ?? 0);
  const [strikes, setStrikes] = useState(was?.strikes ?? 0);
  const [left, setLeft] = useState(() => (was ? secondsTo(was.end) : SECONDS));
  const [error, setError] = useState('');
  const tally = useRef({ score: was?.score ?? 0, strikes: was?.strikes ?? 0, end: was?.end ?? 0 });
  const missed = useRef<Puzzle[]>(was?.misses ?? []);
  const [going, setGoing] = useState<Puzzle | null>(null);
  /** False once the run is over or the screen has been left, so that nothing late brings it back. */
  const running = useRef(!!was);
  const current = useRef<Puzzle | null>(was?.puzzle ?? null);
  const keepRun = () => saveRush({ minutes, ...tally.current, puzzle: current.current, misses: missed.current });

  const finish = () => {
    running.current = false;
    setPhase('over');
    const p = store.data.profile;
    if (tally.current.score > (minutes === 3 ? p.rushBest : p.best?.rush5 ?? 0)) celebrate('small');
    void store.commit((tx) => {
      const score = tally.current.score;
      if (minutes === 3) tx.profile.rushBest = Math.max(tx.profile.rushBest, score);
      else tx.profile.best = { ...tx.profile.best, rush5: Math.max(tx.profile.best?.rush5 ?? 0, score) };
      // Kept until the best score is on disk.
    }).then(() => { if (!running.current) dropRun('rush'); });
  };

  const load = () => {
    current.current = null;
    if (tally.current.strikes >= 3) return finish();
    keepRun();
    const target = Math.max(400, Math.min(600, store.data.profile.elo.puzzle - 400)) + tally.current.score * 60;
    fetchPuzzle({ target, seen: seenPuzzles(store.data.log) }).then((next) => {
      if (!running.current) return;
      current.current = next;
      keepRun();
      setPuzzle(next);
    }, (e: Error) => { setError(e.message); setPhase('ready'); });
  };

  const start = () => {
    tally.current = { score: 0, strikes: 0, end: Date.now() + SECONDS * 1000 };
    missed.current = [];
    running.current = true;
    setScore(0); setStrikes(0); setLeft(SECONDS); setPuzzle(null); setError('');
    setPhase('run');
    load();
  };

  // Leaving the screen ends the run. Being closed by the phone does not come through here.
  useEffect(() => {
    if (was) {
      if (phase === 'over') finish();
      else if (!was.puzzle) load();
    }
    return () => { running.current = false; dropRun('rush'); };
  }, []);

  useEffect(() => {
    if (phase !== 'run') return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((tally.current.end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) finish();
    }, 250);
    return () => clearInterval(t);
  }, [phase]);

  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  if (going) return <MissView puzzle={going} onDone={() => setGoing(null)} />;
  if (phase === 'run' && puzzle) {
    return (
      <PuzzleSolver
        key={puzzle.id} puzzle={puzzle} strict run revealTheme={false} title={`Score ${score}`}
        sub={`${3 - strikes} ${strikes === 2 ? 'life' : 'lives'} left`} right={clock} onBack={() => back('/puzzles')}
        onResult={(r) => {
          if (r.wrong) { missed.current.push(puzzle); setStrikes(++tally.current.strikes); }
          else setScore(++tally.current.score);
          // Answered: it is not to be had again.
          current.current = null;
          keepRun();
          void recordPuzzle(store, puzzle, { ok: !r.wrong, ms: r.ms, mode: 'rush' });
        }}
        onNext={load}
      />
    );
  }
  return (
    <BoardScreen
      title="Puzzle Rush" onBack={() => back('/puzzles')} board={<div class="board still"><MiniBoard fen={FORK} /></div>}
      panel={phase === 'run' ? <Loading /> : (
        <>
          {error ? <Feedback tone="warn" title="Could not start">{error}</Feedback> :
            phase === 'over' ? <Feedback tone="good" title={`You solved ${score}`}>Best: {best}. Missed puzzles are now in your reviews.</Feedback> :
            <Feedback title={`${minutes} minutes, three strikes`}>Puzzles get harder as you go. Unrated. Your best is {best}.</Feedback>}
          {phase === 'over' && <MissList missed={missed.current} onOpen={setGoing} />}
          <Segmented label="Time" value={minutes} options={[[3, '3 minutes'], [5, '5 minutes']]}
            onChange={(v) => { chosen = v; setMinutes(v); setPhase('ready'); }} />
        </>
      )}
      actions={phase === 'run' ? null : <Button variant="primary" onClick={start}>{phase === 'over' ? 'Play again' : 'Start'}</Button>}
    />
  );
}
