import glossary, { type Term } from '#glossary';
import { useState } from 'preact/hooks';
import { back } from '../app';
import { findTerm } from '../core/glossary';
import { List, Page, Row } from '../ui/common';
import { TermSheet } from '../ui/Terms';

const SORTED = [...glossary].sort((a, b) => a.term.localeCompare(b.term, 'en'));

export function Glossary({ name }: { name?: string }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Term | null>(() => (name ? findTerm(glossary, name) ?? null : null));
  const q = query.trim().toLowerCase();
  // Terms that start with the query first, then those that mention it.
  const rank = (t: Term) => (t.term.toLowerCase().startsWith(q) ? 0 : t.term.toLowerCase().includes(q) ? 1 : 2);
  const list = q
    ? SORTED.filter((t) => `${t.term} ${t.meaning}`.toLowerCase().includes(q)).sort((a, b) => rank(a) - rank(b))
    : SORTED;
  return (
    <Page title="Glossary" back={() => back('/learn/lessons')}>
      <input type="search" aria-label="Search the glossary" placeholder={`Search ${glossary.length} words`} value={query}
        onInput={(e) => setQuery(e.currentTarget.value)} />
      {list.length
        ? <List>{list.map((t) => <Row key={t.term} title={t.term} sub={t.meaning} chevron={false} onClick={() => setOpen(t)} />)}</List>
        : <p class="muted">No word matches "{query.trim()}".</p>}
      {open && <TermSheet key={open.term} term={open} onClose={() => setOpen(null)} />}
    </Page>
  );
}
