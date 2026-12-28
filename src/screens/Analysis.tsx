import { useEffect, useMemo, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { replay } from '../core/chess';
import { keyPlies } from '../core/reviewSays';
import type { Game, GameReview } from '../core/types';
import { Board } from '../ui/Board';
import { Progress } from '../ui/common';
import { BarButton, Bubble, GameFrame } from '../ui/GameFrame';
import { Mistakes } from '../ui/Mistakes';
import { MoveNav } from '../ui/MoveNav';
import { useDeep } from '../ui/review/deep';
import { Summary } from '../ui/review/Summary';
import { View } from '../ui/review/View';
import { dropReview, reviewJob, saveReview } from '../ui/reviewJob';
import '../styles/review.css';

/** A summary, one view of the moves, and your mistakes to practise. */
function Viewer({ game, review }: { game: Game; review: GameReview }) {
  const { fens, sans } = useMemo(() => replay(game.startFen, game.moves), [game.id]);
  const [screen, setScreen] = useState<'summary' | 'view' | 'practice'>('summary');
  const [at, setAt] = useState(0);
  const keys = useMemo(() => keyPlies(game, review, fens), [game.id, game.mine, review]);
  const deep = useDeep(game, review, fens.length);
  const summary = () => setScreen('summary');
  const open = (ply: number) => { setAt(Math.max(0, Math.min(sans.length, ply))); setScreen('view'); };

  if (screen === 'practice') return <Mistakes game={game} review={review} onBack={summary} />;
  if (screen === 'view') {
    return <View game={game} review={review} fens={fens} sans={sans} at={at} setAt={setAt} keys={keys} busy={deep.running} onSummary={summary} />;
  }
  return <Summary game={game} review={review} fens={fens} deep={deep.box} onOpen={open} onStart={() => open(keys[0] ?? 0)} onPractise={() => setScreen('practice')} />;
}

export function Analysis({ id }: { id: string }) {
  const game = useStore().data.games[id];
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [run, setRun] = useState(0);
  const needs = !!game && !game.review;

  useEffect(() => {
    if (!needs) return;
    // The result card may already have this run under way.
    const current = store.data.games[id]!;
    const job = reviewJob(current);
    setError('');
    setProgress(job.progress);
    job.listen = setProgress;
    job.done.then((r) => saveReview(current, r, setProgress, job.abort.signal))
      .catch((e: Error) => { if (e.name !== 'AbortError') setError(e.message); });
    return () => dropReview();
  }, [id, run]);

  if (!game) { go('/you', true); return null; }
  if (game.review) return <Viewer key={id} game={game} review={game.review} />;
  const fens = replay(game.startFen, game.moves).fens;
  return (
    <GameFrame compact talk title="Game review" sub={`${game.white} vs ${game.black}`} onBack={() => back('/you')}
      nav={<MoveNav startFen={game.startFen} sans={[]} at={0} onPick={() => {}} empty={game.opening ?? ' '} />}
      board={<Board fen={fens[fens.length - 1]!} orientation={game.userColor} />}
      message={error
        ? <Bubble who="coach" tone="bad" title="Review failed">{error}</Bubble>
        : <><Bubble who="coach" title="Looking through your game">{Math.round(progress * 100)}% done</Bubble><Progress value={progress} /></>}
      bar={error
        ? <BarButton icon="refresh" label="Try again" accent onClick={() => setRun(run + 1)} />
        : <BarButton icon="close" label="Cancel" onClick={() => back('/you')} />} />
  );
}
