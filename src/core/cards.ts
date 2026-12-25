import openings from '#openings';
import endgames from '#endgames';
import games from '#games';
import { findPattern } from './patterns';
import { replay } from './chess';
import { dayKey, themeLabel } from './stats';
import { mainTheme } from './themes';
import { trackName } from './tracks';
import type { Card, CardData, Color } from './types';

export const CARD_KINDS = ['Puzzles', 'Game mistakes', 'Openings', 'Lessons and studies', 'Endgames', 'Mate patterns'] as const;
export type CardKind = (typeof CARD_KINDS)[number];

export function cardKind(d: CardData): CardKind {
  switch (d.kind) {
    case 'puzzle': return 'Puzzles';
    case 'mistake': return 'Game mistakes';
    case 'endgame': return 'Endgames';
    case 'pattern': return 'Mate patterns';
    case 'opening': return /^(track|study):/.test(d.openingId) ? 'Lessons and studies' : 'Openings';
  }
}

export interface CardView { title: string; sub: string; fen: string | null; side: Color }

const sideOf = (fen: string): Color => (fen.split(' ')[1] === 'b' ? 'black' : 'white');
const view = (title: string, sub: string, fen: string | null): CardView =>
  ({ title, sub, fen, side: fen ? sideOf(fen) : 'white' });
const moveNo = (fen: string) => `Move ${fen.split(' ')[5] ?? '1'}`;

/** How a card is named in lists, and the position it asks about. */
export function cardView(d: CardData): CardView {
  switch (d.kind) {
    case 'puzzle': {
      const theme = mainTheme(d.puzzle.themes) ?? d.puzzle.themes[0];
      return view(theme ? `Puzzle: ${themeLabel(theme)}` : 'Puzzle', `Rated ${d.puzzle.rating}`,
        replay(d.puzzle.fen, d.puzzle.moves.slice(0, 1)).fens.at(-1)!);
    }
    case 'mistake': {
      const model = d.source === 'model' ? games.find((g) => g.id === d.gameId) : null;
      return view(d.source === 'model' ? model?.title ?? 'Model game' : 'From your game', moveNo(d.fen), d.fen);
    }
    case 'opening': {
      const name = d.openingId.startsWith('track:') ? trackName(d.openingId.slice(6))
        : d.openingId.startsWith('study:') ? 'Your study' : openings.find((o) => o.id === d.openingId)?.name;
      return view(name ?? 'Opening', moveNo(d.fen), d.fen);
    }
    case 'endgame': {
      const e = endgames.find((x) => x.id === d.endgameId);
      return view(e?.title ?? 'Endgame', 'Play it out', e?.fen ?? null);
    }
    case 'pattern': {
      const p = findPattern(d.patternId);
      return view(p?.name ?? 'Mate pattern', 'Find the mate', p?.fen ?? null);
    }
  }
}

export const dueNow = (cards: Card[], now: number) => cards.filter((c) => c.fsrs.due <= now).sort((a, b) => a.fsrs.due - b.fsrs.due);

/** Cards not yet due, grouped by the local day they fall due, soonest first. */
export function upcoming(cards: Card[], now: number): [string, Card[]][] {
  const out = new Map<string, Card[]>();
  for (const c of cards.filter((c) => c.fsrs.due > now).sort((a, b) => a.fsrs.due - b.fsrs.due)) {
    const key = dayKey(c.fsrs.due);
    out.set(key, [...(out.get(key) ?? []), c]);
  }
  return [...out];
}

export function dayName(key: string, now: number): string {
  const d = new Date(now);
  d.setHours(12, 0, 0, 0);
  if (key === dayKey(d.getTime())) return 'Later today';
  d.setDate(d.getDate() + 1);
  if (key === dayKey(d.getTime())) return 'Tomorrow';
  const at = new Date(`${key}T12:00:00`);
  return at.toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', ...(at.getFullYear() !== d.getFullYear() ? { year: 'numeric' } : {}),
  });
}

/** Forgotten most often first, then the ones the scheduler rates hardest. */
export const hardest = (cards: Card[], n = 30) =>
  [...cards].sort((a, b) => b.fsrs.lapses - a.fsrs.lapses || b.fsrs.difficulty - a.fsrs.difficulty || a.created - b.created).slice(0, n);
