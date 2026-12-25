import { useMemo } from 'preact/hooks';
import { gameStory } from '../core/story';
import type { Game, GameReview } from '../core/types';
import '../styles/insights.css';

export function Story({ game, review, fens, onPick }: { game: Game; review: GameReview; fens: string[]; onPick: (ply: number) => void }) {
  const story = useMemo(() => gameStory(game, review, fens), [game.id, review]);
  return (
    <section class="story">
      <h2>The story of this game</h2>
      <p>{story.takeaway}</p>
      {story.moments.map((m) => (
        <button type="button" key={m.ply} class="moment" onClick={() => onPick(m.ply)}>
          <b>{m.label}</b>
          {m.ply === story.turning && <em>Turning point</em>}
          <span>{m.why}</span>
        </button>
      ))}
    </section>
  );
}
