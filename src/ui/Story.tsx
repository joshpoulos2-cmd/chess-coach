import type { Story as Told } from '../core/story';
import '../styles/insights.css';

export function Story({ story, onPick }: { story: Told; onPick: (ply: number) => void }) {
  if (!story.moments.length) return null;
  return (
    <section class="story">
      <h2>Key moments</h2>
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
