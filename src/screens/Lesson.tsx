import { useEffect, useRef, useState } from 'preact/hooks';
import lessons, { type Lesson as LessonData, type Step } from '#lessons';
import { go, leave as out, store } from '../app';
import { nextLesson } from '../core/daily';
import { lessonPlace, lessonStep } from '../core/paused';
import { fetchPuzzle } from '../core/puzzleData';
import { roadmap } from '../core/roadmap';
import { finishLesson, recordPuzzle, seenPuzzles } from '../core/record';
import { targetRating } from '../core/select';
import type { Puzzle } from '../core/types';
import { Board } from '../ui/Board';
import { BackStep } from '../ui/BackStep';
import { BoardScreen, Button, Feedback, Loading, Progress } from '../ui/common';
import { MoveStep } from '../ui/MoveStep';
import { PlayStep } from '../ui/PlayStep';
import { usePlanStep } from '../ui/PlanNext';
import { PuzzleSolver } from '../ui/PuzzleSolver';
import { SpeakButton, Spoken } from '../ui/Speak';
import { Terms } from '../ui/Terms';

interface StepProps<S> { step: S; title: string; sub: string; onBack: () => void; onNext: () => void; onPrev?: () => void }

/** `kept`: this is the step the lesson's place is at, so the puzzle count belongs to it. */
function Drill({ step, title, onBack, onNext, onPrev, id, kept }: StepProps<Extract<Step, { k: 'drill' }>> & { id: string; kept: boolean }) {
  const [count, setCount] = useState(() => (kept ? store.data.profile.lessons[id]?.sub ?? 0 : 0));
  const keep = (n: number) => { if (kept) void store.commit((tx) => { const l = tx.profile.lessons[id]; if (l) l.sub = n; }); };
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [error, setError] = useState('');

  const load = () => {
    setError('');
    setPuzzle(null);
    const { profile, log } = store.data;
    fetchPuzzle({ target: targetRating(profile.elo.puzzle), themes: step.themes, seen: seenPuzzles(log) })
      .then(setPuzzle, (e: Error) => setError(e.message));
  };
  // All solved, with the last Next never pressed: straight on.
  useEffect(() => { if (count >= step.n) onNext(); else load(); }, []);

  const advance = () => {
    const n = count + 1;
    if (n >= step.n) return onNext();
    setCount(n);
    keep(n);
    load();
  };

  const sub = `Practice ${count + 1} of ${step.n}`;
  if (!puzzle) {
    return (
      <BoardScreen title={title} sub={sub} onBack={onBack} board={<div class="board" />}
        panel={error ? <Feedback tone="warn" title="No puzzle">{error}</Feedback> : <Loading />}
        actions={<>
          {onPrev && <BackStep onClick={onPrev} />}
          {error && <><Button onClick={load}>Try again</Button><Button onClick={onNext}>Skip practice</Button></>}
        </>} />
    );
  }
  return (
    <PuzzleSolver key={puzzle.id} puzzle={puzzle} title={title} sub={sub} onBack={onBack}
      onSolved={() => keep(count + 1)}
      onResult={(r) => void recordPuzzle(store, puzzle, { ok: !r.wrong && !r.hint, ms: r.ms, mode: 'drill' })}
      onNext={advance} nextLabel={count + 1 >= step.n ? 'Continue' : 'Next puzzle'}
      // The footer has no room once solved, so the way back ends the explanation instead.
      onPrev={onPrev} doneActions={onPrev && <Button variant="ghost" icon="back" onClick={onPrev}>Back a step</Button>} />
  );
}

