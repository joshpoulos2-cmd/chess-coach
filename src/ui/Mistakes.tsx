import { useEffect, useRef, useState } from 'preact/hooks';
import { replay, sanOf, tryMove } from '../core/chess';
import { CLASS_NAME, isError } from '../core/classify';
import { getEngine } from '../core/engine';
import { listPlace, pause, pausedAt, unpause } from '../core/paused';
import { goodEnough } from '../core/practice';
import { play } from '../core/sound';
import { store } from '../app';
import type { Game, GameReview } from '../core/types';
import { Chess } from 'chess.js';
import { Board } from './Board';
import { BoardScreen, Button, Feedback } from './common';

/** The half moves (0 based) where you made a mistake or blunder. */
export const yourMistakes = (game: Game, review: GameReview, fens: string[]) =>
  review.moves.flatMap((m, i) => (isError(m.cls) && fens[i]!.split(' ')[1] === game.userColor[0] ? [i] : []));

export function Mistakes({ game, review, onBack }: { game: Game; review: GameReview; onBack: () => void }) {
  const [{ fens, sans, list }] = useState(() => {
    const r = replay(game.startFen, game.moves);
    return { ...r, list: yourMistakes(game, review, r.fens) };
  });
  const keepAs = `mistakes:${game.id}`;
  // Names each mistake by where it is and what was played, so that a new review is not mistaken for the old one.
  const [names] = useState(() => list.map((j) => `${j}:${game.moves[j]}`));
  const [from] = useState(() => listPlace(pausedAt(store.data.profile, keepAs), names));
  const [n, setN] = useState(from?.n ?? 0);
  const [found, setFound] = useState(from?.found ?? 0);
  const [state, setState] = useState<{ k: 'try' } | { k: 'checking' | 'right' | 'wrong'; uci: string } | { k: 'shown' } | { k: 'error' }>({ k: 'try' });
  const abort = useRef(new AbortController());
  useEffect(() => () => abort.current.abort(), []);

  const i = list[n];
  useEffect(() => { if (i === undefined) void unpause(store, keepAs); }, [i === undefined]);
  /** One more right or shown. */
  const settled = (right: number) =>
    void pause(store, keepAs, { fen: '', moves: names.slice(0, n + 1), n: n + 1, found: right });
  if (i === undefined) {
    return (
      <BoardScreen title="Your mistakes" onBack={onBack} board={<Board fen={fens.at(-1)!} orientation={game.userColor} />}
        panel={<Feedback tone="good" title={`You found ${found} of ${list.length}`}>The positions you miss come back in your reviews.</Feedback>}
        actions={<Button variant="primary" onClick={onBack}>Back to the review</Button>} />
    );
  }
  const move = review.moves[i]!;
  const fen = fens[i]!;
  const uci = state.k === 'try' || state.k === 'shown' || state.k === 'error' ? null : state.uci;
  const after = new Chess(fen);
  const tried = uci ? tryMove(after, uci) : null;
  const done = state.k === 'right' || state.k === 'shown';

  const onMove = async (m: string) => {
    setState({ k: 'checking', uci: m });
    try {
      const ok = m !== game.moves[i] && await goodEnough(getEngine(), fen, m, abort.current.signal);
      play(ok ? 'success' : 'fail');
      if (ok) { setFound(found + 1); settled(found + 1); }
      setState({ k: ok ? 'right' : 'wrong', uci: m });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setState({ k: 'error' });
    }
  };

  return (
    <BoardScreen
      title="Your mistakes" sub={`${n + 1} of ${list.length}`} onBack={onBack} turn={state.k === 'try' ? game.userColor : undefined}
      board={<Board fen={tried ? after.fen() : fen} orientation={game.userColor}
        lastMove={tried ? [tried.from, tried.to] : null}
        arrows={state.k === 'shown' ? [{ from: move.best.slice(0, 2), to: move.best.slice(2, 4) }] : []}
        movable={state.k === 'try' ? game.userColor : false} onMove={(m) => void onMove(m)} />}
      panel={
        state.k === 'checking' ? <Feedback title={`Checking ${tried?.san ?? ''}`}>One moment.</Feedback>
          : state.k === 'right' ? <Feedback tone="good" title={`${tried!.san} is better`}>You played {sans[i]} in the game.</Feedback>
          : state.k === 'wrong' ? <Feedback tone="bad" title="Not good enough yet">{uci === game.moves[i] ? 'That is the move from the game.' : 'There is a clearly stronger move.'}</Feedback>
          : state.k === 'shown' ? <Feedback title={`${sanOf(fen, move.best)} was stronger`}>{move.note}</Feedback>
          : state.k === 'error' ? <Feedback tone="warn" title="Could not check that">Try the move again.</Feedback>
          : <Feedback title="Find a better move">You played {sans[i]}, {CLASS_NAME[move.cls].toLowerCase()}.</Feedback>
      }
      actions={<>
        {(state.k === 'wrong' || state.k === 'error') && <Button onClick={() => setState({ k: 'try' })}>Try again</Button>}
        {!done && <Button icon="eye" disabled={state.k === 'checking'} onClick={() => { setState({ k: 'shown' }); settled(found); }}>Show it</Button>}
        {done && <Button variant="primary" onClick={() => { setN(n + 1); setState({ k: 'try' }); }}>{n + 1 === list.length ? 'Finish' : 'Next'}</Button>}
      </>}
    />
  );
}
