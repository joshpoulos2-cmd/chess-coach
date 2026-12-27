// One track: its units as a trail, section by section, with the next step always at the bottom.
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import lessons from '#lessons';
import { back, go, leave, store, useStore } from '../app';
import type { Bite } from '../core/bites';
import { checkKey, dropBegun, finishedKeys, openUnit, placeOf } from '../core/begun';
import { play } from '../core/sound';
import { thirdCrown } from '../core/cheer';
import { celebrate } from '../ui/Celebrate';
import { buildTrackUnit } from '../core/trackBites';
import { recordTrackMiss, recordTrackUnit } from '../core/trackRecord';
import { crownKey, findUnit, trackIcon, unitCrowns, unitsIn, type Placed, type Track } from '../core/tracks';
import { BegunBar, doneText } from '../ui/Begun';
import { IntroPage, PreviousLesson, Remember, useIntros, Words } from '../ui/Intro';
import { unitIntro } from '../core/intros';
import { BiteSession, type SessionResult } from '../ui/BiteSession';
import { Button, Loading, Page, Sheet } from '../ui/common';
import { Crowns } from '../ui/Crowns';
import { clearedBy, nextIn } from '../core/course';
import { Icon } from '../ui/icons';
import { Onward } from '../ui/Onward';
import { usePlanStep } from '../ui/PlanNext';
import { Tile } from '../ui/PuzzleTrail';
import { ThemeIcon } from '../ui/themeIcons';
import { usePrevious } from '../ui/usePrevious';
import { useTracks } from '../ui/useTracks';
import '../styles/puzzletab.css';
import '../styles/tracks.css';

/** The trail winds left and right, in tile widths. */
const SWAY = [0, 1, 0, -1];

