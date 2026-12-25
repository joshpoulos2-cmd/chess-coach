import { Chess } from 'chess.js';
import { START_FEN, uciOf } from './chess';
import { category } from './clock';
import type { Color, Game, Result } from './types';

export function splitPgn(text: string): string[] {
  return text.replace(/\r/g, '').split(/\n(?=\[Event )/).map((s) => s.trim()).filter(Boolean);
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

export async function fetchChessCom(user: string): Promise<Game[]> {
  const base = `https://api.chess.com/pub/player/${encodeURIComponent(user.toLowerCase())}/games/archives`;
  const { archives } = (await (await get(base)).json()) as { archives: string[] };
  if (!archives.length) throw new Error('This player has no games yet.');
  // Newest month first. Early in a month it may hold only a game or two.
  const pgns: string[] = [];
  for (const month of archives.slice(-3).reverse()) {
    if (!month.startsWith('https://api.chess.com/')) continue;
    const { games } = (await (await get(month)).json()) as { games: { pgn?: string; rules: string }[] };
    pgns.push(...games.filter((g) => g.rules === 'chess' && g.pgn).map((g) => g.pgn!).reverse());
    if (pgns.length >= 20) break;
  }
  return parseMany(pgns.slice(0, 20), 'chesscom', user);
}

export async function fetchLichess(user: string): Promise<Game[]> {
  const r = await get(`https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=20`, 'application/x-chess-pgn');
  return parseMany(splitPgn(await r.text()), 'lichess', user);
}

function parseMany(pgns: string[], source: Game['source'], user: string): Game[] {
  const out = pgns.flatMap((p) => { try { return [pgnToGame(p, source, user)]; } catch { return []; } });
  if (!out.length) throw new Error('No standard games found for that player.');
  return out.sort((a, b) => b.t - a.t);
}
