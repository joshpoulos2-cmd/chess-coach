// The foot of a passed lesson's end page: where that leaves the chapter, and one clear way on.
import openings from '#openings';
import { go, leave, leaveTarget, store } from '../app';
import { buildCourse } from '../core/course';
import { loadedTracks } from '../core/tracks';
import { Button } from './common';
import { Practise } from './Practise';
import type { Previous } from './usePrevious';
import '../styles/intro.css';

export function Onward({ done, plan, onPlay, onAgain, onPractise, previous }: {
  /** The key of the lesson just passed. */
  done: string;
  plan: { complete: boolean; next: () => void };
  onPlay?: () => void;
  /** The whole lesson again, explanations included. */
  onAgain: () => void;
  /** From memory, while there is a crown still to earn. */
  onPractise?: () => void;
  previous: Previous | null;
}) {
  // The same next lesson as on the Learn trail and on Home.
  const { stops, next } = buildCourse(store.data.profile, loadedTracks());
  const at = stops.find((s) => s.key === done);
  const part = stops.filter((s) => s.part.n === at?.part.n && s.kind !== 'test' && s.kind !== 'game');
  const chapter = part.filter((s) => s.chapter.n === at?.chapter.n);
  const passed = chapter.filter((s) => s.crowns).length;
  const moved = next && at && (next.part.n !== at.part.n || next.chapter.n !== at.chapter.n);
  // Named for the page the arrow goes to.
  const [, page, id] = leaveTarget().split('/');
  const place = page === 'track' ? loadedTracks().find((t) => t.id === id)?.name
    : page === 'path' ? openings.find((o) => o.id === id)?.name
      : page === 'roadmap' ? 'the ladder' : page === 'search' ? 'search' : undefined;
  return (
    <>
      {at && (passed < chapter.length ? <p class="unit-goal">{at.chapter.title}: {passed} of {chapter.length} done.</p> : (
        <div class="unit-end">
          <h2>{part.every((s) => s.crowns) ? `Step ${at.part.n} lessons complete: ${at.part.title}` : `Chapter complete: ${at.chapter.title}`}</h2>
          {moved && <p>Next chapter: {next.chapter.title}. {next.chapter.say}</p>}
        </div>
      ))}
      {next && <div class="next-on"><Button variant="primary" block onClick={() => go(next.to, true)}>Next: {next.title}</Button></div>}
      {plan.complete && <Button block onClick={plan.next}>Continue plan</Button>}
      <Practise unitId={done.startsWith('t:') ? done.slice(2) : undefined} onSet={(theme) => go(`/puzzles/train/${theme}`, true)}
        onMemory={onPractise} onGame={onPlay} />
      <div class="quiet-links">
        <Button variant="ghost" onClick={onAgain}>Do it again</Button>
        {previous && <Button variant="ghost" onClick={() => go(previous.to, true)} label={`Previous lesson: ${previous.title}`}>Previous lesson</Button>}
        <Button variant="ghost" onClick={() => leave()}>Back to {place ?? 'Learn'}</Button>
      </div>
    </>
  );
}