function Runner({ lesson, onAgain }: { lesson: LessonData; onAgain: () => void }) {
  const id = lesson.id;
  const [i, setI] = useState(() => lessonStep(store.data.profile.lessons[id], lesson.steps.length));
  const [finished, setFinished] = useState(false);
  const plan = usePlanStep('lesson');
  const wasDone = useRef(!!store.data.profile.lessons[id]?.done).current;
  const leave = () => out();

  // Never backwards: going back over a step does not lose the place.
  const save = (step: number) => {
    const at = lessonPlace(store.data.profile.lessons[id], step, lesson.steps.length, wasDone);
    if (at) void store.commit((tx) => { tx.profile.lessons[id] = at; });
  };
  // Once for each go, though the last step may be solved and then left with Continue.
  const counted = useRef(false);
  const complete = () => {
    if (counted.current) return;
    counted.current = true;
    void finishLesson(store, id, lesson.steps.length);
  };
  /** The step on screen is done: it counts now, before anything else is pressed. */
  const solved = () => (i + 1 >= lesson.steps.length ? complete() : save(i + 1));
  useEffect(() => { if (!wasDone) save(0); }, []);

  const next = () => {
    if (i + 1 >= lesson.steps.length) {
      complete();
      setFinished(true);
      return;
    }
    save(i + 1);
    setI(i + 1);
  };

  if (finished) {
    const following = nextLesson(store.data.profile, roadmap(store.data).current.n);
    return (
      <BoardScreen title={lesson.title} onBack={leave} board={<Board fen={lastFen(lesson)} orientation="white" />}
        panel={<>
          <Feedback tone="good" title="Lesson complete">{following ? `Next up: ${following.title}.` : 'You have finished every lesson.'}</Feedback>
          <Button variant="ghost" icon="refresh" onClick={onAgain}>Do it again</Button>
        </>}
        actions={plan.complete
          ? <Button variant="primary" onClick={plan.next}>Continue plan</Button>
          : <>
            <Button onClick={leave}>Done</Button>
            {following && <Button variant="primary" onClick={() => go(`/lesson/${following.id}`, true)}>Next lesson</Button>}
          </>} />
    );
  }

  const step = lesson.steps[i]!;
  // Going back writes nothing: the kept place only ever moves forwards.
  const prev = i > 0 ? () => setI(i - 1) : undefined;
  const common = { title: lesson.title, sub: `Step ${i + 1} of ${lesson.steps.length}`, onBack: leave, onNext: next };
  // Words already explained earlier in this lesson are not marked again.
  const before = lesson.steps.slice(0, i).flatMap((x) => (x.k === 'drill' ? [] : [x.text]));
  if (step.k === 'move') return <MoveStep key={i} step={step} before={before} onSolved={solved} onPrev={prev} {...common} />;
  if (step.k === 'drill') return <Drill key={i} id={id} step={step} kept={lessonStep(store.data.profile.lessons[id], lesson.steps.length) === i} onPrev={prev} {...common} />;
  // Reaching the goal counts at once, before Continue is pressed.
  if (step.k === 'play') {
    return <PlayStep key={i} step={step} before={before} keepAs={`lesson:${id}:${i}`} {...common}
      first={prev && <BackStep onClick={prev} />}
      onResult={(ok) => { if (ok) solved(); }} />;
  }
  // Same view as the exercise that follows on this position, otherwise White's side.
  const turn = lesson.steps.slice(i + 1).some((x) => x.k !== 'say' && x.k !== 'drill' && x.fen === step.fen) && step.fen.split(' ')[1] === 'b' ? 'black' : 'white';
  return (
    <BoardScreen title={common.title} sub={common.sub} onBack={leave} right={<SpeakButton />}
      board={<Board fen={step.fen} orientation={turn} arrows={step.arrows?.map((a) => ({ from: a.slice(0, 2), to: a.slice(2, 4) }))} />}
      panel={<><Progress value={(i + 1) / lesson.steps.length} /><p key={i} class="feedback"><Terms text={step.text} before={before} /></p><Spoken text={step.text} /></>}
      actions={<>
        {prev && <BackStep onClick={prev} />}
        <Button variant="primary" onClick={next}>Next</Button>
      </>} />
  );
}

function lastFen(l: LessonData) {
  for (let i = l.steps.length - 1; i >= 0; i--) {
    const s = l.steps[i]!;
    if (s.k !== 'drill') return s.fen;
  }
  return '4k3/8/8/8/8/8/8/4K3 w - - 0 1';
}

export function Lesson({ id }: { id: string }) {
  const lesson = lessons.find((l) => l.id === id);
  /** Goes taken since the screen was opened. */
  const [round, setRound] = useState(0);
  if (!lesson) { go('/learn/lessons', true); return null; }
  return <Runner key={`${id}:${round}`} lesson={lesson} onAgain={() => setRound(round + 1)} />;
}
