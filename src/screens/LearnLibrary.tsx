// The lesson library: everything that is not the next step, grouped by kind.
import endgames from '#endgames';
import games from '#games';
import openings from '#openings';
import { back, go, useStore } from '../app';
import { doneIn, trackIcon, unitsIn } from '../core/tracks';
import { List, Page, Row } from '../ui/common';
import { Icon, type IconName } from '../ui/icons';
import { ThemeIcon } from '../ui/themeIcons';
import { useTracks } from '../ui/useTracks';

export function LearnLibrary() {
  const p = useStore().data.profile;
  const tracks = useTracks();
  const row = (title: string, sub: string, icon: IconName, to: string) => (
    <Row title={title} sub={sub} lead={<Icon name={icon} />} onClick={() => go(to)} />
  );
  return (
    <Page title="Lesson library" back={() => back('/learn')}>
      {!!tracks?.length && (
        <section class="section">
          <h3>Paths by subject</h3>
          <List>
            {tracks.map((t) => (
              <Row key={t.id} title={t.name} sub={`${doneIn(p, t)} of ${unitsIn(t).length} units passed`}
                lead={<ThemeIcon theme={trackIcon(t.id)} size={22} />} onClick={() => go(`/track/${t.id}`)} />
            ))}
          </List>
        </section>
      )}
      <section class="section">
        <h3>Study</h3>
        <List>
          {row('Lessons and courses', 'Short lessons on one idea each', 'learn', '/learn/lessons')}
          {row('Openings', `${openings.length} openings and your own paths`, 'flag', '/learn/openings')}
          {row('My studies', 'Your own lines, notes and PGN files', 'learn', '/studies')}
        </List>
      </section>
      <section class="section">
        <h3>Practise</h3>
        <List>
          {row('Endgames to play out', `${endgames.length} positions`, 'target', '/learn/endgames')}
          {row('Model games', `${games.length} games to guess the moves of`, 'eye', '/learn/games')}
          {row('Checkmate patterns', 'Every named mate, with a diagram', 'puzzle', '/patterns')}
        </List>
      </section>
      <section class="section">
        <h3>Look up</h3>
        <List>
          {row('Glossary', 'What chess words mean', 'info', '/glossary')}
          {row('Search', 'Lessons, openings, games and more', 'search', '/search')}
        </List>
      </section>
    </Page>
  );
}
