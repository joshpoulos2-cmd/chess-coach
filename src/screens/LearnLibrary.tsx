// The lesson library: one big tile for each subject, with how far you are. A tap opens its list.
import endgames from '#endgames';
import games from '#games';
import openings from '#openings';
import { useState } from 'preact/hooks';
import { back, go, useStore } from '../app';
import { doneIn, trackIcon, unitsIn } from '../core/tracks';
import { List, Page, Progress, Row, Sheet } from '../ui/common';
import { Icon } from '../ui/icons';
import { Place, PlaceTile, type PlaceName } from '../ui/Place';
import { ThemeIcon } from '../ui/themeIcons';
import { useTracks } from '../ui/useTracks';
import '../styles/lean.css';

/** The subjects with a tile of their own. The others are under More. */
const TILED = ['tactics', 'middlegame', 'endgames', 'attack'];
const LINES = openings.reduce((n, o) => n + o.lines.length, 0);

export function LearnLibrary() {
  const p = useStore().data.profile;
  const tracks = useTracks();
  const [more, setMore] = useState(false);
  const row = (title: string, sub: string, place: PlaceName, to: string) => (
    <Row title={title} sub={sub} lead={<Place name={place} />} onClick={() => go(to)} />
  );
  const tile = (key: string, name: string, icon: preact.ComponentChildren, note: string, done: number, total: number, onClick: () => void) => (
    <button type="button" class="subject" key={key} onClick={onClick}>
      {icon}
      <b>{name}</b>
      <small>{note}</small>
      {total > 0 && <Progress value={done / total} />}
    </button>
  );
  const track = (id: string) => {
    const t = tracks?.find((x) => x.id === id);
    if (!t) return null;
    const done = doneIn(p, t);
    const total = unitsIn(t).length;
    return tile(t.id, t.name, <PlaceTile hue="teal" size={48}><ThemeIcon theme={trackIcon(t.id)} size={30} /></PlaceTile>, `${done} of ${total} passed`, done, total, () => go(`/track/${t.id}`));
  };
  const learned = Object.values(p.lines).filter((l) => l.learned).length;
  const rest = tracks?.filter((t) => !TILED.includes(t.id)) ?? [];
  return (
    <Page title="Lesson library" back={() => back('/learn')}>
      <div class="subjects">
        {tile('openings', 'Openings', <Place name="openings" size={48} />, `${learned} of ${LINES} lines learned`, learned, LINES, () => go('/learn/openings'))}
        {TILED.map(track)}
        {tile('more', 'More', <PlaceTile hue="teal" size={48}><Icon name="menu" size={28} /></PlaceTile>, 'Courses, games, search', 0, 0, () => setMore(true))}
      </div>
      {more && (
        <Sheet title="More to study" onClose={() => setMore(false)}>
          <List>
            {rest.map((t) => (
              <Row key={t.id} title={t.name} sub={`${doneIn(p, t)} of ${unitsIn(t).length} passed`}
                lead={<PlaceTile hue="teal"><ThemeIcon theme={trackIcon(t.id)} size={22} /></PlaceTile>} onClick={() => go(`/track/${t.id}`)} />
            ))}
            {row('Lessons and courses', 'Short lessons on one idea each', 'learn', '/learn/lessons')}
            {row('Endgames to play out', `${endgames.length} positions`, 'endgames', '/learn/endgames')}
            {row('Model games', `${games.length} games to guess the moves of`, 'model', '/learn/games')}
            {row('Checkmate patterns', 'Every named mate, with a diagram', 'patterns', '/patterns')}
            {row('My studies', 'Your own lines, notes and PGN files', 'studies', '/studies')}
            {row('Glossary', 'What chess words mean', 'glossary', '/glossary')}
            {row('Search', 'Lessons, openings, games and more', 'search', '/search')}
          </List>
        </Sheet>
      )}
    </Page>
  );
}
