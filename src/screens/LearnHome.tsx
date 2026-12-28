// The Learn tab: one trail for the whole course, and one button that takes the next step.
import { useMemo, useState } from 'preact/hooks';
import openings from '#openings';
import { go, store, useStore } from '../app';
import { dropBegun } from '../core/begun';
import { aRating, buildCourse, prevLesson, type Stop } from '../core/course';
import { bossOf, jumpRows, putOff, stepBot, stepRange, stepsOf, stopTitle, type JumpRow } from '../core/ladder';
import { BegunBar, doneText } from '../ui/Begun';
import { Bubble, TIPS, useTip } from '../ui/CoachTip';
import { Button, List, Loading, Row, Sheet } from '../ui/common';
import { Crowns } from '../ui/Crowns';
import { Icon } from '../ui/icons';
import { Decor, Tile, Trail, trailX, type TrailItem } from '../ui/PuzzleTrail';
import { Place, type PlaceName } from '../ui/Place';
import { ListIcon } from '../ui/themeIcons';
import { StepSheet } from '../ui/StepSheet';
import { Practise } from '../ui/Practise';
import { unitsOf } from '../core/path';
import { startPlayIt } from '../core/playIt';
import { useTracks } from '../ui/useTracks';
import '../styles/puzzletab.css';
import '../styles/simple.css';
import '../styles/ladder.css';

/** Room for a tile with its name below it, and for the headings. */
const STOP_H = 116, CHAPTER_H = 92, PART_H = 146;

const tileState = (s: Stop, next: Stop | null) => (s === next || s.begun ? 'now' : s.crowns ? 'done' : 'later');
const isCheck = (s: Stop) => s.kind === 'test' || s.kind === 'game';

/** A step's test or game. */
function CheckSheet({ stop, next, onClose }: { stop: Stop; next: Stop | null; onClose: () => void }) {
  const to = Number(stop.ref);
  const bot = stepBot(to);
  const { profile } = useStore().data;
  const boss = stop.kind === 'game' ? bossOf(profile, to) : undefined;
  return (
    <Sheet title={stopTitle(profile, stop)} onClose={onClose}>
      <div class="pzs-head">
        <Tile theme={stop.icon} state={tileState(stop, next)} size={88} face={boss?.id} />
        <div>
          <p class="pzs-level">Step {stop.part.n}: {stop.chapter.title}</p>
          <p>{stop.kind === 'test' ? '12 positions, one try each, no hints. 9 right passes.'
            : `${boss ? `${boss.name} is rated ${boss.elo}.` : `Your opponent is ${bot.name}, rated ${bot.elo}.`} Win or draw, with no hints, takebacks or undo.`}</p>
        </div>
      </div>
      {stop.begun && <p class="begun-text">{doneText(stop.begun)}</p>}
      {stop.crowns > 0 && <p class="muted">{stop.kind === 'test' ? 'Passed.' : 'Done.'}</p>}
      <div class="pzs-actions">
        <button type="button" class="pz-btn" onClick={() => go(stop.to)}>
          {stop.begun ? 'Continue' : stop.kind === 'game' ? `Play ${(boss ?? bot).name}` : stop.crowns ? 'Take it again' : 'Take the test'}
        </button>
      </div>
      {boss && <button type="button" class="btn btn-ghost begun-again" onClick={() => go(`${stop.to}/calm`)}>Or play {bot.name}, {bot.elo}</button>}
    </Sheet>
  );
}

/** "Too easy?": the ways to jump ahead, smallest first unless your puzzles say you belong higher. */
function JumpSheet({ rows, onClose }: { rows: JumpRow[]; onClose: () => void }) {
  return (
    <Sheet title="Too easy?" onClose={onClose}>
      <List>{rows.map((r) => <Row key={r.id} title={r.title} sub={r.sub} onClick={() => go(r.to)} />)}</List>
    </Sheet>
  );
}

