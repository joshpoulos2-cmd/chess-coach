/** Two people, one phone: the game under way, its clocks, and what is kept afterwards. */
import { replay, START_FEN, tryMove } from './chess';
import { flagResult, parseControl, pause, resume, spent, type Timer } from './clock';
import { boardEnd, colorAt, NAME_LENGTH, type End } from './friend';
import { forget, keep } from './owner';
import type { Tx } from './store';
import type { Color, Game } from './types';

/** turn: the board faces whoever moves. flat: two people sit opposite. still: nothing turns. */
export type BoardMode = 'turn' | 'flat' | 'still';
export const BOARD_MODES: [BoardMode, string, string][] = [
  ['turn', 'Turn to face the player to move', 'Pass the phone across after each move.'],
  ['flat', 'Lie flat', 'Sit opposite each other. Black’s side is upside down.'],
  ['still', 'Stay still', 'White stays at the bottom.'],
];

/** What the setup screen remembers. Names and times are by colour, White first. */
export interface Together {
  names: [string, string];
  times: [string, string];
  board: BoardMode;
  /** Points for each pair of players, a draw counting a half. */
  scores?: Record<string, Record<string, number>>;
}
export const NEW_TOGETHER: Together = { names: ['', ''], times: ['none', 'none'], board: 'turn' };

/** A name as typed, without the characters that would garble the screen. May be empty. */
export const tidyName = (s: string) =>
  [...s.replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_LENGTH).join('').trim();

export interface Player { name: string; /** "180+2" or "none". */ time: string }

export interface Table {
  id: string;
  players: [Player, Player];
  /** Which player has White. */
  white: 0 | 1;
  board: BoardMode;
  moves: string[];
  /** Time left in ms; null for a side with no clock. */
  left: Record<Color, number | null>;
  /** Time used on this turn. */
  timer: Timer;
  paused: boolean;
  asking: 'undo' | 'draw' | null;
  end: End | null;
  /** The score has been counted. */
  scored: boolean;
  /** The colour the phone's owner says they played. */
  mine: Color | null;
}

export const playerIndex = (t: Table, c: Color): 0 | 1 => (c === 'white' ? t.white : t.white === 0 ? 1 : 0);
export const playerAt = (t: Table, c: Color) => t.players[playerIndex(t, c)];
/** Without a name, a player goes by their colour. */
export const nameOf = (t: Table, c: Color) => playerAt(t, c).name || (c === 'white' ? 'White' : 'Black');
export const turnOf = (t: Table): Color => colorAt(t.moves.length);
const incOf = (p: Player) => (parseControl(p.time)?.inc ?? 0) * 1000;
export const timed = (t: Table) => t.left.white !== null || t.left.black !== null;
/** Each side's first move is free, as everywhere in the app. */
export const running = (t: Table) => !t.end && !t.paused && t.asking !== 'undo' && t.moves.length >= 2 && t.left[turnOf(t)] !== null;

export function remainingMs(t: Table, c: Color, now = Date.now()): number | null {
  const left = t.left[c];
  if (left === null) return null;
  return Math.max(0, left - (!t.end && turnOf(t) === c ? spent(t.timer, now) : 0));
}

/** Every change goes through here, so the clock runs exactly when it should. */
const settle = (t: Table, now: number): Table => ({ ...t, timer: running(t) ? resume(t.timer, now) : pause(t.timer, now) });
const fresh: Timer = { used: 0, since: null };

export function newTable(players: [Player, Player], white: 0 | 1, board: BoardMode, id = `local-${Date.now()}`): Table {
  const start = (p: Player) => { const c = parseControl(p.time); return c ? c.base * 1000 : null; };
  return {
    id, players, white, board, moves: [], timer: fresh, paused: false, asking: null, end: null, scored: false, mine: null,
    left: { white: start(players[white]), black: start(players[white === 0 ? 1 : 0]) },
  };
}

/** Same pair, colours swapped, each keeping their own time. */
export const rematch = (t: Table, id?: string) => newTable(t.players, t.white === 0 ? 1 : 0, t.board, id);

const finish = (t: Table, end: End, now: number): Table => settle({ ...t, end, asking: null, paused: false }, now);

/** Ends the game if the side to move has run out. */
export function checkFlag(t: Table, now = Date.now()): Table {
  const side = turnOf(t);
  if (t.end || t.moves.length < 2 || remainingMs(t, side, now) !== 0) return t;
  const fen = replay(START_FEN, t.moves).fens.at(-1)!;
  return finish({ ...t, left: { ...t.left, [side]: 0 }, timer: fresh }, { result: flagResult(fen, side), reason: 'flag' }, now);
}

export function move(t: Table, uci: string, now = Date.now()): Table {
  const flagged = checkFlag(t, now);
  if (flagged.end || t.paused || t.asking === 'undo') return flagged;
  if (!tryMove(replay(START_FEN, t.moves).chess, uci)) return t;
  const side = turnOf(t);
  const moves = [...t.moves, uci];
  let own = t.left[side];
  if (own !== null && t.moves.length >= 2) own = own - spent(t.timer, now) + incOf(playerAt(t, side));
  const next: Table = { ...t, moves, left: { ...t.left, [side]: own }, timer: fresh, asking: null };
  const end = boardEnd(moves);
  return end ? finish(next, end, now) : settle(next, now);
}

