// The Learn tab's first screen: carry on, the paths, then everything else.
import openings from '#openings';
import endgames from '#endgames';
import games from '#games';
import { go, useStore } from '../app';
import { levelFor } from '../core/elo';
import { crownOf, nextUnit, pathOpenings, unitsOf } from '../core/path';
import { continueUnit } from '../core/trackPlan';
import { currentIn, doneIn, trackIcon, unitsIn } from '../core/tracks';
import { Button, List, Page, Progress, Row } from '../ui/common';
import { Icon } from '../ui/icons';
import { Tile } from '../ui/PuzzleTrail';
import { useTracks } from '../ui/useTracks';
import '../styles/puzzletab.css';
import '../styles/tracks.css';

export function LearnHome() {
  const { data } = useStore();
  const p = data.profile;
  const tracks = useTracks();
  const next = tracks ? continueUnit(data, tracks) : null;
  const opening = next ? null : nextUnit(p);
  const lines = pathOpenings(p).flatMap((o) => unitsOf(o));
  const linesDone = lines.filter((u) => crownOf(p, u) > 0).length;
  const openingLevel = nextUnit(p)?.opening.level ?? levelFor(p.elo.puzzle);

  const card = (key: string, name: string, icon: string, level: string, done: number, total: number, to: string) => (
    <button type="button" key={key} class="trk-card" onClick={() => go(to)}>
      <Tile theme={icon} state="done" size={52} />
      <b>{name}</b>
      <span>{level}</span>
      <Progress value={total ? done / total : 0} />
      <span>{done} of {total} units</span>
    </button>
  );

  return (
    <Page title="Learn" class="trk-home" right={<Button variant="ghost" icon="search" label="Search everything" onClick={() => go('/search')} />}>
      {tracks && (next || opening) && (
        <section class="trk-continue">
          <div>
            <Tile theme={next ? trackIcon(next.track.id) : 'opening'} state="done" size={72} />
            <span>
              <small>{next ? next.track.name : opening!.opening.name}</small>
              <b>{next ? next.unit.title : opening!.unit.title}</b>
            </span>
          </div>
          <button type="button" class="pz-btn" onClick={() => go(next ? `/drill/${next.unit.id}` : `/unit/${opening!.opening.id}/${opening!.unit.n}`)}>Continue</button>
        </section>
      )}

      <section class="section">
        <h3>Paths</h3>
        <div class="trk-grid">
          {card('openings', 'Openings', 'opening', `Level ${openingLevel}`, linesDone, lines.length, '/learn/openings')}
          {tracks?.map((t) => {
            const all = unitsIn(t);
            const at = currentIn(p, t);
            return card(t.id, t.name, trackIcon(t.id), at ? `Level ${at.section.level}` : 'All learned', doneIn(p, t), all.length, `/track/${t.id}`);
          })}
        </div>
      </section>

      <section class="section">
        <h3>More to learn</h3>
        <List>
          <Row title="Lessons and courses" sub="Short lessons, checkmate patterns and the glossary" lead={<Icon name="learn" />} onClick={() => go('/learn/lessons')} />
          <Row title="Endgames" sub={`${endgames.length} positions to play out`} lead={<Icon name="target" />} onClick={() => go('/learn/endgames')} />
          <Row title="Model games" sub={`${games.length} games to guess the moves of`} lead={<Icon name="eye" />} onClick={() => go('/learn/games')} />
          <Row title="Openings list" sub={`${openings.length} openings with their plans`} lead={<Icon name="flag" />} onClick={() => go('/learn/openings')} />
          <Row title="My studies" sub="Your own lines, notes and PGN files" lead={<Icon name="learn" />} onClick={() => go('/studies')} />
        </List>
      </section>
    </Page>
  );
}