function StopSheet({ stop, next, ahead, onClose }: { stop: Stop; next: Stop | null; ahead: boolean; onClose: () => void }) {
  /** Passed, and not part way through another go. */
  const passed = stop.crowns > 0 && !stop.begun;
  // An opening's game is offered after its last lesson, as on the lesson's own end page.
  const [openingId, unit] = stop.kind === 'opening' ? stop.ref.split('/') : [];
  const opening = openings.find((o) => o.id === openingId);
  const game = stop.kind === 'unit' ? () => go('/play')
    : opening && Number(unit) === unitsOf(opening).length - 1 ? () => void startPlayIt(store, opening) : undefined;
  return (
    <Sheet title={stop.title} onClose={onClose}>
      <div class="pzs-head">
        <Tile theme={stop.icon} state={tileState(stop, next)} size={88} />
        <div>
          <p class="pzs-level">Step {stop.part.n}, chapter {stop.chapter.n}: {stop.chapter.title}</p>
          <p>You will learn to {stop.can}.</p>
        </div>
      </div>
      {stop.crowns > 0 && <Crowns n={stop.crowns} big />}
      {stop.begun && <p class="begun-text">{doneText(stop.begun)}</p>}
      {ahead && !stop.crowns && <p class="muted small">This comes later in the course. You can take it now, or carry on with {next!.title}. If you know it, the test also clears the lessons before it on the same subject.</p>}
      {passed ? <>
        {next && <div class="next-on"><Button variant="primary" block onClick={() => go(next.to)}>Next: {next.title}</Button></div>}
        <Practise unitId={stop.kind === 'unit' ? stop.ref : undefined} onSet={(theme) => go(`/puzzles/train/${theme}`)}
          onMemory={stop.crowns < 3 ? () => go(stop.to) : undefined} onGame={game} />
        <div class="quiet-links">
          <Button variant="ghost" onClick={() => go(`${stop.to}/again`)}>Do it again</Button>
        </div>
      </> : <div class="pzs-actions">
        {!stop.crowns && !stop.begun && <button type="button" class="pz-btn plain" onClick={() => go(stop.check)}>I know this</button>}
        <button type="button" class="pz-btn" onClick={() => go(stop.to)}>{stop.begun ? 'Continue' : 'Start'}</button>
      </div>}
      {stop.begun && (
        <button type="button" class="btn btn-ghost begun-again" onClick={() => { void dropBegun(store, [stop.key]); go(stop.to); }}>Start again</button>
      )}
    </Sheet>
  );
}

function ListSheet({ next, onClose }: { next: Stop | null; onClose: () => void }) {
  const big = (title: string, sub: string, icon: PlaceName, to: string) => (
    <div class="big-row"><Row title={title} sub={sub} lead={<Place name={icon} size={40} />} onClick={() => go(to)} /></div>
  );
  return (
    <Sheet title="Learn" onClose={onClose}>
      <List>
        {next && big(next.begun ? 'Continue' : isCheck(next) ? 'Next' : 'Next lesson', next.begun ? `${next.title}, ${doneText(next.begun)}` : stopTitle(store.data.profile, next), next.kind === 'test' ? 'test' : next.kind === 'game' ? 'boss' : 'learn', next.to)}
        {big('Play the coach', 'A game with help when you slip', 'play', '/play/coach')}
        {big('Learn an opening', 'Plans and lines for White and Black', 'openings', '/learn/openings')}
        {big('Lesson library', 'Everything else, by kind', 'studies', '/learn/library')}
      </List>
    </Sheet>
  );
}

