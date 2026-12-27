import openings, { type Opening as Opening_ } from '#openings';
import { MOVE_SECONDS, weakLines } from '../core/openingPractice';
import type { Profile } from '../core/types';
import { back, go, store, useStore } from '../app';
import { mastery, lineKey } from '../core/daily';
import { parseAnnotated } from '../core/pgn';
import { pausedAt } from '../core/paused';
import { trainKey } from './OpeningTrain';
import { Button, List, Page, Ring, Row, Segmented } from '../ui/common';
import { OpeningExplorer } from '../ui/OpeningExplorer';

const preview = (pgn: string) => parseAnnotated(pgn).slice(0, 6)
  .map((t, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${t.san}` : t.san)).join(' ');

function PractiseOptions({ opening, profile }: { opening: Opening_; profile: Profile }) {
  const drill = profile.openingDrill ?? { weak: false, timed: false };
  const set = (next: Partial<typeof drill>) => void store.commit((tx) => { tx.profile.openingDrill = { ...drill, ...next }; });
  const weak = weakLines(profile, opening).length;
  return (
    <>
      <Segmented label="Lines to practise" value={drill.weak ? 'weak' : 'all'} onChange={(v) => set({ weak: v === 'weak' })}
        options={[['all', 'All lines'], ['weak', 'Weak lines only']]} />
      <Segmented label="Clock" value={drill.timed ? 'timed' : 'free'} onChange={(v) => set({ timed: v === 'timed' })}
        options={[['free', 'No clock'], ['timed', `${MOVE_SECONDS} s a move`]]} />
      <p class="muted small">
        The opponent picks replies by how often master games play them.
        {drill.weak && (weak ? ` ${weak} ${weak === 1 ? 'line is' : 'lines are'} not yet mastered.` : ' Every line is mastered, so all are practised.')}
      </p>
    </>
  );
}

export function Opening({ id }: { id: string }) {
  const p = useStore().data.profile;
  const o = openings.find((x) => x.id === id);
  if (!o) { go('/learn/openings', true); return null; }
  const mine = p.repertoire.includes(o.id);
  const learned = o.lines.some((_, i) => p.lines[lineKey(o.id, i)]?.learned);
  const unlearned = o.lines.findIndex((_, i) => !p.lines[lineKey(o.id, i)]?.learned);
  const toggle = () => void store.commit((tx) => {
    const r = tx.profile.repertoire;
    tx.profile.repertoire = mine ? r.filter((x) => x !== o.id) : [...r, o.id];
  });
  return (
    <Page title={o.name} back={() => back('/learn/openings')}>
      <p>{o.blurb}</p>
      <Button variant="primary" block onClick={() => go(`/path/${o.id}`)}>Follow the path</Button>
      <section class="section">
        <h3>Your plans</h3>
        <ul class="plans">{o.plans.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>
      <section class="section">
        <h3>Lines</h3>
        <List>
          {o.lines.map((l, i) => (
            <Row key={l.name} title={l.name} sub={pausedAt(p, trainKey(o.id, i)) ? `Continue, ${pausedAt(p, trainKey(o.id, i))!.moves.length} moves played` : preview(l.pgn)} lead={<Ring value={mastery(p, o.id, i)} />}
              onClick={() => go(`/opening/${o.id}/learn/${i}`)} />
          ))}
        </List>
        <p class="muted small">Tap a line to learn it. Three clean practice runs master it.</p>
      </section>
      <Button block onClick={() => go(learned ? `/opening/${o.id}/practise` : `/opening/${o.id}/learn/${Math.max(0, unlearned)}`)}>
        {learned ? 'Practise from memory' : 'Start learning'}
      </Button>
      {learned && <PractiseOptions opening={o} profile={p} />}
      {learned && unlearned >= 0 && <Button block onClick={() => go(`/opening/${o.id}/learn/${unlearned}`)}>Learn the next line</Button>}
      <Button block variant={mine ? 'ghost' : 'secondary'} icon={mine ? 'check' : 'plus'} onClick={toggle}>
        {mine ? 'In My openings. Tap to remove' : 'Add to My openings'}
      </Button>
      <OpeningExplorer key={o.id} opening={o} />
    </Page>
  );
}
