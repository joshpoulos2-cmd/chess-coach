import type { Term } from '#glossary';

/** Terms that are mostly used as everyday words in lesson text, where a link would mislead. */
const PLAIN = new Set(['attack', 'check', 'draw', 'exchange', 'flag', 'hole', 'opening', 'space']);

export type Part = string | { text: string; term: Term };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Splits text at glossary terms. Only whole words match, so never part of a move or square name.
 * A term already in `seen` is left as text, and each one found is added to it.
 */
export function linkTerms(text: string, terms: Term[], seen: Set<string> = new Set()): Part[] {
  const byName = new Map(terms.filter((t) => !PLAIN.has(t.term.toLowerCase())).map((t) => [t.term.toLowerCase(), t]));
  if (!byName.size) return [text];
  // Longest first, so "discovered check" wins over shorter terms inside it.
  const names = [...byName.keys()].sort((a, b) => b.length - a.length).map(escape).join('|');
  const re = new RegExp(`(?<![A-Za-z0-9-])(${names})(s|es)?(?![A-Za-z0-9-])`, 'gi');
  const parts: Part[] = [];
  let from = 0;
  for (const m of text.matchAll(re)) {
    const term = byName.get(m[1]!.toLowerCase())!;
    // Short names in capitals, such as GM, must be written that way.
    if (term.term === term.term.toUpperCase() && m[1] !== term.term) continue;
    if (seen.has(term.term)) continue;
    seen.add(term.term);
    if (m.index > from) parts.push(text.slice(from, m.index));
    parts.push({ text: m[0], term });
    from = m.index + m[0].length;
  }
  if (from < text.length || !parts.length) parts.push(text.slice(from));
  return parts;
}

export const findTerm = (terms: Term[], name: string) => terms.find((t) => t.term.toLowerCase() === name.toLowerCase());
