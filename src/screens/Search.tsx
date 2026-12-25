import glossary, { type Term } from '#glossary';
import { useMemo, useState } from 'preact/hooks';
import { back, go, store } from '../app';
import { findTerm } from '../core/glossary';
import { buildIndex, KINDS, search, type Item, type Kind } from '../core/search';
import { List, Page, Row } from '../ui/common';
import { Icon, type IconName } from '../ui/icons';
import { TermSheet } from '../ui/Terms';
import { useTracks } from '../ui/useTracks';

const LEAD: Record<Kind, IconName> = { lesson: 'learn', unit: 'target', opening: 'flag', endgame: 'target', pattern: 'puzzle', game: 'eye', bot: 'play', term: 'info' };
const FEW = 4;
/** Kept so coming back from a result shows the same list. */
let kept = '';

export function Search() {
  const [query, setQuery] = useState(kept);
  const [full, setFull] = useState<Kind | null>(null);
  const [term, setTerm] = useState<Term | null>(null);
  const tracks = useTracks();
  const index = useMemo(() => buildIndex(tracks ?? []), [tracks]);
  const hits = search(index, query);

  const open = (item: Item) => {
    if (item.kind === 'term') return setTerm(findTerm(glossary, item.id) ?? null);
    if (item.kind === 'bot') {
      void store.commit((tx) => { tx.profile.settings.bot = item.id; });
      return go('/play');
    }
    go(`/${item.kind === 'game' ? 'model' : item.kind === 'unit' ? 'track' : item.kind}/${item.id}`);
  };

  const kinds = (Object.keys(KINDS) as Kind[]).filter((k) => hits.some((h) => h.kind === k));
  return (
    <Page title="Search" back={() => back('/learn')}>
      <input type="search" aria-label="Search everything" placeholder="Try fork, London or Philidor" value={query}
        onInput={(e) => { setQuery((kept = e.currentTarget.value)); setFull(null); }} />
      {!query.trim() && <p class="muted">Finds lessons, openings, endgames, checkmate patterns, model games, opponents and chess words.</p>}
      {query.trim() && !hits.length && <p class="muted">Nothing matches "{query.trim()}".</p>}
      {kinds.map((kind) => {
        const list = hits.filter((h) => h.kind === kind);
        const shown = full === kind ? list : list.slice(0, FEW);
        return (
          <section class="section" key={kind}>
            <h3>{KINDS[kind]} ({list.length})</h3>
            <List>
              {shown.map((h) => <Row key={h.id} title={h.title} sub={<span class="clamp">{h.sub}</span>} lead={<Icon name={LEAD[kind]} />} onClick={() => open(h)} />)}
              {list.length > shown.length && <Row title={`Show all ${list.length}`} onClick={() => setFull(kind)} />}
            </List>
          </section>
        );
      })}
      {term && <TermSheet term={term} onClose={() => setTerm(null)} />}
    </Page>
  );
}
