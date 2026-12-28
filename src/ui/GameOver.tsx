import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { useStore } from '../app';
import { CLASS_NAME } from '../core/classify';
import { replay } from '../core/chess';
import { gameRatings } from '../core/howPlayed';
import type { Color, Game, GameReview, MoveClass, Result } from '../core/types';
import { yours } from '../core/yours';
import { ClassIcon } from './badges';
import { Button } from './common';
import { Count } from './Count';
import { GameRatingSheet } from './GameRatingSheet';
import { Portrait } from './GameFrame';
import { Icon } from './icons';
import { reviewJob } from './reviewJob';
import '../styles/over.css';

export interface Side { who: string; name: string }
export interface Over {
  result: Result;
  me: Color;
  /** "by checkmate", "on time". */
  how: string;
  /** Rating after a rated game, and how it changed. Null when unrated. */
  rating: { label: string; now: number; delta: number; /** Give or take, until settled. */ sure?: number } | null;
  note?: string;
  /** A coach game's one lesson. */
  lesson?: { text: string; button?: string; go?: () => void };
}

/** Ratings already counted up, so that opening the card again shows where they ended. */
const counted = new WeakSet<object>();

/** The grades worth a count, the least telling one last so that it is the one left out when all are there. */
const COUNTED: MoveClass[] = ['brilliant', 'great', 'best', 'mistake', 'miss', 'blunder'];

function PlayRating({ rating }: { rating: Over['rating'] }) {
  const [from] = useState(() => (!rating || counted.has(rating) ? rating?.now ?? 0 : rating.now - rating.delta));
  useEffect(() => { if (rating) counted.add(rating); }, []);
  const [why, setWhy] = useState(false);
  if (!rating) return <div class="over-fig"><b class="none">Unrated</b><span>Play rating</span></div>;
  const { label, now, delta, sure } = rating;
  return (
    <div class="over-fig">
      <b>
        <Count from={from} to={now} wait={250} />{sure ? '?' : ''}
        <em class={delta > 0 ? 'up' : delta < 0 ? 'down' : ''}>{delta >= 0 ? '+' : ''}{delta}</em>
      </b>
      <span>{label}</span>
      {sure && <button type="button" class="over-why" aria-label="Why the question mark" onClick={() => setWhy(!why)} />}
      {why && <small role="status" onClick={() => setWhy(false)}>Your rating is still settling, so early games move it a lot.</small>}
    </div>
  );
}

/** The review of the game, once it is made. `failed` when it cannot be. */
function useReview(game: Game | undefined) {
  const [made, setMade] = useState<{ id: string; review: GameReview | null } | null>(null);
  const reviewable = !!game && game.moves.length >= 2;
  useEffect(() => {
    if (!reviewable || game.review) return;
    let live = true;
    reviewJob(game).done.then(
      (review) => { if (live) setMade({ id: game.id, review }); },
      (e: Error) => { if (live && e.name !== 'AbortError') setMade({ id: game.id, review: null }); },
    );
    return () => { live = false; };
  }, [game?.id, reviewable]);
  const mine = made && made.id === game?.id ? made : null;
  const review = game?.review ?? mine?.review ?? null;
  return { review, failed: !review && (!!mine || (!!game && !reviewable)) };
}

/** The card over the lower part of the board when a game ends. */
export function GameOver({ over, me, them, game, onClose, onReview, onRematch, onNew, rematch = 'Rematch', rematchOff, next = 'New game', title, children }: {
  over: Over; me: Side; them: Side; /** Saved game, once there is one. */ game: Game | undefined; onClose: () => void;
  onReview: () => void; onRematch: () => void; onNew: () => void; rematch?: string; rematchOff?: boolean; next?: string; /** Said instead of "You won". */ title?: string; children?: ComponentChildren;
}) {
  const drawn = over.result === '1/2-1/2';
  const won = over.result === (over.me === 'white' ? '1-0' : '0-1');
  const stopped = over.result === '*';
  const score = stopped ? 'No result' : drawn ? '½ - ½' : won ? '1 - 0' : '0 - 1';
  const profile = useStore().data.profile;
  const { review, failed } = useReview(game);
  const [about, setAbout] = useState(false);
  /** A game between two other people has no figures of yours. */
  const own = !game || yours(game);
  const ratings = useMemo(() => (game && review ? gameRatings(game, review, profile) : null), [game?.id, game?.userColor, game?.mine, review]);
  const counts = useMemo(() => {
    if (!game || !review) return [];
    const { fens } = replay(game.startFen, game.moves);
    const side = game.userColor[0];
    const all = COUNTED.map((cls) => [cls, review.moves.filter((m, i) => m.cls === cls && fens[i]!.split(' ')[1] === side).length] as const)
      .filter(([, n]) => n > 0);
    return all.length > 5 ? all.filter(([cls]) => cls !== 'best') : all;
  }, [game?.id, game?.userColor, review]);

  const face = (s: Side, winner: boolean, color: Color) => (
    <div class={`over-face${winner ? ' winner' : ''}`}>
      <Portrait id={s.who} lost={won && s === them} />
      <b>{s.name}</b>
      <span class={`over-acc${review ? ' in' : ''}`}>
        {review && (!own || color !== game?.userColor) ? `${review.accuracy[color]}% accuracy` : '\u00a0'}
      </span>
    </div>
  );
  const rating = game && ratings ? ratings[game.userColor] : null;
  const figure = (value: string | null, label: string) => (
    value === null && !failed ? <><i class="shimmer" aria-label="Working it out" /><span>{label}</span></>
      : <><b class="in">{value ?? '–'}</b><span>{label}</span></>
  );
  return (
    <>
      <section class="over-card" role="dialog" aria-label="Game over">
        <button type="button" class="over-close" aria-label="Close" onClick={onClose}><Icon name="close" size={20} /></button>
        <h2>{title ?? (stopped ? 'Game stopped' : drawn ? 'Draw' : won ? 'You won' : 'You lost')}</h2>
        <p class="muted">{over.how}</p>
        <div class="over-faces">
          {face(me, won, over.me)}
          <strong>{score}</strong>
          {face(them, !won && !drawn && !stopped, over.me === 'white' ? 'black' : 'white')}
        </div>
        {own && <>
          <div class="over-figs">
            <div class="over-fig">{figure(review ? `${review.accuracy[game!.userColor]}%` : null, 'Accuracy')}</div>
            <button type="button" class="over-fig" disabled={!ratings && !failed} onClick={() => setAbout(true)}>
              {figure(ratings ? (rating === null ? '–' : String(rating)) : null, 'Game rating')}
            </button>
            <PlayRating rating={over.rating} />
          </div>
          <ul class={`over-counts${review ? ' in' : ''}`}>
            {counts.map(([cls, n]) => <li key={cls} aria-label={`${CLASS_NAME[cls]}: ${n}`}><ClassIcon cls={cls} size={20} />{n}</li>)}
          </ul>
        </>}
        {over.lesson && (
          <div class="over-lesson">
            <p>{over.lesson.text}</p>
            {over.lesson.go && <Button onClick={over.lesson.go}>{over.lesson.button}</Button>}
          </div>
        )}
        {over.note && <p class="muted small center">{over.note}</p>}
        {children}
        <Button variant="primary" block onClick={onReview} disabled={!game || !game.moves.length}>Game review</Button>
        <div class="over-pair">
          <Button onClick={onRematch} disabled={rematchOff}>{rematch}</Button>
          <Button onClick={onNew}>{next}</Button>
        </div>
      </section>
      {about && <GameRatingSheet game={game} none={rating === null} onClose={() => setAbout(false)} />}
    </>
  );
}
