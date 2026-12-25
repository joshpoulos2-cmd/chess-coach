import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { tryMove } from '../src/core/chess';
import { EXAMPLE_IDS, EXAMPLES } from '../src/core/examples';
import { bestRun, history, themeProgress } from '../src/core/puzzleStats';
import { seenPuzzles } from '../src/core/record';
import { defaultProfile } from '../src/core/store';
import { THEMES } from '../src/core/themes';
import type { LogEntry } from '../src/core/types';

const bands = import.meta.glob<unknown>('../public/data/puzzles/*.json', { eager: true, import: 'default' });
const index = bands['../public/data/puzzles/index.json'] as { themes: string[] };

const entry = (pid: string, ok: boolean, t: number, mode: 'train' | 'review' = 'train'): LogEntry =>
  ({ id: `${t}`, t, k: 'puzzle', pid, rating: 900, themes: ['fork'], ok, ms: 1, mode, elo: 900 });

describe('theme lessons', () => {
  it('has a lesson and a real, legal example for every theme', () => {
    const rows = new Map(Object.entries(bands).flatMap(([path, v]) =>
      /(index|outcomes)\.json$/.test(path) ? [] : (v as [string, string, string][]).map((r) => [r[0], r] as const)));
    for (const theme of index.themes) {
      expect(THEMES[theme], theme).toBeTruthy();
      const e = EXAMPLES[theme]!;
      expect(rows.get(e.id)!.slice(1, 3), theme).toEqual([e.fen, e.moves.join(' ')]);
      const c = new Chess(e.fen);
      for (const u of e.moves) expect(tryMove(c, u), theme).toBeTruthy();
    }
  });
  it('never tests you on an example', () => {
    expect([...EXAMPLE_IDS].every((id) => seenPuzzles([]).has(id))).toBe(true);
  });
  it('grades progress from recent tries', () => {
    const p = defaultProfile();
    expect(themeProgress(p, [], 'fork')).toBe('New');
    const five = [1, 2, 3, 4, 5].map((t) => entry(`${t}`, true, t));
    expect(themeProgress(p, five.slice(0, 2), 'fork')).toBe('Learning');
    expect(themeProgress(p, five, 'fork')).toBe('Solid');
    p.themes.fork = { elo: p.elo.puzzle + 10, n: 5, ok: 5 };
    expect(themeProgress(p, five, 'fork')).toBe('Strong');
  });
  it('keeps the latest go at each puzzle', () => {
    const log = [entry('a', false, 1), entry('b', true, 2), entry('a', true, 3, 'review')];
    expect(history(log).map((e) => [e.pid, e.ok])).toEqual([['a', true], ['b', true]]);
    expect(bestRun(log)).toBe(1);
  });
});

describe('finding an old puzzle again', () => {
  it('keeps every puzzle in the file for its rating', () => {
    const floors = (bands['../public/data/puzzles/index.json'] as unknown as { bands: [number, number][] }).bands.map((b) => b[0]);
    const wrong = floors.flatMap((band) => (bands[`../public/data/puzzles/${band}.json`] as [string, string, string, number][])
      .filter((r) => ([...floors].reverse().find((b) => r[3] >= b) ?? floors[0]) !== band).map((r) => r[0]));
    expect(wrong).toEqual([]);
  });
});
