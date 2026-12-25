import openings from '#openings';
import { back, go, store, useStore } from '../app';
import { mastery, lineKey } from '../core/daily';
import { parseAnnotated } from '../core/pgn';
import { Button, List, Page, Ring, Row } from '../ui/common';
import { OpeningExplorer } from '../ui/OpeningExplorer';

const preview = (pgn: string) => parseAnnotated(pgn).slice(0, 6)
  .map((t, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${t.san}` : t.san)).join(' ');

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
            <Row key={l.name} title={l.name} sub={preview(l.pgn)} lead={<Ring value={mastery(p, o.id, i)} />}
              onClick={() => go(`/opening/${o.id}/learn/${i}`)} />
          ))}
        </List>
        <p class="muted small">Tap a line to learn it. Three clean practice runs master it.</p>
      </section>
      <Button block onClick={() => go(learned ? `/opening/${o.id}/practise` : `/opening/${o.id}/learn/${Math.max(0, unlearned)}`)}>
        {learned ? 'Practise from memory' : 'Start learning'}
      </Button>
      {learned && unlearned >= 0 && <Button block onClick={() => go(`/opening/${o.id}/learn/${unlearned}`)}>Learn the next line</Button>}
      <Button block variant={mine ? 'ghost' : 'secondary'} icon={mine ? 'check' : 'plus'} onClick={toggle}>
        {mine ? 'In your repertoire. Tap to remove' : 'Add to repertoire'}
      </Button>
      <OpeningExplorer key={o.id} opening={o} />
    </Page>
  );
}
