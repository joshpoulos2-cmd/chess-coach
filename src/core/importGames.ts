import { Chess } from 'chess.js';
import { START_FEN, uciOf } from './chess';
import { category } from './clock';
import type { Tx } from './store';
import type { Color, Game, Result } from './types';

const HEADER = /^\s*\[[A-Za-z0-9_]+\s+"/;
const ENDS_WITH_RESULT = /(?:1-0|0-1|1\/2-1\/2|\*)\s*$/;

/**
 * One text per game. A new game starts at a tag line that follows moves, or, in a file with no tags,
 * at a "1." that follows a result. Files do not always lead with an Event tag.
 */
export function splitPgn(text: string): string[] {
  const games: string[][] = [[]];
  let moves = false;
  let ended = false;
  for (const line of text.replace(/\r/g, '').split('\n')) {
    const t = line.trim();
    if (HEADER.test(line)) {
      if (moves) games.push([]);
      moves = false;
      ended = false;
    } else if (t) {
      if (ended && /^1\s*\./.test(t)) { games.push([]); moves = false; }
      moves = true;
      ended = ENDS_WITH_RESULT.test(t);
    }
    games[games.length - 1]!.push(line);
  }
  return games.map((g) => g.join('\n').trim()).filter(Boolean);
}

export function pgnToGame(pgn: string, source: Game['source'], username?: string): Game {
  const chess = new Chess();
  try { chess.loadPgn(pgn); } catch { throw new Error('That PGN could not be read. Check that you pasted the whole game.'); }
  const h = chess.getHeaders();
  const variant = h.Variant?.toLowerCase();
  if (variant && variant !== 'standard' && variant !== 'from position')
    throw new Error(`${h.Variant} games are not supported. Only standard chess.`);
  const history = chess.history({ verbose: true });
  if (!history.length) throw new Error('No moves found in that game.');
  const white = h.White && h.White !== '?' ? h.White : 'White';
  const black = h.Black && h.Black !== '?' ? h.Black : 'Black';
  const userColor: Color = username && black.toLowerCase() === username.toLowerCase() ? 'black' : 'white';
  const day = (h.UTCDate ?? h.Date ?? '').replace(/\./g, '-');
  const t = Date.parse(`${day}T${h.UTCTime ?? '12:00:00'}Z`) || Date.now();
  const moves = history.map(uciOf);
  // Stable id so importing twice does not duplicate.
  let hash = 0;
  for (const c of `${white}|${black}|${h.UTCDate ?? h.Date}|${h.UTCTime ?? ''}|${moves.join('')}`) hash = (Math.imul(hash, 31) + c.charCodeAt(0)) | 0;
  // chess.com writes "600" or "180+2", Lichess "300+0"; daily games ("1/86400") have no category.
  const clock = /^(\d+)(?:\+(\d+))?$/.exec(h.TimeControl ?? '');
  const control = clock ? { base: Number(clock[1]), inc: Number(clock[2] ?? 0) } : null;
  const online = source === 'chesscom' || source === 'lichess';
  const elo = Number(userColor === 'white' ? h.WhiteElo : h.BlackElo);
  const cat = category(control);
  const clocks = [...pgn.matchAll(/\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/g)].map((m) => Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
  const oppElo = Number(userColor === 'white' ? h.BlackElo : h.WhiteElo);
  return {
    ...(control ? { control: `${control.base}+${control.inc}` } : {}),
    ...(online && cat !== 'none' ? { category: cat } : {}),
    ...(online && username && elo > 0 ? { userElo: elo } : {}),
    ...(online && oppElo > 0 ? { oppElo } : {}),
    ...(clocks.length === moves.length ? { clocks } : {}),
    id: `${source}-${(hash >>> 0).toString(36)}`,
    t, source, white, black, userColor, moves,
    result: (['1-0', '0-1', '1/2-1/2'].includes(h.Result ?? '') ? h.Result : '*') as Result,
    startFen: history[0]!.before ?? START_FEN,
  };
}

export async function get(url: string, accept?: string): Promise<Response> {
  if (!navigator.onLine) throw new Error('You are offline. Connect to import games.');
  let r: Response;
  // A plain GET: no cookies, no referrer, nothing that says who is asking.
  const init: RequestInit = { method: 'GET', credentials: 'omit', referrerPolicy: 'no-referrer' };
  try { r = await fetch(url, accept ? { ...init, headers: { Accept: accept } } : init); }
  catch { throw new Error('Could not reach the server. Check your connection, or paste the PGN instead.'); }
  if (r.status === 404) throw new Error('No player with that username.');
  if (r.status === 429) throw new Error('Too many requests. Wait a minute and try again.');
  if (!r.ok) throw new Error(`The server answered with error ${r.status}. Try again later.`);
  return r;
}

/** The most a search by months brings back. */
export const MAX_FETCH = 300;
/** Imported games kept on the device. Each reviewed one takes about 20 KB. */
export const MAX_IMPORTED = 1000;

export function monthsAgo(months: number, now = Date.now()): number {
  const d = new Date(now);
  const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() - months, 1);
  // 31 March less one month is the end of February, not early March.
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.getTime();
}

/** Without months, the latest twenty: what the quiet check for new games asks for. */
export async function fetchChessCom(user: string, months?: number, progress?: (found: number) => void): Promise<Game[]> {
  const base = `https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}/games/archives`;
  const { archives } = (await (await get(base)).json()) as { archives: string[] };
  if (!archives.length) throw new Error('This player has no games yet.');
  const since = months ? monthsAgo(months) : 0;
  const limit = months ? MAX_FETCH : 20;
  // Newest month first. Early in a month it may hold only a game or two.
  const pgns: string[] = [];
  const wanted = months
    ? archives.filter((url) => {
      const [, y, m] = /\/(\d{4})\/(\d\d)$/.exec(url) ?? [];
      // Kept if the month had not ended before the start of the period.
      return !y || Date.UTC(Number(y), Number(m), 1) > since;
    })
    : archives.slice(-3);
  for (const month of wanted.reverse()) {
    if (!month.startsWith('https://api.chess.com/')) continue;
    const { games } = (await (await get(month)).json()) as { games: { pgn?: string; rules: string; end_time?: number }[] };
    pgns.push(...games.filter((g) => g.rules === 'chess' && g.pgn && (!g.end_time || g.end_time * 1000 >= since)).map((g) => g.pgn!).reverse());
    progress?.(Math.min(pgns.length, limit));
    if (pgns.length >= limit) break;
  }
  return parseMany(pgns.slice(0, limit), 'chesscom', user);
}

export async function fetchLichess(user: string, months?: number): Promise<Game[]> {
  const query = months ? `max=${MAX_FETCH}&since=${monthsAgo(months)}&clocks=true` : 'max=20';
  const r = await get(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?${query}`, 'application/x-chess-pgn');
  return parseMany(splitPgn(await r.text()), 'lichess', user);
}

/** Reads many games, letting the screen breathe in between. Unreadable ones are left out. */
export async function readMany(pgns: string[], source: Game['source'], user?: string): Promise<Game[]> {
  const out: Game[] = [];
  for (const [i, p] of pgns.entries()) {
    if (i % 10 === 9) await new Promise((r) => setTimeout(r));
    try { out.push(pgnToGame(p, source, user)); } catch { /* a variant or a broken game */ }
  }
  return out.sort((a, b) => b.t - a.t);
}

async function parseMany(pgns: string[], source: Game['source'], user: string): Promise<Game[]> {
  const out = await readMany(pgns, source, user);
  if (!out.length) throw new Error('No standard games found for that player.');
  return out;
}

const named = (g: Game, name: string) => [g.white, g.black].some((n) => n.toLowerCase() === name.trim().toLowerCase());

/** A PGN file of your own games: your colour and whether each is yours come from your name. */
export async function readPgnFile(text: string, name: string, colour: Color): Promise<Game[]> {
  const games = await readMany(splitPgn(text), 'pgn', name.trim() || undefined);
  return games.map((g) => (named(g, name) ? { ...g, mine: true } : { ...g, userColor: colour }));
}

/** The name in most of the games, which in your own file is you. */
export function commonName(text: string): string {
  const count = new Map<string, number>();
  for (const m of text.matchAll(/^\[(?:White|Black) "([^"?]+)"\]/gm)) count.set(m[1]!, (count.get(m[1]!) ?? 0) + 1);
  const [name, n] = [...count].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
  return n > 1 ? name : '';
}

/** Adds what is new, newest first, up to the storage limit. */
export function addGames(tx: Tx, games: Game[]): { added: number; had: number; full: number } {
  let stored = Object.values(tx.data.games).filter((g) => g.source === 'chesscom' || g.source === 'lichess' || g.source === 'pgn').length;
  const out = { added: 0, had: 0, full: 0 };
  for (const g of [...games].sort((a, b) => b.t - a.t)) {
    if (tx.data.games[g.id]) out.had++;
    else if (stored >= MAX_IMPORTED) out.full++;
    else { tx.game(g); out.added++; stored++; }
  }
  return out;
}
