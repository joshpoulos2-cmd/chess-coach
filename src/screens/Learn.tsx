import { useState } from 'preact/hooks';
import games from '#games';
import openings, { type Opening } from '#openings';
import { go, useStore } from '../app';
import { levelFor, mastery } from '../core/daily';
import { crownOf, pathOpenings, unitsOf } from '../core/path';
import { fits, gapSlots, openingVs, recommend } from '../core/repertoire';
import { roadmap } from '../core/roadmap';
import { LessonsHome } from './Courses';
import { Endgames } from './Endgames';
import { Button, List, Page, Progress, Ring, Row, Segmented } from '../ui/common';
import { Icon } from '../ui/icons';
import { LEVEL_NAME, levelBadge, LEVELS } from '../ui/level';

export { levelBadge };

function Games() {
  const p = useStore().data.profile;
  return (
    <>
      {LEVELS.map((level) => {
        const list = games.filter((g) => g.level === level);
        if (!list.length) return null;
        return (
          <section class="section" key={level}>
            <h3>{level}. {LEVEL_NAME[level]}</h3>
            <List>
              {list.map((g) => {
                const st = p.models[g.id];
                return (
                  <Row key={g.id} title={g.title}
                    sub={`${g.white} vs ${g.black}, ${g.year}${st?.done && st.asked ? `. Found ${st.found} of ${st.asked}` : ''}`}
                    lead={<Icon name={st?.done ? 'check' : 'eye'} />}
                    onClick={() => go(`/model/${g.id}`)} />
                );
              })}
            </List>
          </section>
        );
      })}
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
  const gap = gapSlots(p, openings, roadmap(data).current.n).find((s) => s !== 'white' && s !== 'black');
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
      {!q && (
        <section class="section">
          <h3>Your path</h3>
          <List>
            {pathOpenings(p, openings).map((o) => {
              const units = unitsOf(o);
              const done = units.filter((u) => crownOf(p, u) > 0).length;
              return (
                <Row key={o.id} title={o.name} sub={`${o.side === 'white' ? 'As White' : `As Black ${VS_LABEL[openingVs(o)]}`}, ${done} of ${units.length} units`}
                  lead={<Ring value={units.length ? done / units.length : 0} />} onClick={() => go(`/path/${o.id}`)} />
              );
            })}
          </List>
        </section>
      )}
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

const TABS = { lessons: LessonsHome, openings: Openings, endgames: Endgames, games: Games };

export function Learn({ tab }: { tab: string }) {
  const current = tab in TABS ? (tab as keyof typeof TABS) : 'lessons';
  const Body = TABS[current];
  return (
    <Page title="Learn" right={<Button variant="ghost" icon="search" label="Search everything" onClick={() => go('/search')} />}>
      <Segmented label="Section" options={[['lessons', 'Lessons'], ['openings', 'Openings'], ['endgames', 'Endgames'], ['games', 'Games']]}
        value={current} onChange={(v) => go(`/learn/${v}`, true)} />
      <List><Row title="My studies" sub="Your own lines, notes and PGN files" lead={<Icon name="learn" />} onClick={() => go('/studies')} /></List>
      <Body />
    </Page>
  );
}
