import glossary, { type Term } from '#glossary';
import { useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { go } from '../app';
import { findTerm, linkTerms } from '../core/glossary';
import { Button, Sheet } from './common';

export function TermSheet({ term, onClose }: { term: Term; onClose: () => void }) {
  const [shown, setShown] = useState(term);
  const see = (shown.see ?? []).flatMap((n) => findTerm(glossary, n) ?? []);
  return createPortal(
    <Sheet title={shown.term} onClose={onClose}>
      <p>{shown.meaning}</p>
      {see.length > 0 && (
        <div class="see">
          <span class="muted small">See also</span>
          {see.map((t) => <button type="button" class="pick" key={t.term} onClick={() => setShown(t)}>{t.term}</button>)}
        </div>
      )}
      {shown.link && <Button onClick={() => { onClose(); go(shown.link!.replace(/^#/, '')); }}>Open</Button>}
      <Button variant="primary" onClick={onClose}>Close</Button>
    </Sheet>,
    document.body,
  );
}

/** Text with its glossary terms underlined. `before` holds earlier text, so only a first use is marked. */
export function Terms({ text, before = [] }: { text: string; before?: string[] }) {
  const [open, setOpen] = useState<Term | null>(null);
  const seen = new Set<string>();
  for (const t of before) linkTerms(t, glossary, seen);
  return (
    <>
      {linkTerms(text, glossary, seen).map((p) => (typeof p === 'string' ? p
        : <button type="button" class="term" onClick={() => setOpen(p.term)}>{p.text}</button>))}
      {open && <TermSheet term={open} onClose={() => setOpen(null)} />}
    </>
  );
}
