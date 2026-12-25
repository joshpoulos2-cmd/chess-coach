import { describe, expect, it } from 'vitest';
import lessons from '#lessons';
import openings from '#openings';
import { Chess } from 'chess.js';
import { expected, kFor, updateElo, applyPuzzle } from '../src/core/elo';
import { bandsFor, pickTheme, selectPuzzle, targetRating, weakThemes } from '../src/core/select';
import { defaultProfile } from '../src/core/store';
import { buildLine, buildTree, parseAnnotated } from '../src/core/pgn';
import { autoGrade, dueCards, newCard, Rating, review } from '../src/core/srs';
import type { Puzzle } from '../src/core/types';
import { availableThemes, findPuzzle } from '../src/core/puzzleData';

describe('elo', () => {
  it('uses the standard expectation', () => {
    expect(expected(1000, 1000)).toBe(0.5);
    expect(expected(1400, 1000)).toBeCloseTo(10 / 11, 5);
  });
  it('steps K down with experience', () => {
    expect([kFor(0), kFor(29), kFor(30), kFor(149), kFor(150)]).toEqual([40, 40, 24, 24, 16]);
  });
  it('updates and clamps', () => {
    expect(updateElo(1000, 1000, 1, 40)).toBe(1020);
    expect(updateElo(1000, 1000, 0, 40)).toBe(980);
    expect(updateElo(100, 100, 0, 40)).toBe(100);
    expect(updateElo(3200, 3200, 1, 40)).toBe(3200);
  });
  it('rates puzzle themes from the current puzzle Elo', () => {
    const p = defaultProfile();
    applyPuzzle(p, ['fork'], 800, 1);
    expect(p.elo.puzzle).toBe(820);
    expect(p.themes.fork).toEqual({ elo: 816, n: 1, ok: 1 });
    expect(p.count.puzzle).toBe(1);
  });
});

const puz = (id: string, rating: number, themes: string[]): Puzzle => ({ id, rating, themes, fen: '', moves: [] });

describe('selection', () => {
  it('aims below the rating and skips seen puzzles', () => {
    expect(targetRating(1200)).toBe(1125);
    const pool = [puz('a', 1100, ['fork']), puz('b', 1150, ['pin']), puz('c', 1600, ['fork'])];
    expect(selectPuzzle(pool, { target: 1125, width: 100, seen: new Set(['a']) })?.id).toBe('b');
    expect(selectPuzzle(pool, { target: 1125, width: 100, seen: new Set(), themes: ['fork'] })?.id).toBe('a');
    expect(selectPuzzle(pool, { target: 1125, width: 100, seen: new Set(['a', 'b']) })).toBeNull();
  });
  it('loads only the bands in the window', () => {
    expect(bandsFor([400, 500, 600, 700, 800], 650, 100)).toEqual([500, 600, 700]);
    expect(bandsFor([400, 500], 100, 100)).toEqual([400]);
    expect(bandsFor([400, 500], 3000, 100)).toEqual([500]);
  });
  it('favours weak themes 60% of the time', () => {
    const p = defaultProfile();
    p.themes = { pin: { elo: 600, n: 6, ok: 1 }, fork: { elo: 700, n: 9, ok: 4 }, skewer: { elo: 500, n: 2, ok: 0 } };
    expect(weakThemes(p, ['fork', 'pin', 'skewer'])).toEqual(['pin', 'fork']);
    expect(pickTheme(p, ['fork', 'pin'], () => 0.1)).toBe('pin');
    expect(pickTheme(p, ['fork', 'pin'], () => 0.9)).toBeUndefined();
    expect(weakThemes(defaultProfile(), ['fork', 'endgame'])).toEqual(['fork']);
  });
});

describe('annotated PGN', () => {
  it('attaches comments to the move before them', () => {
    expect(parseAnnotated('1. e4 {Centre.} e5 2. Nf3 {Develops, e5 is hit.} Nc6 1-0')).toEqual([
      { san: 'e4', comment: 'Centre.' }, { san: 'e5', comment: '' },
      { san: 'Nf3', comment: 'Develops, e5 is hit.' }, { san: 'Nc6', comment: '' },
    ]);
  });
  it('plays every bundled opening line', () => {
    for (const o of openings) {
      const tree = buildTree(o.lines.map((l) => buildLine(l.pgn)));
      expect(tree.size).toBeGreaterThan(5);
    }
  });
  it('has legal lesson answers', () => {
    for (const l of lessons)
      for (const s of l.steps)
        if (s.k === 'move')
          for (const u of s.best)
            expect(() => new Chess(s.fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })).not.toThrow();
  });
});

describe('FSRS', () => {
  it('grades from correctness, hints and speed', () => {
    expect(autoGrade({ wrong: true, hint: false, ms: 1000 })).toBe(Rating.Again);
    expect(autoGrade({ wrong: false, hint: true, ms: 1000 })).toBe(Rating.Hard);
    expect(autoGrade({ wrong: false, hint: false, ms: 30_000 })).toBe(Rating.Hard);
    expect(autoGrade({ wrong: false, hint: false, ms: 12_000 })).toBe(Rating.Good);
    expect(autoGrade({ wrong: false, hint: false, ms: 2000 })).toBe(Rating.Easy);
  });
  it('schedules further out after success than after failure', () => {
    const card = newCard('x', { kind: 'opening', openingId: 'i', fen: '', accept: [], comment: '', main: '' }, 0);
    const good = review(card, Rating.Good, 0);
    const again = review(card, Rating.Again, 0);
    expect(good.fsrs.due).toBeGreaterThan(again.fsrs.due);
    expect(dueCards({ x: again }, again.fsrs.due)).toHaveLength(1);
    expect(dueCards({ x: again }, 0)).toHaveLength(0);
    expect(review(good, Rating.Good, good.fsrs.due).fsrs.due - good.fsrs.due).toBeGreaterThan(86_400_000);
  });
});

describe('thin low bands', () => {
  const bands = [400, 500, 600];
  const data: Record<number, Puzzle[]> = {
    400: [puz('low1', 420, ['fork']), puz('low2', 450, ['pin'])],
    500: [puz('mid', 560, ['fork'])],
    600: [puz('high', 1000, ['fork'])],
  };
  const load = async (b: number) => data[b]!;

  it('widens upward when the low band runs out, and never dead-ends', async () => {
    const target = targetRating(400);
    const seen = new Set<string>();
    const order: string[] = [];
    for (;;) {
      const next = await findPuzzle(bands, load, { target, seen });
      if (!next) break;
      seen.add(next.id);
      order.push(next.id);
    }
    expect(order.slice(0, 2).sort()).toEqual(['low1', 'low2']);
    expect(order.slice(2)).toEqual(['mid', 'high']);
  });
  it('hides themes that have no puzzles', () => {
    expect(availableThemes(['fork', 'removeTheDefender', 'capturingDefender'])).toEqual(['fork', 'capturingDefender']);
  });
});
