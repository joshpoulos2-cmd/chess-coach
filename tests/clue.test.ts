import { Chess, type Square } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { captureGain, tryMove } from '../src/core/chess';
import { findClue, lookFor, type Claim } from '../src/core/clue';
import { whyLine } from '../src/core/why';

// Every claim is checked again here with chess.js alone, over puzzles from public/data.
// PUZZLES_PER_BAND=125 npx vitest run tests/clue.test.ts for the full sweep of 1625.
type Raw = [string, string, string, number, number[]];
const bands = import.meta.glob<Raw[]>('../public/data/puzzles/*.json', { eager: true, import: 'default' });
const themes = (bands['../public/data/puzzles/index.json'] as unknown as { themes: string[] }).themes;
const FULL = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.PUZZLES_PER_BAND;
const PER_BAND = Number(FULL ?? 20);

const sample = () => Array.from({ length: 13 }, (_, i) => 600 + i * 100).flatMap((band) => {
  const rows = bands[`../public/data/puzzles/${band}.json`]!;
  const gap = Math.max(1, Math.floor(rows.length / PER_BAND));
  return rows.filter((_, i) => i % gap === 0).slice(0, PER_BAND);
});

/** A puzzle as the solver sees it: their move played, you to move. */
export function start([id, fen, moves, rating, t]: Raw) {
  const all = moves.split(' ');
  const c = new Chess(fen);
  tryMove(c, all[0]!);
  return { id, rating, fen: c.fen(), solution: all.slice(1), previous: { fen, move: all[0]! }, themes: t.map((i) => themes[i]!), all };
}

const flip = (c: Chess) => {
  const f = c.fen().split(' ');
  f[1] = f[1] === 'w' ? 'b' : 'w';
  f[3] = '-';
  return new Chess(f.join(' '), { skipValidation: true });
};
const pieces = (c: Chess, color: string) => c.board().flat().filter((p) => p && p.color === color).map((p) => p!);
/** The position after your move number `ply` of the solution. */
const after = (fen: string, solution: string[], ply: number) => {
  const c = new Chess(fen);
  for (const u of solution.slice(0, ply * 2 + 1)) expect(tryMove(c, u)).toBeTruthy();
  return c;
};
const clear = (c: Chess, a: Square, b: Square) => {
  const df = b.charCodeAt(0) - a.charCodeAt(0);
  const dr = Number(b[1]) - Number(a[1]);
  if (!(df === 0 || dr === 0 || Math.abs(df) === Math.abs(dr))) return false;
  const n = Math.max(Math.abs(df), Math.abs(dr));
  for (let i = 1; i < n; i++)
    if (c.get((String.fromCharCode(a.charCodeAt(0) + Math.sign(df) * i) + (Number(a[1]) + Math.sign(dr) * i)) as Square)) return false;
  return true;
};
const adjacent = (a: string, b: string) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(+a[1]! - +b[1]!)) === 1;

function holds(claim: Claim, fen: string, solution: string[], previous: { fen: string; move: string }): boolean {
  const c = new Chess(fen);
  const me = c.turn();
  const them = me === 'w' ? 'b' : 'w';
  const king = pieces(c, them).find((p) => p.type === 'k')!;
  const end = new Chess(fen);
  const captured: Square[] = [];
  solution.forEach((u, i) => {
    const m = tryMove(end, u)!;
    if (i % 2 === 0 && m.captured) captured.push(m.to);
  });
  switch (claim.t) {
    case 'boxed': {
      const moves = flip(c).moves({ square: king.square, verbose: true }).filter((m) => !/[kq]/.test(m.flags));
      return moves.length === claim.free;
    }
    case 'backRank':
      return flip(c).moves({ square: king.square, verbose: true }).every((m) => m.to[1] === king.square[1]) && end.isCheckmate()
        && claim.pawns.every((s) => c.get(s)?.type === 'p' && c.get(s)!.color === them && adjacent(s, king.square));
    case 'exposed': return !pieces(c, them).some((p) => p.type === 'p' && adjacent(p.square, king.square));
    case 'outnumbered': return end.isCheckmate() && claim.mine.length > claim.theirs.length
      && claim.mine.every((s) => c.get(s)?.color === me) && claim.theirs.every((s) => c.get(s)?.color === them);
    case 'weakSquare': return adjacent(claim.sq, king.square) && c.attackers(claim.sq, me).length > 1 && c.attackers(claim.sq, them).join() === king.square;
    case 'loose': return c.get(claim.sq)?.color === them && !c.attackers(claim.sq, them).length;
    case 'fork': {
      const p = after(fen, solution, claim.ply);
      return claim.targets.length > 1 && claim.targets.every((t) => p.get(t)?.color === them && p.attackers(t, me).includes(claim.from));
    }
    case 'aligned': {
      const p = claim.ply === 0 && clear(c, claim.a, claim.b) ? c : after(fen, solution, claim.ply);
      return p.get(claim.a)?.color === them && p.get(claim.b)?.color === them && clear(p, claim.a, claim.b);
    }
    case 'pinned': {
      const without = new Chess(fen, { skipValidation: true });
      without.remove(claim.front);
      return c.get(claim.front)?.color === them && !c.attackers(claim.back, me).includes(claim.by)
        && without.attackers(claim.back, me).includes(claim.by);
    }
    case 'overloaded': return claim.targets.every((t) => c.attackers(t, them).join() === claim.d);
    case 'defender': return c.attackers(claim.target, them).join() === claim.d;
    case 'blocks': {
      const without = new Chess(fen, { skipValidation: true });
      without.remove(claim.blocker);
      return c.get(claim.blocker)?.color === me && c.get(claim.slider)?.color === me && c.get(claim.target)?.color === them
        && !c.attackers(claim.target, me).includes(claim.slider) && without.attackers(claim.target, me).includes(claim.slider);
    }
    case 'trapped': {
      const p = after(fen, solution, claim.ply);
      return flip(p.turn() === them ? flip(p) : p).moves({ square: claim.sq, verbose: true }).every((m) => {
        const next = new Chess(m.after);
        const best = Math.max(0, ...next.moves({ verbose: true }).filter((x) => x.to === m.to).map((x) => captureGain(next, x)));
        return best > (m.captured ? { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }[m.captured] : 0);
      });
    }
    case 'promotes': return c.get(claim.pawn)?.type === 'p' && c.get(claim.pawn)!.color === me && solution.some((u, i) => i % 2 === 0 && u.length === 5);
    case 'dropped': {
      const old = new Chess(previous.fen);
      const was = claim.sq === previous.move.slice(2, 4) ? previous.move.slice(0, 2) as Square : claim.sq;
      return !c.attackers(claim.sq, them).length && old.attackers(was, them).length > 0;
    }
    case 'wins': return captured[0] === claim.sq || solution[0]!.slice(2, 4) === claim.sq;
    case 'mateThreat': {
      const p = flip(c);
      tryMove(p, claim.from + claim.to) ?? tryMove(p, `${claim.from}${claim.to}q`);
      return p.isCheckmate();
    }
    case 'attacked': return c.attackers(claim.sq, them).length > 0 && solution[0]!.startsWith(claim.sq);
    case 'inCheck': return c.inCheck();
    case 'threatens': {
      const p = after(fen, solution, claim.ply);
      return flip(p).moves().some((s) => s.endsWith('#'));
    }
    case 'oneReply': { const p = after(fen, solution, 0); return p.inCheck() && p.moves().length === 1; }
  }
}

