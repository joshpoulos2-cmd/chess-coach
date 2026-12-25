import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { openingNote, pathOpenings } from '../core/path';
import { Mistakes } from '../ui/Mistakes';
import { back, go, store, useStore } from '../app';
import { Chess } from 'chess.js';
import { replay, tryMove } from '../core/chess';
import { loadEco, openingName } from '../core/eco';
import { getEngine } from '../core/engine';
import { newCard } from '../core/srs';
import { acceptedMoves, analyseGame, biggestMistakes } from '../core/review';
import { CLASS_NAME, CLASS_ORDER, isError, isSlip, performance, phaseOf, PHASES } from '../core/classify';
import type { Card, Color, Game, GameReview } from '../core/types';
import { AidsSheet } from '../ui/AidsSheet';
import { ClassIcon } from '../ui/badges';
import { EvalBar } from '../ui/EvalBar';
import { Explorer } from '../ui/Explorer';
import { analyseLink } from '../core/position';
import { Overlay } from '../ui/Overlay';
import { Story } from '../ui/Story';
import { captures, PlayerRow } from '../ui/PlayerRow';
import { marks, useLive } from '../ui/useLive';
import { Board } from '../ui/Board';
import { BoardScreen, Button, Feedback, Progress } from '../ui/common';
import { EvalGraph } from '../ui/EvalGraph';
import { Spoken } from '../ui/Speak';

