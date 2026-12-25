/** Where the clock went: bars under the evaluation graph and the plain facts. */
import { moveNumber } from '../core/lines';
import { isError } from '../core/classify';
import { duration, longestSentence, quickSentence, type TimeFacts } from '../core/timeUse';
import type { GameReview } from '../core/types';
import '../styles/deep.css';

export function TimeBars({ spent, review, mine, at, onPick }: {
  spent: (number | null)[]; review: GameReview; /** 0 or 1: which half moves are yours. */ mine: number; at: number; onPick: (ply: number) => void;
}) {
  const n = spent.length;
  const max = Math.max(1, ...spent.map((s) => s ?? 0));
  const w = 300 / n;
  return (
    <figure class="timebars">
      <svg viewBox="0 0 300 30" preserveAspectRatio="none" role="img" aria-label={`Time spent on each move. The longest was ${duration(max)}.`}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          onPick(Math.min(n, Math.floor(((e.clientX - r.left) / r.width) * n) + 1));
        }}>
        {at > 0 && <rect class="here" x={(at - 1) * w} y="0" width={Math.max(w, 1.5)} height="30" />}
        {spent.map((s, i) => s !== null && (
          <rect key={i} class={i % 2 !== mine ? 'other' : isError(review.moves[i]!.cls) ? 'bad' : 'mine'}
            x={i * w + w * 0.1} width={w * 0.8} y={30 - Math.max(1, (s / max) * 30)} height={Math.max(1, (s / max) * 30)} />
        ))}
      </svg>
      <figcaption>Time per move, up to {duration(max)}. Yours in green, your mistakes in red.</figcaption>
    </figure>
  );
}

export function TimeSummary({ facts, spent, review, startFen, onPick }: {
  facts: TimeFacts; spent: (number | null)[]; review: GameReview; startFen: string; onPick: (ply: number) => void;
}) {
  const label = (i: number) => `${moveNumber(startFen, i) || moveNumber(startFen, i - 1) + '..'} ${review.moves[i]!.san}`;
  return (
    <section class="timesum">
      <h2>Your time</h2>
      <p>{quickSentence(facts)}</p>
      {facts.quickErrors.length > 0 && (
        <div class="chips">
          {facts.quickErrors.map((i) => <button type="button" class="pick" key={i} onClick={() => onPick(i + 1)}>{label(i)}, {duration(spent[i]!)}</button>)}
        </div>
      )}
      <p>{longestSentence(review, spent, facts.longest, label(facts.longest))}</p>
      <div class="chips"><button type="button" class="pick" onClick={() => onPick(facts.longest + 1)}>Show that move</button></div>
    </section>
  );
}
