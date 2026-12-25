import openings from '#openings';
import { useMemo, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { buildUnit, type Bite, type BuildOptions } from '../core/bites';
import { crownOf, currentUnit, unitsOf, unlocked, type Unit as PathUnit } from '../core/path';
import { buildCourse } from '../core/course';
import { startPlayIt } from '../core/playIt';
import { loadedTracks } from '../core/tracks';
import { recordMiss, recordUnit } from '../core/record';
import { openLesson } from '../core/resume';
import { play } from '../core/sound';
import { BiteSession, type SessionResult } from '../ui/BiteSession';
import { Button, Page, Sheet } from '../ui/common';
import { Crowns } from '../ui/Crowns';
import { Icon } from '../ui/icons';
import { usePlanStep } from '../ui/PlanNext';
import { useTracks } from '../ui/useTracks';

export function PathScreen({ id }: { id: string }) {
  const p = useStore().data.profile;
  const o = openings.find((x) => x.id === id);
  const [locked, setLocked] = useState<PathUnit | null>(null);
  if (!o) { go('/learn/openings', true); return null; }
  const units = unitsOf(o);
  const current = currentUnit(p, units);
  const done = units.filter((u) => crownOf(p, u) > 0).length;
  return (
    <Page title={o.name} back={() => back('/learn/openings')}>
      <p class="muted">{done === units.length ? 'Every unit learned. Go back for more crowns, then play it.' : `${done} of ${units.length} units learned.`}</p>
      <ol class="trail">
        {units.map((u) => {
          const c = crownOf(p, u);
          const open = unlocked(p, units, u.n);
          const here = u === current;
          return (
            <li key={u.key} class={`${here ? 'now' : ''}${c ? ' done' : ''}${open ? '' : ' shut'}`}>
              <button type="button" class="node" aria-label={`${u.title}, ${c} of 3 crowns${open ? '' : ', locked'}`}
                onClick={() => (open ? go(`/unit/${o.id}/${u.n}`) : setLocked(u))}>
                <b>{u.n + 1}</b>
              </button>
              <div>
                <strong>{u.title}</strong>
                <Crowns n={c} />
                {here && <>
                  <p class="muted small">You will learn to {u.goal}.</p>
                  <div class="trail-actions">
                    <Button variant="primary" onClick={() => go(`/unit/${o.id}/${u.n}`)}>Start</Button>
                    <Button variant="ghost" onClick={() => go(`/unit/${o.id}/${u.n}/check`)}>I know this</Button>
                  </div>
                </>}
              </div>
            </li>
          );
        })}
      </ol>
      <section class="panel">
        <h2>Play it</h2>
        <p class="muted small">A game that starts from this opening. Review it afterwards to see where you left the path.</p>
        <Button block variant={done === units.length ? 'primary' : 'secondary'} onClick={() => startPlayIt(store, o)}>Play it</Button>
      </section>
      <Button block variant="ghost" icon="learn" onClick={() => go(`/opening/${o.id}`)}>Plans and full lines</Button>
      {locked && (
        <Sheet title={locked.title} onClose={() => setLocked(null)}>
          <p class="muted">Units open in order. If you know this one already, six quick questions will clear it and the ones before it.</p>
          <Button variant="primary" onClick={() => go(`/unit/${o.id}/${locked.n}/check`)}>Take the test</Button>
          <Button onClick={() => setLocked(null)}>Not now</Button>
        </Sheet>
      )}
    </Page>
  );
}

export function UnitScreen({ id, n, check }: { id: string; n: number; check: boolean }) {
  const o = openings.find((x) => x.id === id);
  const unit = o && unitsOf(o)[n];
  // Decided once, on entry: the first time shows each move, later runs ask from memory.
  const [entry] = useState<BuildOptions['mode']>(() => (check ? 'check' : unit && crownOf(store.data.profile, unit) > 0 ? 'practise' : 'learn'));
  const [round, setRound] = useState(0);
  const run = useMemo(() => openLesson(`unit:${id}:${n}${check ? ':check' : ''}`, entry, (m, rng) => (o ? buildUnit(o, n, { mode: m, rng }) : [])), [id, n, round]);
  const { mode, bites } = run;
  const [result, setResult] = useState<SessionResult | null>(null);
  const plan = usePlanStep('opening');
  useTracks();
  if (!o || !unit || !bites.length) { go('/learn/openings', true); return null; }
  const units = unitsOf(o);
  const toPath = () => back(`/path/${o.id}`);

  const miss = (b: Bite) => void recordMiss(store, o.id, b);
  const end = (r: SessionResult) => {
    setResult(r);
    const passed = mode !== 'check' || r.asked - r.right <= 1;
    if (passed) void recordUnit(store, o, unit, mode, r);
    play(passed ? 'success' : 'fail');
  };

  if (result) {
    const accuracy = result.asked ? Math.round((100 * result.right) / result.asked) : 100;
    const passed = mode !== 'check' || result.asked - result.right <= 1;
    // The same next lesson as on the Learn trail and on Home.
    const onward = passed ? buildCourse(store.data.profile, loadedTracks()).next : null;
    return (
      <Page title={passed ? (mode === 'check' ? 'Test passed' : 'Unit complete') : 'Not yet'} back={toPath}>
        <div class="unit-end">
          {passed && <><span class="unit-badge"><Icon name="check" size={44} /></span><Crowns n={crownOf(store.data.profile, unit)} big /></>}
          <p class="unit-goal">{passed ? `You can now ${unit.goal}.` : 'Work through the unit and it will stick.'}</p>
          <div class="stats">
            <div class="stat"><b>{accuracy}%</b><span>Right first time</span></div>
            <div class="stat"><b>{result.combo}</b><span>Best run</span></div>
            <div class="stat"><b>{result.right}/{result.asked}</b><span>Questions</span></div>
          </div>
        </div>
        {!passed && <Button variant="primary" block onClick={() => go(`/unit/${o.id}/${n}`, true)}>Learn this unit</Button>}
        {passed && plan.complete && <Button variant="primary" block onClick={plan.next}>Continue plan</Button>}
        {onward && <Button variant={plan.complete ? 'secondary' : 'primary'} block onClick={() => go(onward.to, true)}>Next: {onward.title}</Button>}
        {passed && n === units.length - 1 && <Button variant={plan.complete || onward ? 'secondary' : 'primary'} block onClick={() => startPlayIt(store, o)}>Play it</Button>}
        {passed && mode !== 'check' && <Button block onClick={() => { setResult(null); setRound(round + 1); }}>Again for another crown</Button>}
        <Button block variant="ghost" onClick={toPath}>Done</Button>
      </Page>
    );
  }
  return <BiteSession key={round} bites={bites} lesson={run} orientation={o.side} onBack={toPath} onMiss={miss} onEnd={end} retry={mode !== 'check'} />;
}
