import { Chess } from 'chess.js';
import type { Clock, Color } from './types';

export type Category = 'none' | 'bullet' | 'blitz' | 'rapid';
/** Seconds. null = no clock. */
export interface TimeControl { base: number; inc: number }

export const PRESETS: { name: string; group: Category; items: string[] }[] = [
  { name: 'Bullet', group: 'bullet', items: ['60+0', '60+1', '120+1'] },
  { name: 'Blitz', group: 'blitz', items: ['180+0', '180+2', '300+0', '300+3'] },
  { name: 'Rapid', group: 'rapid', items: ['600+0', '900+10', '1800+0'] },
];
export const CLASSICAL = '1800+20';

export const parseControl = (key: string): TimeControl | null => {
  const m = /^(\d+)\+(\d+)$/.exec(key);
  return m ? { base: Number(m[1]), inc: Number(m[2]) } : null;
};
export const controlKey = (c: TimeControl | null) => (c ? `${c.base}+${c.inc}` : 'none');
export const controlLabel = (key: string) => {
  const c = parseControl(key);
  return c ? `${c.base / 60}+${c.inc}` : 'No clock';
};

/** As chess.com does it: the time for a 40 move game. Classical counts as rapid. */
export function category(c: TimeControl | null): Category {
  if (!c) return 'none';
  const total = c.base + 40 * c.inc;
  return total < 180 ? 'bullet' : total < 600 ? 'blitz' : 'rapid';
}

export const newClock = (c: TimeControl, from: number): Clock =>
  ({ base: c.base * 1000, inc: c.inc * 1000, white: c.base * 1000, black: c.base * 1000, from });
export const clockCategory = (c: Clock | undefined): Category =>
  category(c ? { base: c.base / 1000, inc: c.inc / 1000 } : null);

/** Time used on the current turn: what was banked before pauses plus the stretch now running. */
export interface Timer { used: number; since: number | null }
export const spent = (t: Timer, now = Date.now()) => t.used + (t.since === null ? 0 : Math.max(0, now - t.since));
export const resume = (t: Timer, now = Date.now()): Timer => (t.since === null ? { used: t.used, since: now } : t);
export const pause = (t: Timer, now = Date.now()): Timer => ({ used: spent(t, now), since: null });

/** Each side's first move of the sitting is free. */
export const isFree = (c: Clock, ply: number) => ply < c.from + 2;
export const remaining = (c: Clock, side: Color, used = 0) => Math.max(0, c[side] - used);

/** The clock after `side` completes the move at `ply`, or null if the flag fell first. */
export function press(c: Clock, side: Color, ply: number, used: number): Clock | null {
  if (isFree(c, ply)) return { ...c, used: 0, ply: ply + 1 };
  if (used >= c[side]) return null;
  return { ...c, [side]: c[side] - used + c.inc, used: 0, ply: ply + 1 };
}

/** A fallen flag loses, unless the other side could never mate. */
export function flagResult(fen: string, loser: Color): '1-0' | '0-1' | '1/2-1/2' {
  const winner = loser === 'white' ? 'b' : 'w';
  const count = (color: 'w' | 'b') => new Chess(fen, { skipValidation: true }).board().flat()
    .filter((p) => p && p.color === color && p.type !== 'k').map((p) => p!.type);
  const theirs = count(winner);
  const minorsOnly = theirs.every((t) => t === 'n' || t === 'b');
  const twoKnights = theirs.length === 2 && theirs.every((t) => t === 'n') && !count(winner === 'w' ? 'b' : 'w').length;
  if (!theirs.length || (minorsOnly && theirs.length === 1) || twoKnights) return '1/2-1/2';
  return loser === 'white' ? '0-1' : '1-0';
}

/** The bot never lets its own clock fall below this. */
export const botFloor = (c: Clock) => Math.max(1500, Math.min(8000, c.base * 0.025));

/** A long control is no reason to keep someone waiting: the usual think stops growing here. */
const LONG_THINK = 10_000;

/** How long the bot appears to think, in ms. Never changes which move it picks. */
export function botThink(c: Clock, left: number, move: number, rng: () => number = Math.random): number {
  // About a thirtieth of what is left, quicker in the opening, with some variety.
  const share = Math.min(left / 30 + c.inc * 0.7, LONG_THINK);
  const want = share * (move < 8 ? 0.5 : 1) * (0.4 + rng() * 1.2);
  const spare = left - botFloor(c);
  if (spare <= 0) return Math.min(c.inc * 0.6 + 200, Math.max(0, left - 500));
  return Math.round(Math.min(Math.max(250, want), Math.max(150, spare)));
}

export function formatClock(ms: number): string {
  if (ms < 20_000) return `0:${(Math.floor(ms / 100) / 10).toFixed(1).padStart(4, '0')}`;
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
}
