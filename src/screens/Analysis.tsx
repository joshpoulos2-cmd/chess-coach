import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { replay } from '../core/chess';
import { loadEco, openingName } from '../core/eco';
import { getEngine } from '../core/engine';
import { newCard } from '../core/srs';
import { acceptedMoves, analyseGame, biggestMistakes } from '../core/review';
import type { Card, Game, GameReview } from '../core/types';
import { Board } from '../ui/Board';
import { BoardScreen, Button, Feedback, Progress } from '../ui/common';
import { EvalGraph } from '../ui/EvalGraph';

async function runReview(game: Game, progress: (f: number) => void, signal: AbortSignal) {
  const engine = getEngine();
  const eco = await loadEco();
  const review = await analyseGame(engine, game.startFen, game.moves, (k) => !!eco[k],
    (done, total) => progress((done / total) * 0.92), signal);
  const { fens } = replay(game.startFen, game.moves);
  const cards: Card[] = [];
  const worst = biggestMistakes(review, game.startFen, game.userColor);
  for (const [n, i] of worst.entries()) {
    const move = review.moves[i]!;
    const accept = await acceptedMoves(engine, fens[i]!, signal);
    if (!accept.length) continue;
    const best = accept[0]!;
    cards.push(newCard(`m:${game.id}:${i}`, { kind: 'mistake', fen: fens[i]!, accept, best, note: move.note, gameId: game.id }));
    progress(0.92 + (0.08 * (n + 1)) / worst.length);
  }
  const opening = openingName(eco, fens);
  await store.commit((tx) => {
    tx.game({ ...(tx.data.games[game.id] ?? game), review, ...(opening ? { opening } : {}) });
    for (const c of cards) if (!tx.data.cards[c.id]) tx.card(c);
  });
}

function Viewer({ game, review }: { game: Game; review: GameReview }) {
  const { fens, sans } = useMemo(() => replay(game.startFen, game.moves), [game.id]);
  const [at, setAt] = useState(0);
  const [showBest, setShowBest] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const move = at > 0 ? review.moves[at - 1] : null;
  const pick = (i: number) => { setAt(Math.max(0, Math.min(sans.length, i))); setShowBest(false); };
  useEffect(() => { list.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); }, [at]);

  const better = move && move.uci !== move.best && move.best;
  const viewingBest = showBest && better;
  const uci = at > 0 ? game.moves[at - 1]! : null;
  const acc = review.accuracy[game.userColor];
  const count = review.moves.filter((m, i) => (m.cls === 'mistake' || m.cls === 'blunder')
    && fens[i]!.split(' ')[1] === game.userColor[0]).length;

  // Your slips worth a second look, in the order they happened.
  const slips = review.moves.flatMap((m, i) => (['inaccuracy', 'mistake', 'blunder'].includes(m.cls)
    && fens[i]!.split(' ')[1] === game.userColor[0] ? [i + 1] : []));
  const nextSlip = slips.find((i) => i > at) ?? slips[0];

  return (
    <BoardScreen
      title={game.opening ?? 'Game review'} sub={`Your accuracy ${acc}%, ${count} ${count === 1 ? 'mistake' : 'mistakes'}`}
      onBack={() => back('/you')}
      board={<Board
        fen={viewingBest ? fens[at - 1]! : fens[at]!} orientation={game.userColor}
        lastMove={!viewingBest && uci ? [uci.slice(0, 2), uci.slice(2, 4)] : null}
        arrows={viewingBest ? [{ from: move.best.slice(0, 2), to: move.best.slice(2, 4) }] : []} />}
      panel={<>
        <EvalGraph evals={review.evals} at={at} onPick={pick} />
        {move
          ? <Feedback tone={move.cls === 'blunder' || move.cls === 'mistake' ? 'bad' : move.cls === 'inaccuracy' ? 'warn' : 'info'}
              title={`${sans[at - 1]}: ${move.cls}`}>
              {move.note}
              {better && <> <button type="button" class="chip good" onClick={() => setShowBest(!showBest)}>
                {showBest ? 'Back to the game' : `Show ${move.bestSan}`}</button></>}
            </Feedback>
          : <Feedback title={`${game.white} vs ${game.black}`}>Step through the moves. Dots mark how good each one was.</Feedback>}
        <div class="moves" ref={list}>
          {sans.map((san, i) => (
            <>
              {i % 2 === 0 && <span>{i / 2 + 1}.</span>}
              <button type="button" class={at === i + 1 ? 'on' : ''} onClick={() => pick(i + 1)}>
                <i class={`dot ${review.moves[i]!.cls}`} />{san}
              </button>
            </>
          ))}
        </div>
      </>}
      actions={<>
        <Button icon="first" label="Start" onClick={() => pick(0)} />
        <Button icon="back" label="Previous move" onClick={() => pick(at - 1)} />
        <Button icon="next" label="Next move" onClick={() => pick(at + 1)} />
        <Button icon="last" label="End" onClick={() => pick(sans.length)} />
        {nextSlip && <Button variant="primary" onClick={() => pick(nextSlip)}>Next slip</Button>}
      </>}
    />
  );
}

export function Analysis({ id }: { id: string }) {
  const game = useStore().data.games[id];
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [run, setRun] = useState(0);
  const needs = !!game && !game.review;

  useEffect(() => {
    if (!needs) return;
    const abort = new AbortController();
    setError('');
    setProgress(0);
    runReview(store.data.games[id]!, setProgress, abort.signal)
      .catch((e: Error) => { if (e.name !== 'AbortError') setError(e.message); });
    return () => abort.abort();
  }, [id, run]);

  if (!game) { go('/you', true); return null; }
  if (game.review) return <Viewer key={id} game={game} review={game.review} />;
  const fens = replay(game.startFen, game.moves).fens;
  return (
    <BoardScreen title="Game review" sub={`${game.white} vs ${game.black}`} onBack={() => back('/you')}
      board={<Board fen={fens[fens.length - 1]!} orientation={game.userColor} />}
      panel={error
        ? <Feedback tone="warn" title="Review failed">{error}</Feedback>
        : <><Feedback title="Analysing your game">{Math.round(progress * 100)}% done</Feedback><Progress value={progress} /></>}
      actions={error
        ? <Button variant="primary" onClick={() => setRun(run + 1)}>Try again</Button>
        : <Button onClick={() => back('/you')}>Cancel</Button>} />
  );
}
