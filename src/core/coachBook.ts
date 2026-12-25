/** The next idea of a known opening line, keyed by the position it applies to. */
import type { Opening } from '#openings';
import type { BookIdea } from './coach';
import { posKey } from './chess';
import { buildLine } from './pgn';

export function bookIdeas(openings: Opening[], side: 'white' | 'black', repertoire: string[] = []): Map<string, BookIdea> {
  const found = new Map<string, { id: string; name: string; uci: string; comment: string; mine: boolean }[]>();
  for (const o of openings) {
    if (o.side !== side) continue;
    for (const line of o.lines)
      for (const [i, m] of buildLine(line.pgn).entries()) {
        if ((i % 2 === 0) !== (side === 'white') || !m.comment) continue;
        const key = posKey(m.before);
        const at = found.get(key) ?? [];
        if (!at.some((x) => x.id === o.id && x.uci === m.uci)) at.push({ id: o.id, name: o.name, uci: m.uci, comment: m.comment, mine: repertoire.includes(o.id) });
        found.set(key, at);
      }
  }
  const out = new Map<string, BookIdea>();
  for (const [key, all] of found) {
    const at = all.some((x) => x.mine) ? all.filter((x) => x.mine) : all;
    // Several openings or several book moves here: no single idea to name.
    if (new Set(at.map((x) => x.id)).size === 1 && new Set(at.map((x) => x.uci)).size === 1) out.set(key, { name: at[0]!.name, comment: at[0]!.comment });
  }
  return out;
}
