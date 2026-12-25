import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import type { Color, Game, Result } from '../core/types';
import { Button } from './common';
import { Portrait } from './GameFrame';
import { Icon } from './icons';
import { reviewJob } from './reviewJob';

export interface Side { who: string; name: string }
export interface Over {
  result: Result;
  me: Color;
  /** "by checkmate", "on time". */
  how: string;
  /** Rating after a rated game, and how it changed. Null when unrated. */
  rating: { label: string; now: number; delta: number; /** Give or take, until settled. */ sure?: number } | null;
  facts: [string, string][];
  note?: string;
  /** A coach game's one lesson, shown in place of the figures. */
  lesson?: { text: string; button?: string; go?: () => void };
}

/** Counts from the old rating to the new one. */
function useCount(from: number, to: number) {
  const [n, set] = useState(() => (matchMedia('(prefers-reduced-motion: reduce)').matches ? to : from));
  useEffect(() => {
    if (n === to) return;
    const start = performance.now();
    let frame = 0;
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - start - 250) / 700));
      set(Math.round(from + (to - from) * p));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to]);
  return n;
}

function Rating({ label, now, delta, sure }: NonNullable<Over['rating']>) {
  const shown = useCount(now - delta, now);
  return (
    <p class="over-rating">
      <span>{label}</span><b>{shown}{sure ? '?' : ''}</b>
      <em class={delta > 0 ? 'up' : delta < 0 ? 'down' : ''}>{delta >= 0 ? '+' : ''}{delta}</em>
      {sure && <small class="settling">Your rating is still settling, so early games move it a lot.</small>}
    </p>
  );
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
  const [accuracy, setAccuracy] = useState<{ white: number; black: number } | null>(game?.review?.accuracy ?? null);
  const reviewable = !!game && game.moves.length >= 2;

  useEffect(() => {
    if (!reviewable || accuracy) return;
    let live = true;
    reviewJob(game).done.then((r) => { if (live) setAccuracy(r.accuracy); }, () => {});
    return () => { live = false; };
  }, [game?.id, reviewable]);

  const face = (s: Side, winner: boolean, color: Color) => (
    <div class={`over-face${winner ? ' winner' : ''}`}>
      <Portrait id={s.who} />
      <b>{s.name}</b>
      <span class={`over-acc${accuracy ? ' in' : ''}`}>{accuracy ? `${accuracy[color]}% accuracy` : '\u00a0'}</span>
    </div>
  );
  return (
    <section class="over-card" role="dialog" aria-label="Game over">
      <button type="button" class="over-close" aria-label="Close" onClick={onClose}><Icon name="close" size={20} /></button>
      <h2>{title ?? (stopped ? 'Game stopped' : drawn ? 'Draw' : won ? 'You won' : 'You lost')}</h2>
      <p class="muted">{over.how}</p>
      <div class="over-faces">
        {face(me, won, over.me)}
        <strong>{score}</strong>
        {face(them, !won && !drawn && !stopped, over.me === 'white' ? 'black' : 'white')}
      </div>
      {over.rating ? <Rating {...over.rating} /> : <p class="over-rating"><span>Unrated</span></p>}
      {over.lesson ? (
        <div class="over-lesson">
          <p>{over.lesson.text}</p>
          {over.lesson.go && <Button onClick={over.lesson.go}>{over.lesson.button}</Button>}
        </div>
      ) : (
        <dl class="over-facts">
          {over.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      )}
      {over.note && <p class="muted small center">{over.note}</p>}
      {children}
      <Button variant="primary" block onClick={onReview} disabled={!game || !game.moves.length}>Game review</Button>
      <div class="over-pair">
        <Button onClick={onRematch} disabled={rematchOff}>{rematch}</Button>
        <Button onClick={onNew}>{next}</Button>
      </div>
    </section>
  );
}