/** Claims made inside the move sentences. */
function sentenceHolds(text: string, p: Chess, me: 'w' | 'b', to: Square): string | null {
  const them = me === 'w' ? 'b' : 'w';
  for (const [, sq] of text.matchAll(/undefended \w+ on (\w\d)/g))
    if (p.attackers(sq as Square, them).length || !p.attackers(sq as Square, me).includes(to)) return `undefended ${sq}`;
  const forks = /forks (.*?)(?=, (?:takes|pins|removes|threatens|opens|skewers|checks|gives)|\.| and (?:pins|removes|threatens|opens|skewers|checks|gives))/.exec(text)?.[1];
  for (const [, sq] of forks?.matchAll(/on (\w\d)/g) ?? [])
    if (!p.attackers(sq as Square, me).includes(to)) return `fork ${sq}`;
  const pin = /pins the \w+ on (\w\d) to the \w+ on (\w\d)/.exec(text);
  if (pin && !(clear(p, to, pin[1] as Square) && clear(p, pin[1] as Square, pin[2] as Square))) return 'pin';
  return null;
}

describe('clues over real puzzles', () => {
  const rows = sample().map(start);

  it('every clue holds on the board and hints give nothing away', () => {
    const kinds: Record<string, number> = {};
    const bad: string[] = [];
    for (const p of rows) {
      const found = findClue(p.fen, p.solution, p.previous, p.themes);
      kinds[found?.kind ?? 'none'] = (kinds[found?.kind ?? 'none'] ?? 0) + 1;
      if (found && !holds(found.claim, p.fen, p.solution, p.previous)) bad.push(`${p.id} ${p.rating} ${found.kind}: ${found.text}`);
      const hint = lookFor(p.fen, p.solution, p.previous, p.themes);
      if (/\b[a-h][1-8]\b|knight|bishop|\brooks?\b|your (king|queen|pawn)\b/i.test(hint)) bad.push(`${p.id} hint names too much: ${hint}`);
      if (/check/i.test(hint) && /^(Their king|Something)/.test(hint) && /Look for a check/.test(hint)) {
        const c = after(p.fen, p.solution, 0);
        if (!c.inCheck()) bad.push(`${p.id} hint says check: ${hint}`);
      }
    }
    if (FULL) console.log(rows.length, Object.fromEntries(Object.entries(kinds).sort((a, b) => b[1] - a[1])));
    expect(bad).toEqual([]);
    expect(1 - (kinds.none ?? 0) / rows.length).toBeGreaterThan(0.85);
  }, 60_000);

  it('never says only that there is a mate', () => {
    for (const p of rows) {
      const text = findClue(p.fen, p.solution, p.previous, p.themes)?.text ?? '';
      expect(text).not.toMatch(/can be mated|by checks alone/);
    }
  }, 60_000);

  it('move sentences hold on the board', () => {
    const bad: string[] = [];
    for (const p of rows) {
      const why = whyLine(p.previous.fen, p.all);
      why.moves.forEach((text, i) => {
        const c = after(p.fen, p.solution, i);
        const to = p.solution[i * 2]!.slice(2, 4) as Square;
        const wrong = sentenceHolds(text, c, c.turn() === 'w' ? 'b' : 'w', to);
        if (wrong) bad.push(`${p.id}: ${wrong} (${text})`);
      });
    }
    expect(bad).toEqual([]);
  }, 60_000);
});
