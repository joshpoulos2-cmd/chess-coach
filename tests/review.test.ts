import { describe, expect, it } from 'vitest';
import { explain } from '../src/core/explain';
import { parseInfo } from '../src/core/engine';
import { biggestMistakes, buildReview, moveAccuracy, overallAccuracy, terminalEval, winDrop, winPercent } from '../src/core/review';
import { START_FEN } from '../src/core/chess';
import { chooseWeak } from '../src/core/bot';

const ev = (cp: number, mate: number | null = null) => ({ cp, mate });

describe('review maths', () => {
  it('converts centipawns to win percentage', () => {
    expect(winPercent(0)).toBe(50);
    expect(winPercent(100)).toBeCloseTo(59.1, 1);
    expect(winPercent(-100)).toBeCloseTo(40.9, 1);
  });
  it('scores move accuracy within bounds', () => {
    expect(moveAccuracy(0)).toBeCloseTo(100, 0);
    expect(moveAccuracy(10)).toBeCloseTo(63.6, 1);
    expect(moveAccuracy(100)).toBe(0);
  });
  it('measures the win percentage lost by the mover', () => {
    expect(winDrop(ev(0), ev(300), 'b')).toBeGreaterThan(20);
    expect(winDrop(ev(0), ev(300), 'w')).toBe(0);
  });
  it('recognises finished positions', () => {
    expect(terminalEval('R5k1/5ppp/8/8/8/8/8/6K1 b - - 0 1')).toEqual({ cp: 9990, mate: 0 });
    expect(terminalEval('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')).toEqual({ cp: 0, mate: null });
    expect(terminalEval(START_FEN)).toBeNull();
  });
  it('reads engine lines as white relative', () => {
    const info = parseInfo('info depth 9 multipv 2 score cp 55 nodes 5 pv e7e5 g1f3', false)!;
    expect(info).toEqual({ idx: 1, line: { cp: -55, mate: null, pv: ['e7e5', 'g1f3'] } });
    expect(parseInfo('info depth 9 score mate 2 pv a1a8', true)!.line).toMatchObject({ cp: 9980, mate: 2 });
  });
});

describe('explanations', () => {
  it('spots a piece left en prise', () => {
    const e = explain({
      fen: '4k3/8/2p5/8/8/8/4N3/4K3 w - - 0 1', played: 'e2d4', before: ev(200), after: ev(-200),
      bestPv: ['e2g3'], replyPv: ['c6c5', 'e1d2', 'c5d4'],
    });
    const hung = explain({
      fen: '4k3/8/2p5/8/8/8/4N3/4K3 w - - 0 1', played: 'e2d4', before: ev(200), after: ev(-200),
      bestPv: ['e2g3'], replyPv: ['e8d7'],
    });
    expect(e.kind).toBe('other');
    expect(hung.kind).toBe('other');
    const real = explain({
      fen: '4k3/8/8/2p5/8/8/4N3/4K3 w - - 0 1', played: 'e2d4', before: ev(200), after: ev(-200),
      bestPv: ['e2g3'], replyPv: ['c5d4', 'e1d2'],
    });
    expect(real.kind).toBe('hanging');
    expect(real.text).toContain('knight on d4');
    expect(real.hint).not.toContain('g3');
  });
  it('names allowed and missed mates', () => {
    const allowed = explain({
      fen: 'r5k1/5ppp/8/8/8/8/5PPP/1R4K1 w - - 0 1', played: 'b1b2', before: ev(0), after: ev(-9990, -1),
      bestPv: ['h2h3'], replyPv: ['a8a1', 'b2b1', 'a1b1'],
    });
    expect(allowed.kind).toBe('allowedMate');
    const missed = explain({
      fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', played: 'g1f2', before: ev(9990, 1), after: ev(400),
      bestPv: ['a1a8'], replyPv: ['g8f8'],
    });
    expect(missed.text).toContain('mate in 1');
  });
  it('finds a missed capture and a missed fork', () => {
    expect(explain({
      fen: '4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', played: 'e1f2', before: ev(500), after: ev(0),
      bestPv: ['d1d5'], replyPv: ['d5f4'],
    }).kind).toBe('missedCapture');
    expect(explain({
      fen: 'r3k3/8/8/3N4/8/8/PP6/4K3 w q - 0 1', played: 'a2a3', before: ev(600), after: ev(0),
      bestPv: ['d5c7', 'e8d7', 'c7a8'], replyPv: ['e8d7'],
    }).kind).toBe('fork');
  });
});

describe('game review', () => {
  it('does not let easy moves hide blunders', () => {
    expect(overallAccuracy([100, 100, 100, 100])).toBe(100);
    const blunders = [...Array(16).fill(100), ...Array(4).fill(10)];
    expect(overallAccuracy(blunders)).toBeLessThan(70);
    expect(overallAccuracy([])).toBe(100);
  });
  it('builds classes, accuracy and the worst mistakes', () => {
    const pos = (best: string, cp: number) => ({ best, cp, mate: null, lines: [{ cp, mate: null, pv: [best] }] });
    const r = buildReview(START_FEN, ['e2e4', 'f7f6', 'd2d4'],
      [pos('e2e4', 30), pos('e7e5', 30), pos('d2d4', 300), pos('e7e6', 300)], () => false);
    expect(r.moves.map((m) => m.cls)).toEqual(['best', 'blunder', 'best']);
    expect(r.accuracy.white).toBe(100);
    expect(r.accuracy.black).toBeLessThan(50);
    expect(biggestMistakes(r, START_FEN, 'black')).toEqual([1]);
    expect(biggestMistakes(r, START_FEN, 'white')).toEqual([]);
  });
});

describe('weak bot', () => {
  const fen = '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1';
  const lines = [{ cp: 9990, mate: 1, pv: ['a1a8'] }, { cp: 500, mate: null, pv: ['g1f2'] }, { cp: -900, mate: null, pv: ['a1a7'] }];
  it('takes or misses mate by strength, never a huge blunder', () => {
    expect(chooseWeak(fen, lines, 1300, () => 0.5)).toBe('a1a8');
    expect(chooseWeak(fen, lines, 400, () => 0.99)).toBe('g1f2');
  });
});