export function LearnHome() {
  const { data, version } = useStore();
  const tracks = useTracks();
  const course = useMemo(() => (tracks ? buildCourse(data.profile, tracks) : null), [tracks, version]);
  const [picked, setPicked] = useState<Stop | null>(null);
  const [list, setList] = useState(false);
  const [jump, setJump] = useState(false);
  const [stepAt, setStep] = useState<number | null>(null);
  const [tip, closeTip] = useTip('learn');
  const next = course?.next ?? null;
  const also = course?.also ?? null;
  const last = course ? prevLesson(course.stops, next?.key ?? null) : null;
  // One already offered as "Also started" is not named twice.
  const previous = last && !(also?.begun && also.key === last.key) ? last : null;
  const nextAt = course && next ? course.stops.indexOf(next) : -1;
  const steps = course ? stepsOf(data.profile, course.stops) : [];
  const of = course?.stops.at(-1)?.part.n ?? 0;

  const stepHead = (s: Stop) => {
    const step = steps.find((x) => x.n === s.part.n);
    if (!step) return <div class="pzt-part big"><span>Step {s.part.n}: {s.part.title}</span></div>;
    return (
      <button type="button" class="pzt-step" onClick={() => setStep(step.n)}
        aria-label={`Step ${step.n}, ${stepRange(step)}: ${step.title}${step.gold ? ', test and game done' : step.done ? ', done' : ''}`}>
        <span>
          <small>Step {step.n}: {stepRange(step)}</small>
          {step.done && <span class={`mark${step.gold ? ' gold' : ''}`}><Icon name="check" size={16} /></span>}
        </span>
        <b>{step.title}</b>
      </button>
    );
  };

  const items: TrailItem[] = [];
  let at = 0;
  course?.stops.forEach((s, i) => {
    const prev = course.stops[i - 1];
    const newPart = s.part.n !== prev?.part.n;
    if (newPart || s.chapter.n !== prev?.chapter.n) {
      items.push({
        key: `head:${s.key}`, h: newPart ? PART_H : CHAPTER_H, draw: () => (
          <div class="pzt-heads">
            {newPart && stepHead(s)}
            <div class="pzt-part"><span>{s.chapter.n}. {s.chapter.title}</span></div>
          </div>
        ),
      });
    }
    if (s === (next ?? course.stops.at(-1))) at = items.length;
    const state = tileState(s, next);
    const boss = s.kind === 'game' ? bossOf(data.profile, Number(s.ref)) : undefined;
    items.push({
      key: s.key, h: STOP_H, draw: () => (
        <>
          <Decor i={i} later={state === 'later'} />
          <button type="button" class={`pzt-stop ${state}${isCheck(s) ? ' check' : ''}`} data-unit={s.ref} style={{ left: `calc(50% + ${trailX(i)}px)` }}
            aria-current={s === next ? 'step' : undefined} onClick={() => setPicked(s)}
            aria-label={`${stopTitle(data.profile, s)}, ${s.begun ? doneText(s.begun) : s.crowns ? 'passed' : s === next ? 'next' : 'ahead'}`}>
            <Tile theme={s.icon} state={state} face={boss?.id} />
            {s.begun && <BegunBar {...s.begun} />}
            <span class="pzt-name"><span>{stopTitle(data.profile, s)}</span></span>
          </button>
        </>
      ),
    });
  });

  // The teacher: where you left off, what a new chapter is for, or what the next lesson teaches.
  const said = next?.begun ? `You are part way through ${next.title}: ${doneText(next.begun)}.`
    : next?.kind === 'game' ? (bossOf(data.profile, Number(next.ref)) ? `Now use it in a real game. ${bossOf(data.profile, Number(next.ref))!.name} is waiting.`
      : `Now use it in a real game against ${aRating(Number(next.ref))} bot.`)
    : next ? (next.lesson.n === 1 && next.chapter.say) || `Next you will learn to ${next.can}.`
    : course ? 'You have passed every lesson. Tap any tile to play it again.' : 'One moment.';

  return (
    <main class="pz teal">
      <header class="learn-head">
        <h1>Learn</h1>
        <button type="button" class="learn-search" aria-label="Search lessons" onClick={() => go('/search')}><Icon name="search" /></button>
        {tip ? <Bubble onClose={closeTip}>{TIPS.learn}</Bubble>
          : <Bubble>{said}</Bubble>}
      </header>
      {course ? <Trail items={items} at={at} label="Course trail" down /> : <div class="pzt"><Loading /></div>}
      <section class="learn-part" aria-label="Where you are">
        <h2>{next ? stopTitle(data.profile, next) : course ? 'Every lesson passed' : 'One moment'}</h2>
        {!course && <p>{'\u00a0'}</p>}
        {next && <p>Step {next.part.n} of {of}, chapter {next.chapter.n} of {next.chapter.of}: {next.chapter.title}.{!isCheck(next) && ` Lesson ${next.lesson.n} of ${next.lesson.of}.`}</p>}
        <div class="learn-more">
          {also?.begun && (
            <button type="button" class="learn-quiet" onClick={() => go(also.to)}>Also started: {also.title}, {doneText(also.begun)}</button>
          )}
          {previous && (
            <button type="button" class="learn-quiet learn-previous" aria-label={`Previous lesson: ${previous.title}`} onClick={() => setPicked(previous)}>
              Previous lesson: {previous.title}
            </button>
          )}
        </div>
      </section>
      <div class="pz-actions">
        <button type="button" class="pz-btn plain pz-list" aria-label="Lesson list" onClick={() => setList(true)}><ListIcon /></button>
        {next && isCheck(next) ? <button type="button" class="learn-quiet" onClick={() => void putOff(store, Number(next.ref))}>Later</button>
          : next && !next.begun && <button type="button" class="learn-quiet" onClick={() => setJump(true)}>Too easy?</button>}
        <button type="button" class="pz-btn" disabled={!course} onClick={() => (next ? go(next.to) : go('/learn/library'))}>
          {next?.begun ? 'Continue' : next?.kind === 'test' ? 'Start the test' : next?.kind === 'game' ? 'Play the game' : next || !course ? 'Start lesson' : 'Lesson library'}
        </button>
      </div>
      {picked && isCheck(picked) && <CheckSheet stop={picked} next={next} onClose={() => setPicked(null)} />}
      {stepAt !== null && steps.find((x) => x.n === stepAt) && <StepSheet step={steps.find((x) => x.n === stepAt)!} onClose={() => setStep(null)} />}
      {picked && !isCheck(picked) && (
        <StopSheet stop={picked} next={next} onClose={() => setPicked(null)}
          ahead={nextAt >= 0 && course!.stops.findIndex((x) => x.key === picked.key) > nextAt} />
      )}
      {jump && next && <JumpSheet rows={jumpRows(data.profile, next, course!.stops)} onClose={() => setJump(false)} />}
      {list && <ListSheet next={next} onClose={() => setList(false)} />}
    </main>
  );
}