export function TrackScreen({ id, show }: { id: string; show?: string }) {
  const p = useStore().data.profile;
  const tracks = useTracks();
  const track = tracks?.find((t) => t.id === id);
  const [picked, setPicked] = useState<string | null>(show ?? null);
  const box = useRef<HTMLDivElement>(null);
  const current = track ? nextIn(p, track) : null;
  // Opens with the next unit in view.
  useLayoutEffect(() => {
    const el = box.current;
    const here = el?.querySelector<HTMLElement>(picked ? `[data-unit="${picked}"]` : '.now');
    if (el && here) el.scrollTop += here.getBoundingClientRect().top - el.getBoundingClientRect().top - el.clientHeight * 0.3;
  }, [!!track]);

  if (!tracks) return <Page title="Learn" back={() => back('/learn')}><Loading /></Page>;
  if (!track) { go('/learn', true); return null; }
  const all = unitsIn(track);
  const sheet = all.find((u) => u.unit.id === picked);
  const begunAt = (u: Placed) => placeOf(p, crownKey(u.unit.id));
  // What the bottom of the screen offers: the unit of this track worked on last and left, else the next.
  const left = all.filter(begunAt).sort((a, b) => begunAt(b)!.t - begunAt(a)!.t)[0];
  const offered = left ?? current;
  const sheetAt = sheet && begunAt(sheet);

  const start = (unitId: string) => go(`/drill/${unitId}`);
  /** Passed, and not part way through another go. */
  const passed = !!sheet && !sheetAt && unitCrowns(p, sheet.unit.id) > 0;
  const stop = (u: Placed) => {
    const crowns = unitCrowns(p, u.unit.id);
    const here = u.n === offered?.n;
    const begun = begunAt(u);
    const state = here || begun ? 'now' : crowns ? 'done' : 'later';
    return (
      <li key={u.unit.id} data-unit={u.unit.id} class={`trk-stop ${state}`} style={{ '--sway': SWAY[u.n % 4]! }}>
        <button type="button" aria-label={`${u.unit.title}, ${crowns} of 3 crowns${begun ? `, ${doneText(begun)}` : ''}`}
          aria-current={here ? 'step' : undefined} onClick={() => setPicked(u.unit.id)}>
          <Tile theme={trackIcon(track.id)} state={state} size={96} />
          {here && <span class="pzt-next">{begun ? 'Continue' : 'Next'}</span>}
          <b>{u.unit.title}</b>
          {begun && <BegunBar {...begun} />}
          {crowns > 0 && <Crowns n={crowns} />}
        </button>
      </li>
    );
  };

  return (
    <main class="pz trk">
      <header class="pz-head">
        <Button variant="ghost" icon="back" label="Back" onClick={() => back('/learn')} />
        <h1><ThemeIcon theme={trackIcon(track.id)} size={22} />{track.name}</h1>
      </header>
      <div class="trk-scroll" ref={box}>
        {track.blurb && <p class="trk-blurb">{track.blurb}</p>}
        {track.sections.map((s) => {
          const list = all.filter((u) => u.section === s);
          return (
            <section key={s.id}>
              <div class="trk-section">
                <h2>{s.title}</h2>
                <span>Level {s.level}. {list.filter((u) => unitCrowns(p, u.unit.id)).length} of {list.length} learned</span>
              </div>
              <ol>{list.map(stop)}</ol>
            </section>
          );
        })}
      </div>
      {offered ? (
        <>
          <div class="pz-level trk-next">
            <h2>{offered.unit.title}</h2>
            <p>{left ? `${doneText(begunAt(left)!)}.` : `You will learn to ${offered.unit.can}.`}</p>
          </div>
          <div class="pz-actions">
            {!left && <button type="button" class="pz-btn plain" onClick={() => go(`/drill/${offered.unit.id}/check`)}>I know this</button>}
            <button type="button" class="pz-btn" onClick={() => start(offered.unit.id)}>{left ? 'Continue' : 'Start'}</button>
          </div>
        </>
      ) : (
        <div class="pz-level trk-next"><h2>Every lesson learned</h2><p>Tap any lesson to play it again for more crowns.</p></div>
      )}
      {sheet && (
        <Sheet title={sheet.unit.title} onClose={() => setPicked(null)}>
          <p>You will learn to {sheet.unit.can}.</p>
          {unitCrowns(p, sheet.unit.id) > 0 && <Crowns n={unitCrowns(p, sheet.unit.id)} big />}
          {sheetAt && <p class="begun-text">{doneText(sheetAt)}</p>}
          {passed ? <>
            <Button variant="primary" block onClick={() => go(`/drill/${sheet.unit.id}/again`)}>Do it again</Button>
            <Button block onClick={() => start(sheet.unit.id)}>Quick practice</Button>
            <p class="muted small">Do it again has all the explanations. Quick practice is from memory and earns crowns.</p>
          </> : <Button variant="primary" block onClick={() => start(sheet.unit.id)}>{sheetAt ? 'Continue' : 'Start'}</Button>}
          {sheetAt && <Button variant="ghost" block onClick={() => { void dropBegun(store, [crownKey(sheet.unit.id)]); start(sheet.unit.id); }}>Start again</Button>}
          {!sheetAt && !unitCrowns(p, sheet.unit.id) && <>
            <Button block onClick={() => go(`/drill/${sheet.unit.id}/check`)}>I know this</Button>
            <p class="muted small">A short test clears this lesson and the ones before it on the same subject.</p>
          </>}
          <Button block onClick={() => setPicked(null)}>Not now</Button>
        </Sheet>
      )}
    </main>
  );
}

