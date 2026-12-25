import { Chess } from 'chess.js';
import type { Opening } from '#openings';
import { posKey, uciOf } from './chess';
import type { Eco } from './eco';
import type { Lichess, Lookup } from './lichess';
import { buildLine, buildTree, type LineMove } from './pgn';

/** Master game statistics, what this app's own openings play, and plain words for both. */

export interface Score { white: number; draws: number; black: number }
export interface MasterMove extends Score { uci: string; san: string }
export interface MasterGame { id: string; white: string; black: string; whiteElo: number; blackElo: number; year: number; result: string }
export interface Masters extends Score { moves: MasterMove[]; games: MasterGame[] }

export const total = (s: Score) => s.white + s.draws + s.black;
/** White's score: a win counts one, a draw a half. */
export const whiteScore = (s: Score) => (total(s) ? Math.round((100 * (s.white + s.draws / 2)) / total(s)) : 0);

/** The reply's own castling notation differs from ours, so moves are read from their SAN. */
export function parseMasters(body: string, fen: string): Masters | null {
  const j = JSON.parse(body);
  if (!Array.isArray(j?.moves)) return null;
  const num = (v: unknown) => (typeof v === 'number' && v >= 0 ? v : 0);
  const score = (m: any): Score => ({ white: num(m.white), draws: num(m.draws), black: num(m.black) });
  const moves = j.moves.flatMap((m: any): MasterMove[] => {
    try {
      const made = new Chess(fen).move(String(m.san));
      return [{ uci: uciOf(made), san: made.san, ...score(m) }];
    } catch { return []; }
  });
  const games = (Array.isArray(j.topGames) ? j.topGames : []).flatMap((g: any): MasterGame[] =>
    /^[A-Za-z0-9]{8}$/.test(g?.id) ? [{
      id: g.id, white: String(g.white?.name ?? 'White'), black: String(g.black?.name ?? 'Black'),
      whiteElo: num(g.white?.rating), blackElo: num(g.black?.rating), year: num(g.year),
      result: g.winner === 'white' ? '1-0' : g.winner === 'black' ? '0-1' : 'Draw',
    }] : []);
  return { ...score(j), moves, games };
}

const BASE = 'https://explorer.lichess.ovh/masters';
const MONTH = 30 * 86_400_000;

export const fetchMasters = (client: Lichess, fen: string, signal?: AbortSignal): Promise<Lookup<Masters>> =>
  client.get(`${BASE}?fen=${encodeURIComponent(fen.split(' ').slice(0, 4).join(' ') + ' 0 1')}&moves=12&topGames=4`,
    (body) => parseMasters(body, fen), { signal, maxAge: MONTH });

export const fetchMasterGame = (client: Lichess, id: string, signal?: AbortSignal): Promise<Lookup<string[]>> =>
  client.get(`${BASE}/pgn/${id}`, (pgn) => {
    const c = new Chess();
    c.loadPgn(pgn);
    const moves = c.history({ verbose: true }).map(uciOf);
    return moves.length ? moves : null;
  }, { signal });

/** 'yours': a move you play in your repertoire. 'met': a reply your repertoire prepares you for. */
export type Mark = 'yours' | 'met';

interface Book { tree: Map<string, LineMove[]>; marks: Map<string, Mark> }
const markKey = (fen: string, uci: string) => `${posKey(fen)} ${uci}`;

export function openingBook(openings: Opening[], repertoire: string[]): Book {
  const all: LineMove[][] = [];
  const marks = new Map<string, Mark>();
  for (const o of openings) {
    for (const l of o.lines) {
      let line: LineMove[];
      try { line = buildLine(l.pgn); } catch { continue; }
      all.push(line);
      if (!repertoire.includes(o.id)) continue;
      for (const m of line) {
        const mine = (m.before.split(' ')[1] === 'w') === (o.side === 'white');
        const key = markKey(m.before, m.uci);
        if (mine) marks.set(key, 'yours');
        else if (!marks.has(key)) marks.set(key, 'met');
      }
    }
  }
  return { tree: buildTree(all), marks };
}

export interface Row {
  uci: string; san: string; mark?: Mark;
  /** Opening name of the position the move reaches. */
  name?: string;
  /** Master games, when we have them. */
  score?: Score;
  /** Played in one of this app's openings. */
  book: boolean;
}

/** Master moves first, then anything only our openings or the list of opening names know. */
export function rows(fen: string, book: Book, eco: Eco, masters: Masters | null): Row[] {
  const out = new Map<string, Row>();
  const lines = new Set((book.tree.get(posKey(fen)) ?? []).map((m) => m.uci));
  for (const m of new Chess(fen).moves({ verbose: true })) {
    const uci = uciOf(m);
    const named = eco[posKey(m.after)];
    const mark = book.marks.get(markKey(fen, uci));
    const played = masters?.moves.find((x) => x.uci === uci);
    // Once master figures are in, a name alone is not reason enough to list a move.
    if (!played && !lines.has(uci) && !mark && (masters || !named)) continue;
    out.set(uci, { uci, san: m.san, mark, name: named?.[1], score: played, book: lines.has(uci) });
  }
  const rank = (r: Row) => (r.score ? total(r.score) : 0) * 10 + (r.mark ? 3 : 0) + (r.book ? 1 : 0);
  return [...out.values()].sort((a, b) => rank(b) - rank(a) || a.san.localeCompare(b.san));
}

/** What the figures mean, for someone learning. */
export function summary(m: Masters, mover: 'white' | 'black'): string {
  const n = total(m);
  if (!n) return 'No master games reach this position.';
  if (n < 20) return `Only ${n} master ${n === 1 ? 'game reaches' : 'games reach'} this position. Too few to judge by.`;
  const top = [...m.moves].sort((a, b) => total(b) - total(a))[0];
  const score = `White scores ${whiteScore(m)}%.`;
  if (!top) return score;
  const share = Math.round((100 * total(top)) / n);
  const side = mover === 'white' ? 'White' : 'Black';
  const lead = share >= 60 ? `Masters mostly play ${top.san} here.`
    : share >= 40 ? `${top.san} is the masters' usual choice for ${side}.`
    : `Masters are split. ${top.san} comes first, at ${share}%.`;
  return `${lead} ${score}`;
}

export const shortCount = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}m` : n >= 10_000 ? `${Math.round(n / 1000)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