export async function runReview(game: Game, progress: (f: number) => void, signal: AbortSignal) {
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

/** Counts of each grade, accuracy and an estimate by phase, for both players. */
function Summary({ game, review, fens }: { game: Game; review: GameReview; fens: string[] }) {
  const sides = game.userColor === 'white' ? (['w', 'b'] as const) : (['b', 'w'] as const);
  const movesOf = (side: 'w' | 'b', phase?: string) => review.moves.filter((_, i) =>
    fens[i]!.split(' ')[1] === side && (!phase || phaseOf(fens[i]!) === phase));
  const estimate = (side: 'w' | 'b', phase: string) => {
    const mine = movesOf(side, phase);
    return mine.length < 5 ? 'Short' : performance(mine.reduce((s, m) => s + m.accuracy, 0) / mine.length);
  };
  const note = openingNote(game, pathOpenings(useStore().data.profile));
  return (
    <>
      {note && <p class="muted small">{note}</p>}
      <table class="counts">
        <thead><tr><th>{game.white} vs {game.black}</th><th>You</th><th>Them</th></tr></thead>
        <tbody>
          <tr><th>Accuracy</th>{sides.map((s) => <td key={s}>{review.accuracy[s === 'w' ? 'white' : 'black']}%</td>)}</tr>
          {CLASS_ORDER.filter((c) => review.moves.some((m) => m.cls === c)).map((c) => (
            <tr key={c}>
              <th><span><ClassIcon cls={c} size={16} />{CLASS_NAME[c]}</span></th>
              {sides.map((s) => <td key={s}>{movesOf(s).filter((m) => m.cls === c).length}</td>)}
            </tr>
          ))}
          {PHASES.filter((ph) => review.moves.some((_, i) => phaseOf(fens[i]!) === ph)).map((ph) => (
            <tr key={ph}><th>{ph[0]!.toUpperCase() + ph.slice(1)} play</th>{sides.map((s) => <td key={s}>{estimate(s, ph)}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <p class="muted small">Phase figures are a rough Elo estimate from how accurate those moves were.</p>
    </>
  );
}

function Viewer({ game, review }: { game: Game; review: GameReview }) {
  const [practice, setPractice] = useState(false);
  const { fens, sans } = useMemo(() => replay(game.startFen, game.moves), [game.id]);
  const [at, setAt] = useState(0);
  const black = game.startFen.split(' ')[1] === 'b' ? 1 : 0;
  const [showBest, setShowBest] = useState(false);
  const [aidsOpen, setAidsOpen] = useState(false);
  const [explore, setExplore] = useState(false);
  const aids = useStore().data.profile.settings.studyAids;
  const list = useRef<HTMLDivElement>(null);
  const move = at > 0 ? review.moves[at - 1] : null;
  const pick = (i: number) => { setAt(Math.max(0, Math.min(sans.length, i))); setShowBest(false); };
  useEffect(() => { list.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); }, [at]);

  const better = move && move.uci !== move.best && move.best;
  const viewingBest = showBest && better;
  const uci = at > 0 ? game.moves[at - 1]! : null;
  const shown = viewingBest ? fens[at - 1]! : fens[at]!;
  const live = useLive(viewingBest ? null : shown, aids);
  const acc = review.accuracy[game.userColor];
  const count = review.moves.filter((m, i) => isError(m.cls) && fens[i]!.split(' ')[1] === game.userColor[0]).length;

  // Your slips worth a second look, in the order they happened.
  const slips = review.moves.flatMap((m, i) => (isSlip(m.cls) && fens[i]!.split(' ')[1] === game.userColor[0] ? [i + 1] : []));
  const nextSlip = slips.find((i) => i > at) ?? slips[0];
  const top: Color = game.userColor === 'white' ? 'black' : 'white';
  const material = captures(game.startFen, game.moves.slice(0, viewingBest ? at - 1 : at));
  const row = (side: Color) => (
    <PlayerRow name={side === 'white' ? game.white : game.black} color={side} taken={material.taken[side]} lead={material.lead[side]} />
  );

  if (practice) return <Mistakes game={game} review={review} onBack={() => setPractice(false)} />;

  return (
    <>
    <BoardScreen
      title={game.opening ?? 'Game review'} sub={`Your accuracy ${acc}%, ${count} ${count === 1 ? 'mistake' : 'mistakes'}`}
      onBack={() => back('/you')}
      right={<Button variant={explore ? 'primary' : 'ghost'} icon="learn" label="Explorer" onClick={() => setExplore(!explore)} />}
      above={<><EvalBar value={live.a ?? review.evals[at]!} orientation={game.userColor} on={aids.bar} />{row(top)}</>}
      board={<Board
        fen={shown} orientation={game.userColor}
        lastMove={!viewingBest && uci ? [uci.slice(0, 2), uci.slice(2, 4)] : null}
        arrows={viewingBest ? [{ from: move.best.slice(0, 2), to: move.best.slice(2, 4) }] : []}>
        {!viewingBest && <Overlay orientation={game.userColor} {...marks(shown, game.userColor, aids, live.a, live.threat)}
          badge={aids.feedback && move && uci ? { square: uci.slice(2, 4), cls: move.cls } : null} />}
      </Board>}
      below={explore ? null : row(game.userColor)}
      panel={explore ? <Explorer startFen={game.startFen} moves={game.moves.slice(0, viewingBest ? at - 1 : at)}
        onPlay={(u) => {
          if (!viewingBest && u === game.moves[at]) return pick(at + 1);
          const after = new Chess(shown);
          tryMove(after, u);
          go(analyseLink(after.fen()));
        }} /> : <>
        {at === 0 && <Story game={game} review={review} fens={fens} onPick={pick} />}
        <Spoken text={move ? `${sans[at - 1]}. ${move.note}` : ''} />
        <EvalGraph evals={review.evals} at={at} onPick={pick} />
        {sans.length > 0 && <div class="movestrip" ref={list}>
          {sans.map((san, i) => (
            <>
              {((i + black) % 2 === 0 || i === 0) && <span>{Math.floor((i + black) / 2) + 1}{(i + black) % 2 ? '...' : '.'}</span>}
              <button type="button" class={at === i + 1 ? 'on' : ''} onClick={() => pick(i + 1)}>
                <i class={`dot ${review.moves[i]!.cls}`} />{san}
              </button>
            </>
          ))}
        </div>}
        {move
          ? <Feedback tone={move.cls === 'blunder' || move.cls === 'mistake' || move.cls === 'miss' ? 'bad' : move.cls === 'inaccuracy' ? 'warn' : 'info'}
              title={`${sans[at - 1]}: ${CLASS_NAME[move.cls]}`}>
              {move.note}
              {better && <> <button type="button" class="chip good" onClick={() => setShowBest(!showBest)}>
                {showBest ? 'Back to the game' : `Show ${move.bestSan}`}</button></>}
            </Feedback>
          : <>
              {count > 0 && <Button onClick={() => setPractice(true)}>Learn from your mistakes</Button>}
              <Summary game={game} review={review} fens={fens} />
            </>}
      </>}
      actions={<>
        <Button icon="aids" label="Aids" onClick={() => setAidsOpen(true)} />
        <Button icon="back" label="Previous move" disabled={at === 0} onClick={() => pick(at - 1)} />
        <Button icon="next" label="Next move" disabled={at === sans.length} onClick={() => pick(at + 1)} />
        <Button icon="search" label="Analyse" onClick={() => go(`/board/game/${encodeURIComponent(game.id)}/${at}`)} />
        {nextSlip && <Button variant="primary" onClick={() => pick(nextSlip)}>Next slip</Button>}
      </>}
    />
    {aidsOpen && <AidsSheet aids={aids} onClose={() => setAidsOpen(false)}
      onChange={(next) => void store.commit((tx) => { tx.profile.settings.studyAids = next; })} />}
    </>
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
