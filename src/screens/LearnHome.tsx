// The Learn tab: one trail for the whole course, and one button that takes the next step.
import { useMemo, useState } from 'preact/hooks';
import { go, store, useStore } from '../app';
import { dropBegun } from '../core/begun';
import { buildCourse, type Stop } from '../core/course';
import { BegunBar, doneText } from '../ui/Begun';
import { Bubble, TIPS, useTip } from '../ui/CoachTip';
import { List, Loading, Row, Sheet } from '../ui/common';
import { Crowns } from '../ui/Crowns';
import { Icon } from '../ui/icons';
import { Decor, Tile, Trail, trailX, type TrailItem } from '../ui/PuzzleTrail';
import { ListIcon } from '../ui/themeIcons';
import { useTracks } from '../ui/useTracks';
import '../styles/puzzletab.css';
import '../styles/simple.css';

const STOP_H = 70, PART_H = 104;

const tileState = (s: Stop, next: Stop | null) => (s === next || s.begun ? 'now' : s.crowns ? 'done' : 'later');
const heading = (s: Stop) => (s.opening ? `Openings: ${s.opening}` : s.group);

function StopSheet({ stop, next, onClose }: { stop: Stop; next: Stop | null; onClose: () => void }) {
  return (
    <Sheet title={stop.title} onClose={onClose}>
      <div class="pzs-head">
        <Tile theme={stop.icon} state={tileState(stop, next)} size={88} />
        <div>
          <p class="pzs-level">{heading(stop)}</p>
          <p>You will learn to {stop.can}.</p>
        </div>
      </div>
      {stop.crowns > 0 && <Crowns n={stop.crowns} big />}
      {stop.begun && <p class="begun-text">{doneText(stop.begun)}</p>}
      {stop.optional && <p class="muted small">This is below the level you started at, so it is optional.</p>}
      {!stop.open && <p class="muted small">This opens after the ones before it. If you know it already, a short test clears it and those.</p>}
      <div class="pzs-actions">
        {!stop.crowns && !stop.begun && stop.open && <button type="button" class="pz-btn plain" onClick={() => go(stop.check)}>I know this</button>}
        <button type="button" class="pz-btn" onClick={() => go(stop.open ? stop.to : stop.check)}>
          {stop.begun ? 'Continue' : !stop.open ? 'Take the test' : stop.crowns ? 'Play it again' : 'Start'}
        </button>
      </div>
      {stop.begun && (
        <button type="button" class="btn btn-ghost begun-again" onClick={() => { void dropBegun(store, [stop.key]); go(stop.to); }}>Start again</button>
      )}
    </Sheet>
  );
}

function ListSheet({ next, onClose }: { next: Stop | null; onClose: () => void }) {
  const big = (title: string, sub: string, icon: 'arrow' | 'play' | 'flag' | 'learn', to: string) => (
    <div class="big-row"><Row title={title} sub={sub} lead={<Icon name={icon} />} onClick={() => go(to)} /></div>
  );
  return (
    <Sheet title="Learn" onClose={onClose}>
      <List>
        {next && big(next.begun ? 'Continue' : 'Next lesson', next.begun ? `${next.title}, ${doneText(next.begun)}` : next.title, 'arrow', next.to)}
        {big('Play the coach', 'A game with help when you slip', 'play', '/play/coach')}
        {big('Learn an opening', 'Plans and lines for White and Black', 'flag', '/learn/openings')}
        {big('Lesson library', 'Everything else, by kind', 'learn', '/learn/library')}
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
  const [tip, closeTip] = useTip('learn');
  const next = course?.next ?? null;

  const items: TrailItem[] = [];
  let at = 0;
  course?.stops.forEach((s, i) => {
    if (s.group !== course.stops[i - 1]?.group) {
      items.push({ key: `part:${s.key}`, h: PART_H, draw: () => <div class="pzt-part"><span>{s.group}</span></div> });
    }
    if (s === (next ?? course.stops.at(-1))) at = items.length;
    const state = tileState(s, next);
    items.push({
      key: s.key, h: STOP_H, draw: () => (
        <>
          <Decor i={i} later={state === 'later'} />
          <button type="button" class={`pzt-stop ${state}`} data-unit={s.ref} style={{ left: `calc(50% + ${trailX(i)}px)` }}
            aria-current={s === next ? 'step' : undefined} onClick={() => setPicked(s)}
            aria-label={`${s.title}, ${s.begun ? doneText(s.begun) : s.crowns ? 'passed' : s === next ? 'next' : s.optional ? 'optional' : 'ahead'}`}>
            <Tile theme={s.icon} state={state} />
            {s === next && <span class="pzt-next">{s.begun ? 'Continue' : 'Next'}</span>}
            {s.begun && <BegunBar {...s.begun} />}
          </button>
        </>
      ),
    });
  });

  return (
    <main class="pz teal">
      <header class="learn-head">
        <h1>Learn</h1>
        {tip ? <Bubble onClose={closeTip}>{TIPS.learn}</Bubble>
          : <Bubble>{next?.begun ? `You are part way through ${next.title}: ${doneText(next.begun)}.` : next ? `Next you will learn to ${next.can}.` : course ? 'You have passed every lesson. Tap any tile to play it again.' : 'One moment.'}</Bubble>}
      </header>
      {course ? <Trail items={items} at={at} label="Course trail" /> : <div class="pzt"><Loading /></div>}
      <section class="learn-part" aria-label="Where you are">
        <h2>{next ? next.title : 'Every lesson passed'}</h2>
        {next && <p>{next.begun ? `${doneText(next.begun)}. ` : ''}{heading(next)}</p>}
      </section>
      <div class="pz-actions">
        <button type="button" class="pz-btn plain pz-list" aria-label="Lesson list" onClick={() => setList(true)}><ListIcon /></button>
        <button type="button" class="pz-btn" disabled={!course} onClick={() => (next ? go(next.to) : go('/learn/library'))}>
          {next?.begun ? 'Continue' : next || !course ? 'Next lesson' : 'Lesson library'}
        </button>
      </div>
      {picked && <StopSheet stop={picked} next={next} onClose={() => setPicked(null)} />}
      {list && <ListSheet next={next} onClose={() => setList(false)} />}
    </main>
  );
}
