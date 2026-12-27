// The foot of a passed lesson's end page: where that leaves the chapter, and one clear way on.
import { go, store } from '../app';
import { buildCourse } from '../core/course';
import { loadedTracks } from '../core/tracks';
import { Button } from './common';

export function Onward({ done, plan, onPlay, onAgain, onDone }: {
  /** The key of the lesson just passed. */
  done: string;
  plan: { complete: boolean; next: () => void };
  onPlay?: () => void;
  onAgain?: () => void;
  onDone: () => void;
}) {
  // The same next lesson as on the Learn trail and on Home.
  const { stops, next } = buildCourse(store.data.profile, loadedTracks());
  const at = stops.find((s) => s.key === done);
  const part = stops.filter((s) => s.part.n === at?.part.n && s.kind !== 'test' && s.kind !== 'game');
  const chapter = part.filter((s) => s.chapter.n === at?.chapter.n);
  const passed = chapter.filter((s) => s.crowns).length;
  const moved = next && at && (next.part.n !== at.part.n || next.chapter.n !== at.chapter.n);
  return (
    <>
      {at && (passed < chapter.length ? <p class="unit-goal">{at.chapter.title}: {passed} of {chapter.length} done.</p> : (
        <div class="unit-end">
          <h2>{part.every((s) => s.crowns) ? `Step ${at.part.n} lessons complete: ${at.part.title}` : `Chapter complete: ${at.chapter.title}`}</h2>
          {moved && <p>Next chapter: {next.chapter.title}. {next.chapter.say}</p>}
        </div>
      ))}
      {next && <Button variant="primary" block onClick={() => go(next.to, true)}>Next: {next.title}</Button>}
      {plan.complete && <Button block onClick={plan.next}>Continue plan</Button>}
      {onPlay && <Button block icon="play" onClick={onPlay}>Try it in a game</Button>}
      {onAgain && <Button block onClick={onAgain}>Again for another crown</Button>}
      <Button block variant="ghost" onClick={onDone}>Done</Button>
    </>
  );
}
