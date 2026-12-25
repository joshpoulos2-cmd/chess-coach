import { useEffect, useRef, useState } from 'preact/hooks';
import { back, store, useStore } from '../app';
import { fetchPuzzle } from '../core/puzzleData';
import { recordPuzzle, seenPuzzles } from '../core/record';
import type { Puzzle } from '../core/types';
import { BoardScreen, Button, Feedback, Loading, Segmented } from '../ui/common';
import { MissList, MissView } from '../ui/Misses';
import { MiniBoard } from '../ui/MiniBoard';
import { PuzzleSolver } from '../ui/PuzzleSolver';

/** Something to look at before the clock starts. */
const FORK = 'r3k3/2N5/8/8/8/8/5PPP/6K1 w - - 0 1';
type Minutes = 3 | 5;
// Kept while the app is open.
let chosen: Minutes = 3;

export function Rush() {
  const profile = useStore().data.profile;
  const [minutes, setMinutes] = useState<Minutes>(chosen);
  const SECONDS = minutes * 60;
  // The 3 minute best keeps its original field.
  const best = minutes === 3 ? profile.rushBest : profile.best?.rush5 ?? 0;
  const [phase, setPhase] = useState<'ready' | 'run' | 'over'>('ready');
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [score, setScore] = useState(0);
  const [strikes, setStrikes] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [error, setError] = useState('');
  const tally = useRef({ score: 0, strikes: 0, end: 0 });
  const missed = useRef<Puzzle[]>([]);
  const [going, setGoing] = useState<Puzzle | null>(null);

  const finish = () => {
    setPhase('over');
    void store.commit((tx) => {
      const score = tally.current.score;
      if (minutes === 3) tx.profile.rushBest = Math.max(tx.profile.rushBest, score);
      else tx.profile.best = { ...tx.profile.best, rush5: Math.max(tx.profile.best?.rush5 ?? 0, score) };
    });
  };

  const load = () => {
    if (tally.current.strikes >= 3) return finish();
    const target = Math.max(400, Math.min(600, store.data.profile.elo.puzzle - 400)) + tally.current.score * 60;
    fetchPuzzle({ target, seen: seenPuzzles(store.data.log) }).then(setPuzzle, (e: Error) => { setError(e.message); setPhase('ready'); });
  };

  const start = () => {
    tally.current = { score: 0, strikes: 0, end: Date.now() + SECONDS * 1000 };
    missed.current = [];
    setScore(0); setStrikes(0); setLeft(SECONDS); setPuzzle(null); setError('');
    setPhase('run');
    load();
  };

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
