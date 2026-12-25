import { useEffect, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { puzzleById } from '../core/puzzleData';
import { history } from '../core/puzzleStats';
import { recordRetry } from '../core/record';
import { themeLabel } from '../core/stats';
import { mainTheme } from '../core/themes';
import type { LogEntry, Puzzle } from '../core/types';
import { Board } from '../ui/Board';
import { Button, List, Page, Row, Segmented } from '../ui/common';
import { Icon } from '../ui/icons';
import { PuzzleShell, ScoreCard } from '../ui/PuzzleShell';
import { PuzzleSolver } from '../ui/PuzzleSolver';
import '../styles/puzzles.css';

type Entry = Extract<LogEntry, { k: 'puzzle' }>;
const PAGE = 40;
const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const nameOf = (e: Entry) => themeLabel(mainTheme(e.themes) ?? e.themes[0] ?? 'Puzzle');

/** Plays a list of old puzzles one after another. Nothing here is rated. */
function Retry({ queue, onDone }: { queue: Entry[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [error, setError] = useState('');
  const entry = queue[i]!;
  const next = () => (i + 1 < queue.length ? setI(i + 1) : onDone());

  useEffect(() => {
    setPuzzle(null);
    setError('');
    puzzleById(entry.pid, entry.rating).then(
      (p) => (p ? setPuzzle(p) : setError('This puzzle is no longer in the app.')),
      (e: Error) => setError(e.message));
  }, [entry.pid]);

  const sub = `Retry ${i + 1} of ${queue.length}. Does not change your Elo`;
  if (!puzzle || puzzle.id !== entry.pid) {
    return (
      <PuzzleShell title="History" sub={sub} onBack={onDone} board={<Board fen="8/8/8/8/8/8/8/8 w - - 0 1" orientation="white" />}
        head={<strong>{error ? 'No puzzle yet' : 'Finding the puzzle'}</strong>} say={error && <p>{error}</p>} card={<ScoreCard />} actions={error ? <Button variant="primary" onClick={next}>Next</Button> : null} />
    );
  }
  return (
    <PuzzleSolver key={puzzle.id} puzzle={puzzle} title="History" sub={sub} onBack={onDone}
      onResult={(r) => void recordRetry(store, puzzle, !r.wrong && !r.hint, r.ms)}
      onNext={next} nextLabel={i + 1 < queue.length ? 'Next' : 'Done'} />
  );
}

export function PuzzleHistory() {
  const { log } = useStore().data;
  const [only, setOnly] = useState<'all' | 'failed'>('all');
  const [shown, setShown] = useState(PAGE);
  const [queue, setQueue] = useState<Entry[] | null>(null);
  if (queue) return <Retry queue={queue} onDone={() => setQueue(null)} />;

  const all = history(log);
  const failed = all.filter((e) => !e.ok);
  const list = only === 'all' ? all : failed;
  return (
    <Page title="Puzzle history" back={() => back('/puzzles')}>
      <Segmented label="Show" value={only} onChange={(v) => { setOnly(v); setShown(PAGE); }}
        options={[['all', `All ${all.length}`], ['failed', `Failed ${failed.length}`]]} />
      {failed.length > 0 && <Button variant="primary" block icon="refresh" onClick={() => setQueue(failed.slice(0, 20))}>
        {`Replay failed (${Math.min(20, failed.length)})`}
      </Button>}
      {!list.length && (
        <>
          <p class="muted">{only === 'all' ? 'Puzzles you try will be listed here.' : 'Nothing failed is waiting. Well done.'}</p>
          <Button onClick={() => go('/puzzles/train')}>Solve puzzles</Button>
        </>
      )}
      {list.length > 0 && (
        <List>
          {list.slice(0, shown).map((e) => (
            <Row key={e.pid} title={nameOf(e)} sub={`Puzzle ${e.rating}, ${day(e.t)}`} onClick={() => setQueue([e])}
              lead={<span class={`mark ${e.ok ? 'ok' : 'no'}`} role="img" aria-label={e.ok ? 'Solved' : 'Failed'}><Icon name={e.ok ? 'check' : 'close'} size={18} /></span>} />
          ))}
        </List>
      )}
      {list.length > shown && <Button onClick={() => setShown(shown + PAGE)}>Show more</Button>}
    </Page>
  );
}
