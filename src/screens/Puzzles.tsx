import { useEffect, useState } from 'preact/hooks';
import { go, useStore } from '../app';
import { loadIndex } from '../core/puzzleData';
import { dueCards } from '../core/srs';
import { dayKey, themeLabel } from '../core/stats';
import { Button, List, Loading, Page, Row } from '../ui/common';
import { Icon } from '../ui/icons';

export function Puzzles() {
  const { profile: p, cards } = useStore().data;
  const [themes, setThemes] = useState<string[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { loadIndex().then((i) => setThemes(i.available), (e: Error) => setError(e.message)); }, []);
  const due = dueCards(cards).length;

  return (
    <Page title="Puzzles">
      <section class="hero">
        <div>
          <div class="big">{p.elo.puzzle}</div>
          <p>Puzzle Elo</p>
        </div>
        <Button variant="primary" block onClick={() => go('/puzzles/train')}>Train</Button>
        <p>Picked just below your level, mostly from your weak spots.</p>
      </section>
      <List>
        <Row title="Daily puzzle" sub="One position, the same all day" lead={<Icon name="today" />} trail={p.daily?.date === dayKey() && p.daily.done ? 'Done' : ''} onClick={() => go('/puzzles/daily')} />
        <Row title="Review" sub="Positions you missed, spaced for memory" lead={<Icon name="refresh" />} trail={due ? `${due} due` : 'None due'} onClick={() => go('/review')} />
      </List>
      <section class="section">
        <h3>Practice</h3>
        <List>
          <Row title="Puzzle Rush" sub="3 or 5 minutes, 3 strikes" lead={<Icon name="bolt" />} trail={`Best ${p.rushBest}`} onClick={() => go('/puzzles/rush')} />
          <Row title="Puzzle Streak" sub="No clock, one miss ends it" lead={<Icon name="flame" />} trail={`Best ${p.best?.streak ?? 0}`} onClick={() => go('/puzzles/streak')} />
          <Row title="Coordinates" sub="Find the square in 30 seconds" lead={<Icon name="target" />} onClick={() => go('/puzzles/coords')} />
        </List>
      </section>
      <section class="section">
        <h3>By theme</h3>
        {error && <div class="banner"><p>{error}</p></div>}
        {!themes && !error && <Loading />}
        {themes && (
          <List>
            {[...themes].sort((a, b) => themeLabel(a).localeCompare(themeLabel(b))).map((t) => (
              <Row key={t} title={themeLabel(t)} trail={p.themes[t] ? `${p.themes[t]!.elo}` : 'New'} onClick={() => go(`/puzzles/train/${t}`)} />
            ))}
          </List>
        )}
      </section>
    </Page>
  );
}
