import { useState } from 'preact/hooks';
import lessons from '#lessons';
import openings, { type Opening } from '#openings';
import { go, useStore } from '../app';
import { levelFor, mastery, nextLesson } from '../core/daily';
import { fits, openingVs, recommend, unmetSlots } from '../core/repertoire';
import { roadmap } from '../core/roadmap';
import { List, Page, Progress, Row, Segmented } from '../ui/common';
import { Icon } from '../ui/icons';

const LEVEL_NAME = ['', 'Foundations', 'Tactics', 'Planning', 'Calculation', 'Mastery'];
export const levelBadge = (level: number) => ['', 'Under 900', '900+', '1200+', '1500+', '1800+'][level]!;

function Lessons() {
  const { data } = useStore();
  const p = data.profile;
  const next = nextLesson(p, roadmap(data).current.n);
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

const SEARCH_FROM = 12;
const VS_ORDER = { e4: 0, d4: 1, other: 2 };
const VS_LABEL = { e4: 'vs e4', d4: 'vs d4', other: 'vs others' };

function Openings() {
  const { data } = useStore();
  const p = data.profile;
  const [query, setQuery] = useState('');
  const level = levelFor(p.elo.puzzle);
  const gap = unmetSlots(p, openings, roadmap(data).current.n).find((s) => s !== 'white' && s !== 'black');
  const free = (o: Opening) => !p.repertoire.includes(o.id);
  // One suggestion per side; for Black, the reply the roadmap still misses comes first.
  const picks = [
    recommend(openings, level, (o) => free(o) && o.side === 'white'),
    (gap && recommend(openings, level, (o) => free(o) && fits(o, gap)))
      || recommend(openings, level, (o) => free(o) && o.side === 'black'),
  ].map((o) => o?.id);
  const q = query.trim().toLowerCase();
  const section = (side: 'white' | 'black', title: string) => {
    const list = openings
      .filter((o) => o.side === side && (!q || `${o.name} ${o.tag}`.toLowerCase().includes(q)))
      .sort((a, b) => Number(free(a)) - Number(free(b))
        || (side === 'black' ? VS_ORDER[openingVs(a)] - VS_ORDER[openingVs(b)] : 0)
        || a.level - b.level);
    if (!list.length) return null;
    return (
      <section class="section">
        <h3>{title} ({list.length})</h3>
        <div class="cards">
          {list.map((o) => {
            const done = o.lines.reduce((s, _, i) => s + mastery(p, o.id, i), 0) / o.lines.length;
            return (
              <button type="button" class="opening-card" key={o.id} onClick={() => go(`/opening/${o.id}`)}>
                <b>{o.name}</b>
                {picks.includes(o.id) && <span class="pick-mark">Recommended for you</span>}
                <span class="muted small">{p.repertoire.includes(o.id) ? 'In your repertoire' : o.tag}</span>
                <span class="opening-meta">
                  <span class={`chip${o.level <= level ? ' good' : ''}`}>{levelBadge(o.level)}</span>
                  {side === 'black' && <span class="chip">{VS_LABEL[openingVs(o)]}</span>}
                </span>
                <Progress value={done} />
              </button>
            );
          })}
        </div>
      </section>
    );
  };
  const white = section('white', 'As White');
  const black = section('black', 'As Black against e4 / d4 / other');
  return (
    <>
      {openings.length > SEARCH_FROM && (
        <input type="search" placeholder="Search openings" aria-label="Search openings" value={query}
          onInput={(e) => setQuery(e.currentTarget.value)} />
      )}
      {white}
      {black}
      {!white && !black && <p class="muted">No opening matches "{query.trim()}".</p>}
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
