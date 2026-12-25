import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { tryMove } from '../src/core/chess';
import { praise } from '../src/core/classify';
import { does, mistake, why } from '../src/core/coach';
import type { Analysis } from '../src/core/engine';
import { explain } from '../src/core/explain';
import { decided } from '../src/core/review';
import { whyLine } from '../src/core/why';

const found = (cp: number, pv: string[], mate: number | null = null): Analysis => ({ cp, mate, best: pv[0] ?? '', lines: [{ cp, mate, pv }] });
const bands = import.meta.glob<[string, string, string, number, number[]][]>('../public/data/puzzles/[0-9]*.json', { eager: true, import: 'default' });
const rows = Object.values(bands).flat();

describe('a verdict is news only when the move changed it', () => {
  // Black is a queen up before White's waiting move, and the reply only develops.
  const fen = '1nbqkbnr/pppp1ppp/8/4p3/8/8/PPPP1PPP/RNB1KBNR w KQk - 0 3';
  const slip = (before: number, after: number) => mistake({ fen, uci: 'e1e2', before: found(before, ['g1f3']), after: found(after, ['b8c6']) }).text;
  it('says nothing about who is winning when they already were', () => {
    const text = slip(-800, -950);
    expect(text).not.toMatch(/winning|clearly better|knight into the game/);
  });
  it('says it when this move did it', () => {
    expect(slip(0, -600)).toContain('they are now winning');
  });
});

describe('praise needs a reason', () => {
  it('never stands on the grade alone', () => {
    expect(praise('best', 'Kf7', '', '')).toBe('');
    expect(praise('excellent', 'Kf7', '', '')).toBe('');
  });
  it('names the only legal move', () => {
    expect(does('7k/6Q1/8/8/8/8/8/K7 b - - 0 1', 'h8g7')).toBe('Kxg7 is the only legal move.');
  });
  it('names the mate it stops', () => {
    expect(does('6k1/5ppp/8/8/8/8/r4PPP/3R2K1 b - - 0 1', 'g7g6')).toContain('stops Rd8 mate');
  });
  it('keeps the reason when a capture also gives check, and drops a bare check', () => {
    const a = found(0, ['e1e8']);
    expect(why('best', a, '4r1k1/5pp1/8/8/8/8/5PPP/4R1K1 w - - 0 1', 'e1e8')).toContain('taking their rook');
    expect(why('good', a, '6k1/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8')).toBe('');
  });
  it('says nothing when there is nothing certain', () => {
    const a = found(0, ['e8d8']);
    expect(why('best', a, '4k3/8/8/8/8/8/8/4K3 b - - 0 1', 'e8d8')).toBe('');
  });
});

describe('quiet moves in puzzles', () => {
  const run = (id: string) => {
    const row = rows.find((r) => r[0] === id)!;
    return whyLine(row[1], row[2].split(' ')).moves;
  };
  it('says what a quiet king move does, or only names it', () => {
    expect(run('dVe0t')).toEqual(['Kf4 takes the opposition, so the other king cannot come closer.', 'Kg5 attacks the undefended pawn on h5.']);
  });
  it('never fills the space with talk', () => {
    const quiet = rows.filter((r) => {
      const c = new Chess(r[1]);
      const [a, b] = r[2].split(' ');
      tryMove(c, a!);
      const m = tryMove(c, b!);
      return m && !m.captured && !m.promotion && !/[+#]/.test(m.san);
    }).filter((_, i) => i % 20 === 0).slice(0, 120);
    expect(quiet.length).toBeGreaterThanOrEqual(100);
    for (const r of quiet) expect(whyLine(r[1], r[2].split(' ')).moves.join(' ')).not.toMatch(/quiet|calm/i);
  });
});

describe('material after a solved line', () => {
  it('counts what their best capture would take back', () => {
    // Every claim of a capture still to come is one that wins it all back, over a wide spread of puzzles.
    const sample = rows.filter((_, i) => i % 41 === 0).slice(0, 700);
    expect(sample.length).toBeGreaterThanOrEqual(500);
    for (const r of sample) expect(whyLine(r[1], r[2].split(' ')).result ?? '').not.toContain('has a capture that gains material');
  });
});

describe('the warning after your move', () => {
  it('names the pawn that can be taken and never the better move', () => {
    const c = new Chess();
    for (const u of ['e2e4', 'e7e5', 'g1f3']) tryMove(c, u);
    const fen = c.fen();
    tryMove(c, 'f7f5');
    const x = explain({ fen, played: 'f7f5', before: found(30, ['b8c6']), after: found(150, ['d2d4']), bestPv: ['b8c6'], replyPv: ['d2d4'] });
    expect(x.hint).toMatch(/^Your pawn on [ef]5 can be taken with /);
    expect(x.hint).not.toContain('Nc6');
  });
});

describe('a phase played in a decided game', () => {
  const at = (...cps: number[]) => cps.map((cp) => ({ cp, mate: null }));
  it('is one where one side was all but winning throughout', () => {
    expect(decided(at(-900, -1200, -1000), [0, 1])).toBe(true);
    expect(decided(at(0, -900, -1000), [0, 1])).toBe(false);
    expect(decided(at(900, -900, 900), [0, 1])).toBe(false);
  });
});
