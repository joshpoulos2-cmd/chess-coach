import { useEffect, useState } from 'preact/hooks';
import { go, useStore } from '../app';
import { loadIndex } from '../core/puzzleData';
import { dueCards } from '../core/srs';
import { themeLabel } from '../core/stats';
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
        <Row title="Puzzle Rush" sub="3 minutes, 3 strikes, unrated" lead={<Icon name="bolt" />} trail={`Best ${p.rushBest}`} onClick={() => go('/puzzles/rush')} />
        <Row title="Review" sub="Positions you missed, spaced for memory" lead={<Icon name="refresh" />} trail={due ? `${due} due` : 'None due'} onClick={() => go('/review')} />
      </List>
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