function Player({ track, at, check, again }: { track: Track; at: Placed; check: boolean; again: boolean }) {
  const { unit, n } = at;
  // Decided on entry: the first time includes the showing, later runs do not, unless it is asked for again.
  const [entry, setEntry] = useState<'learn' | 'practise' | 'check'>(() => (check ? 'check' : !again && unitCrowns(store.data.profile, unit.id) > 0 ? 'practise' : 'learn'));
  const [round, setRound] = useState(0);
  const key = check ? checkKey(crownKey(unit.id)) : crownKey(unit.id);
  const run = useMemo(() => openUnit(store, key, entry, (m, rng) => buildTrackUnit(at, m, rng, store.data.profile.settings.quizzes)), [round]);
  const { mode, bites } = run;
  const [result, setResult] = useState<SessionResult | null>(null);
  /** Crowns held before this go, so that a new one can be seen to arrive. */
  const [had, setHad] = useState(0);
  const plan = usePlanStep('unit');
  const intros = useIntros();
  const previous = usePrevious(crownKey(unit.id));
  // The words come before a first go only: not when a place is being taken up again.
  const [read, setRead] = useState(() => !!run.from);
  const toTrack = () => leave();
  const passes = (r: SessionResult) => mode !== 'check' || r.asked - r.right <= 1;

  const miss = (b: Bite) => {
    if (b.k === 'move') void recordTrackMiss(store, track.id, { fen: b.fen, accept: b.accept, main: b.uci, why: b.why, ask: b.ask ?? 'Find the best move.' });
    if (b.k !== 'line') return;
    // The player hands over just the move that was missed.
    const m = b.moves[0]!;
    void recordTrackMiss(store, track.id, {
      fen: m.fen, accept: [m.uci], main: m.uci, why: m.why, ask: m.fen === b.fen ? b.ask : 'Find the next move of the line.',
    });
  };
  const end = (r: SessionResult) => {
    setResult(r);
    void run.end();
    const before = unitCrowns(store.data.profile, unit.id);
    setHad(before);
    let third = false;
    if (passes(r)) {
      void recordTrackUnit(store, track, n, mode, r);
      third = thirdCrown(before, unitCrowns(store.data.profile, unit.id));
      // A passed test clears the units before this one too.
      const cleared = mode === 'check' ? clearedBy(store.data.profile, track, n) : [at];
      void dropBegun(store, finishedKeys(cleared.map((u) => crownKey(u.unit.id))));
    }
    // A third crown brings its own burst and sound.
    if (!(third && celebrate('big'))) play(passes(r) ? 'success' : 'fail');
  };

  if (!bites.length) { go(`/track/${track.id}`, true); return null; }
  const intro = intros && unitIntro(intros, unit.id);
  const startAgain = () => { void run.end(); setRead(false); setRound(round + 1); };
  const goPrevious = previous ? () => go(previous.to, true) : undefined;
  /** Another go from the end page. A test is kept elsewhere, so from one it is the lesson's own address. */
  const another = (m: 'learn' | 'practise') => {
    if (check) return go(`/drill/${unit.id}${m === 'learn' ? '/again' : ''}`, true);
    setEntry(m); setRead(false); setResult(null); setRound(round + 1);
  };
  if (!result) {
    if (!intros) return <Page title={unit.title} back={toTrack}><Loading /></Page>;
    if (intro && mode === 'learn' && !read) {
      return <IntroPage title={unit.title} can={unit.can} intro={intro} bites={bites} onStart={() => setRead(true)} onBack={toTrack} previous={previous} />;
    }
    const help = intro && mode !== 'check' ? {
      title: unit.title,
      body: (close: () => void) => <>
        <Words intro={intro} can={unit.can} />
        <Button variant="primary" onClick={close}>Close</Button>
        <Button variant="ghost" onClick={() => { close(); startAgain(); }}>Start again</Button>
        {previous && <PreviousLesson {...previous} />}
      </>,
    } : undefined;
    return <BiteSession key={round} bites={bites} lesson={run} name={unit.title} help={help} previous={goPrevious} onBack={toTrack} onMiss={miss} onEnd={end} retry={mode !== 'check'} />;
  }

  const passed = passes(result);
  const accuracy = result.asked ? Math.round((100 * result.right) / result.asked) : 100;
  const lesson = lessons.find((l) => l.id === unit.lesson);
  return (
    <Page title={passed ? (mode === 'check' ? 'Test passed' : 'Lesson complete') : 'Not yet'} back={toTrack}>
      {passed && intro && <Remember title={unit.title} can={unit.can} intro={intro} missed={result.asked - result.right} lesson={lesson?.id} />}
      <div class="unit-end">
        {passed && <><span class="unit-badge"><Icon name="check" size={44} /></span><Crowns n={unitCrowns(store.data.profile, unit.id)} had={had} big /></>}
        <p class="unit-goal">{passed ? `You can now ${unit.can}.` : 'Work through the lesson and it will stick.'}</p>
        <div class="stats">
          <div class="stat"><b>{accuracy}%</b><span>Right first time</span></div>
          <div class="stat"><b>{result.combo}</b><span>Best run</span></div>
          <div class="stat"><b>{result.right}/{result.asked}</b><span>Questions</span></div>
        </div>
      </div>
      {passed ? (
        <Onward done={crownKey(unit.id)} plan={plan} onPlay={() => go('/play')}
          previous={previous} onAgain={() => another('learn')}
          onPractise={unitCrowns(store.data.profile, unit.id) < 3 ? () => another('practise') : undefined} />
      ) : <>
        <Button variant="primary" block onClick={() => go(`/drill/${unit.id}`, true)}>Learn this lesson</Button>
        <Button block variant="ghost" onClick={toTrack}>Done</Button>
      </>}
    </Page>
  );
}

export function DrillScreen({ id, check, again }: { id: string; check: boolean; again: boolean }) {
  const tracks = useTracks();
  if (!tracks) return <Page title="Learn" back={() => back('/learn')}><Loading /></Page>;
  const found = findUnit(tracks, id);
  if (!found) { go('/learn', true); return null; }
  return <Player track={found.track} at={found} check={check} again={again} />;
}