export const ask = (t: Table, what: 'undo' | 'draw', now = Date.now()): Table =>
  (t.end || (what === 'undo' && !t.moves.length) ? t : settle({ ...t, asking: what }, now));

/** The other player's answer. Yes to an undo takes back the last move and the time it added. */
export function answer(t: Table, yes: boolean, now = Date.now()): Table {
  const what = t.asking;
  const t2: Table = { ...t, asking: null };
  if (!what || !yes) return settle(t2, now);
  if (what === 'draw') return finish(t2, { result: '1/2-1/2', reason: 'agreed' }, now);
  const side = turnOf(t), mover = colorAt(t.moves.length - 1);
  const left = { ...t.left };
  if (left[side] !== null) left[side] = Math.max(1000, left[side]! - spent(t.timer, now));
  if (left[mover] !== null && t.moves.length > 2) left[mover] = Math.max(1000, left[mover]! - incOf(playerAt(t, mover)));
  return settle({ ...t2, moves: t.moves.slice(0, -1), left, timer: fresh }, now);
}

export const resign = (t: Table, loser: Color, now = Date.now()): Table =>
  (t.end ? t : finish(t, { result: loser === 'white' ? '0-1' : '1-0', reason: 'resign' }, now));

export const setPaused = (t: Table, paused: boolean, now = Date.now()): Table => (t.end ? t : settle({ ...t, paused }, now));

/** A player's place in the score, which colour swaps do not move. */
const scoreId = (t: Table, i: 0 | 1) => t.players[i].name.toLowerCase() || `#${i + 1}`;
export const pairKey = (t: Table) => [scoreId(t, 0), scoreId(t, 1)].sort().join('\n');

export function addScore(scores: Together['scores'], t: Table): NonNullable<Together['scores']> {
  const key = pairKey(t);
  const row = { ...(scores?.[key] ?? {}) };
  const result = t.end!.result;
  for (const c of ['white', 'black'] as const) {
    const id = scoreId(t, playerIndex(t, c));
    const points = result === '1/2-1/2' ? 0.5 : (result === '1-0') === (c === 'white') ? 1 : 0;
    row[id] = (row[id] ?? 0) + points;
  }
  return { ...scores, [key]: row };
}

const points = (n: number) => (n % 1 ? `${Math.floor(n) || ''}½` : String(n));
/** "Sam 2, Alex 1", in the order they were first entered. */
export function scoreLine(scores: Together['scores'], t: Table): string {
  const row = scores?.[pairKey(t)];
  if (!row) return '';
  return ([0, 1] as const).map((i) => {
    const colour = t.white === i ? 'white' : 'black';
    return `${nameOf(t, colour)} ${points(row[scoreId(t, i)] ?? 0)}`;
  }).join(', ');
}

export function tableRecord(t: Table, at = Date.now()): Game {
  const a = playerAt(t, 'white').time, b = playerAt(t, 'black').time;
  return {
    id: t.id, t: at, source: 'local', userColor: t.mine ?? 'white', ...(t.mine ? { mine: true } : {}), startFen: START_FEN,
    moves: t.moves, white: nameOf(t, 'white'), black: nameOf(t, 'black'), result: t.end!.result, rated: false,
    // One control describes the game only when both had the same.
    ...(a === b && a !== 'none' ? { control: a } : {}),
  };
}

/** Writes a finished game to the library, keeping any review it already has. */
export function keepTable(tx: Tx, record: Game) {
  const old = tx.data.games[record.id];
  const { mine: _, ...kept } = old ?? record;
  tx.game(old ? { ...kept, userColor: record.userColor, ...(record.mine ? { mine: true } : {}) } : record);
  // No longer yours, or you played the other side: the mistakes filed before leave your reviews.
  if (record.mine && (!old || old.userColor === record.userColor)) return;
  for (const id of Object.keys(tx.data.cards)) if (id.startsWith(`m:${record.id}:`)) tx.uncard(id);
}

const KEY = 'table-game';
export const writeTable = (t: Table) => keep(KEY, JSON.stringify({ ...t, timer: pause(t.timer) }));
export const clearTable = () => forget(KEY);

/** A stored game, or null if it cannot be used. A clock under way comes back paused. */
export function loadTable(text: string | null): Table | null {
  try {
    const t = JSON.parse(text ?? 'null') as Table | null;
    if (!t || !t.id || t.players?.length !== 2 || !t.left || !t.timer || replay(START_FEN, t.moves).sans.length !== t.moves.length) return null;
    return { ...t, timer: { used: t.timer.used, since: null }, paused: !t.end && timed(t) && t.moves.length >= 2 };
  } catch { return null; }
}
export const readTable = () => loadTable(localStorage.getItem(KEY));

