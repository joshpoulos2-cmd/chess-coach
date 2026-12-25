import { useState } from 'preact/hooks';
import lessons from '#lessons';
import openings from '#openings';
import { go, useStore } from '../app';
import { levelFor, mastery, nextLesson } from '../core/daily';
import { List, Page, Progress, Row, Segmented } from '../ui/common';
import { Icon } from '../ui/icons';

const LEVEL_NAME = ['', 'Foundations', 'Tactics', 'Planning', 'Calculation', 'Mastery'];
export const levelBadge = (level: number) => ['', 'Under 900', '900+', '1200+', '1500+', '1800+'][level]!;

function Lessons() {
  const p = useStore().data.profile;
  const next = nextLesson(p);
  return (
    <>
      {[1, 2, 3, 4, 5].map((level) => (
        <section class="section" key={level}>
          <h3>{level}. {LEVEL_NAME[level]}</h3>
          <List>
            {lessons.filter((l) => l.level === level).map((l) => {
              const st = p.lessons[l.id];
              return (
                <Row key={l.id} title={l.title}
                  sub={st?.done ? 'Completed' : st?.step ? `In progress, step ${st.step + 1} of ${l.steps.length}` : `${l.mins} min`}
                  lead={<Icon name={st?.done ? 'check' : 'learn'} />}
                  trail={next?.id === l.id ? <span class="chip good">Next for you</span> : null}
                  onClick={() => go(`/lesson/${l.id}`)} />
              );
            })}
          </List>
        </section>
      ))}
    </>
  );
}

function Openings() {
  const p = useStore().data.profile;
  const [side, setSide] = useState<'white' | 'black'>((sessionStorage.getItem('side') as 'black') || 'white');
  const level = levelFor(p.elo.puzzle);
  const list = openings.filter((o) => o.side === side).sort((a, b) =>
    Number(p.repertoire.includes(b.id)) - Number(p.repertoire.includes(a.id)) || a.level - b.level);
  return (
    <>
      <Segmented label="Colour" options={[['white', 'As White'], ['black', 'As Black']]} value={side}
        onChange={(v) => { sessionStorage.setItem('side', v); setSide(v); }} />
      <div class="cards">
        {list.map((o) => {
          const done = o.lines.reduce((s, _, i) => s + mastery(p, o.id, i), 0) / o.lines.length;
          return (
            <button type="button" class="opening-card" key={o.id} onClick={() => go(`/opening/${o.id}`)}>
              <b>{o.name}</b>
              <span class="muted small">{p.repertoire.includes(o.id) ? 'In your repertoire' : o.tag}</span>
              <span class={`chip${o.level <= level ? ' good' : ''}`}>{levelBadge(o.level)}</span>
              <Progress value={done} />
            </button>
          );
        })}
      </div>
    </>
  );
}

export function Learn({ tab }: { tab: string }) {
  return (
    <Page title="Learn">
      <Segmented label="Section" options={[['lessons', 'Lessons'], ['openings', 'Openings']]} value={tab === 'openings' ? 'openings' : 'lessons'}
        onChange={(v) => go(`/learn/${v}`, true)} />
      {tab === 'openings' ? <Openings /> : <Lessons />}
    </Page>
  );
}
