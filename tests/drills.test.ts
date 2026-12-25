import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import clockFile from '../public/data/clock.json';
import safeFile from '../public/data/safe.json';
import { clockRound, clockScore, POSITIONS, timeVerdict, wellSpent, type ClockRow } from '../src/core/clockDrill';
import { guessPoints, percent, startPly } from '../src/core/guess';
import { moveTasks, sanOptions, squareOptions } from '../src/core/notation';
import { backRankMate, materialLoss, reasonFor, safeRound, staticallySafe, type SafeRow } from '../src/core/safety';
import { posKey, replay, tryMove } from '../src/core/chess';
import { TRAINERS } from '../src/core/trainers';

const lcg = (seed: number) => () => ((seed = (seed * 48271) % 2147483647) / 2147483647);

describe('is it safe: board facts', () => {
  it('says a move onto a guarded square with nothing behind it is not safe', () => {
    const fen = '4k3/8/2p5/8/8/2N5/8/4K3 w - - 0 1';
    expect(staticallySafe(fen, 'c3d5')).toBe(false);
    expect(staticallySafe(fen, 'c3e4')).toBe(true);
    expect(materialLoss(fen, 'c3d5', ['c6d5'])).toBe(true);
    expect(reasonFor(fen, 'c3d5', ['c6d5'])).toEqual({ code: 'undefended', text: 'The knight on d5 has no defender: cxd5 takes it.' });
  });

  it('says when the piece is defended and still lost', () => {
    const r = reasonFor('4k3/8/2p5/8/4P3/2R5/8/4K3 w - - 0 1', 'c3d3', ['c6c5']);
    expect(r.code).toBe('material');
    const x = reasonFor('4k3/8/2p5/8/4P3/2R5/3R4/4K3 w - - 0 1', 'd2d5', ['c6d5', 'e4d5']);
    expect(x.code).toBe('exchange');
  });

  it('names a fork only when a forked piece really falls', () => {
    const fen = 'r3k3/8/8/1n6/8/8/8/R3K2R w KQq - 0 1';
    const r = reasonFor(fen, 'h1h2', ['b5c3', 'h2b2', 'a8a1']);
    expect(r.code).not.toBe('undefended');
    const f = reasonFor('6k1/8/8/8/1n6/8/8/R3K3 w - - 0 1', 'a1a3', ['b4c2', 'e1d2', 'c2a3']);
    expect(f).toEqual({ code: 'fork', text: 'Nc2+ is a fork, and the rook on a3 falls.' });
  });

  it('knows a back rank mate from another mate', () => {
    expect(backRankMate(new Chess('6k1/5ppp/8/8/8/8/5PPP/3r2K1 w - - 0 1'))).toBe(true);
    expect(backRankMate(new Chess('6rk/6pp/8/8/8/8/6PP/5nRK w - - 0 1'))).toBe(false);
    const r = reasonFor('3r2k1/5ppp/8/8/8/8/R4PPP/6K1 w - - 0 1', 'a2a7', ['d8d1']);
    expect(r).toEqual({ code: 'backrank', text: 'Rd1# is mate on the back rank. The king is shut in.' });
  });

  it('builds rounds: one move at levels 1 and 2, half of them safe; a choice with one safe move above', () => {
    const fen = '4k3/8/2p5/8/8/2N5/8/4K3 w - - 0 1';
    const rows: SafeRow[] = Array.from({ length: 30 }, (_, i) => [fen.replace('0 1', `0 ${i + 1}`),
      [['c3e4'], ['c3d5', 'c6d5', 'c6d5'], ['c3b5', 'c6b5', 'c6b5']], 'x']);
    for (const level of [1, 2]) {
      const round = safeRound(rows, level, 10, lcg(5));
      expect(round).toHaveLength(10);
      expect(round.every((r) => r.cands.length === 1)).toBe(true);
      expect(round.filter((r) => !r.cands[0]![1])).toHaveLength(5);
    }
    for (const level of [3, 4]) {
      for (const item of safeRound(rows, level, 8, lcg(9))) {
        expect(item.cands).toHaveLength(level - 1);
        expect(item.cands.filter((c) => !c[1])).toHaveLength(1);
      }
    }
  });
});

describe('guess the move', () => {
  const g = (best: number, game: number, yours: number, same = false) => guessPoints({ best, game, yours, same });
  it('scores a different good move as fully as the game move', () => {
    expect(g(30, 30, 30, true)).toBe(3);
    expect(g(30, 0, 28)).toBe(3);
    expect(g(30, 0, -10)).toBe(2);
    expect(g(30, 30, -60)).toBe(1);
    expect(g(30, 30, -300)).toBe(0);
  });
  it('does not reward copying a bad game move', () => {
    expect(g(100, -300, -300, true)).toBe(0);
    expect(g(100, 0, 0, true)).toBe(2);
  });
  it('starts after the opening but leaves something to guess', () => {
    const moves = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7', 'f1e1', 'b7b5', 'a4b3', 'd7d6'];
    const { fens } = replay(new Chess().fen(), moves);
    expect(startPly({}, fens)).toBe(6);
    expect(startPly({ [posKey(fens[9]!)]: ['C84', 'Spanish'] }, fens)).toBe(9);
    expect(startPly({}, fens.slice(0, 7))).toBe(2);
    expect(percent(9, 4)).toBe(75);
  });
});

describe('use your clock', () => {
  it('gives the time point for the right kind of spending', () => {
    expect(wellSpent({ critical: false, right: true, seconds: 8 })).toBe(true);
    expect(wellSpent({ critical: false, right: true, seconds: 40 })).toBe(false);
    expect(wellSpent({ critical: true, right: false, seconds: 5 })).toBe(false);
    expect(wellSpent({ critical: true, right: false, seconds: 45 })).toBe(true);
    expect(wellSpent({ critical: true, right: true, seconds: 5 })).toBe(true);
    expect(timeVerdict({ critical: true, right: false, seconds: 8 })).toBe('more');
    expect(timeVerdict({ critical: false, right: true, seconds: 50 })).toBe('less');
    expect(clockScore([{ critical: true, right: true, seconds: 50 }, { critical: false, right: false, seconds: 3 }])).toBe(2);
  });
  it('mixes two to four critical positions into six', () => {
    const rows: ClockRow[] = Array.from({ length: 40 }, (_, i) => [`${i}`, (i % 2) as 0 | 1, 'e2e4', '']);
    for (let s = 1; s < 30; s++) {
      const set = clockRound(rows, lcg(s));
      expect(set).toHaveLength(POSITIONS);
      const critical = set.filter((r) => r[1]).length;
      expect(critical).toBeGreaterThanOrEqual(2);
      expect(critical).toBeLessThanOrEqual(4);
    }
  });
});

describe('notation drills', () => {
  it('offers four different squares, the answer among them', () => {
    for (const sq of ['a1', 'e4', 'h8'] as const) {
      const o = squareOptions(sq, lcg(3));
      expect(new Set(o).size).toBe(4);
      expect(o).toContain(sq);
    }
  });
  it('offers legal, distinct names for a move', () => {
    const o = sanOptions(new Chess().fen(), 'Nf3', lcg(2));
    expect(new Set(o).size).toBe(4);
    expect(o).toContain('Nf3');
    for (const san of o) expect(new Chess().moves()).toContain(san);
  });
  it('asks to play at level 1, to name at level 2, and both above', () => {
    expect(new Set(moveTasks(1, lcg(4)).map((t) => t.kind))).toEqual(new Set(['play']));
    expect(new Set(moveTasks(2, lcg(4)).map((t) => t.kind))).toEqual(new Set(['name']));
    const three = moveTasks(3, lcg(4));
    expect(three).toHaveLength(10);
    expect(new Set(three.map((t) => t.kind)).size).toBe(2);
    for (const t of three) expect(new Chess(t.fen).moves()).toContain(t.san);
  });
});

describe('the bundled positions', () => {
  const rows = safeFile as unknown as SafeRow[];

  it('has at least 590 positions, each with one safe move and one or more unsafe ones', () => {
    expect(rows.length).toBeGreaterThanOrEqual(590);
    expect(new Set(rows.map((r) => r[0])).size).toBe(rows.length);
    for (const [, cands] of rows) {
      expect(cands.filter((c) => !c[1])).toHaveLength(1);
      expect(cands.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('passes the board check: safe moves lose nothing, unsafe ones lose material to a legal reply', () => {
    const bad: string[] = [];
    for (const [fen, cands] of rows) {
      for (const [uci, replies, pv] of cands) {
        const after = new Chess(fen);
        if (!tryMove(after, uci)) { bad.push(`${fen} ${uci} illegal`); continue; }
        if (!replies) { if (!staticallySafe(fen, uci)) bad.push(`${fen} ${uci} not statically safe`); continue; }
        for (const r of replies.split(' ')) if (!tryMove(new Chess(after.fen()), r)) bad.push(`${fen} ${uci} reply ${r}`);
        const line = pv!.split(' ');
        if (!replies.split(' ').includes(line[0]!)) bad.push(`${fen} ${uci} line does not start with a listed reply`);
        if (!materialLoss(fen, uci, line)) bad.push(`${fen} ${uci} no material`);
        else if (!reasonFor(fen, uci, line).text) bad.push(`${fen} ${uci} no reason`);
      }
    }
    expect(bad).toEqual([]);
  }, 120_000);

  it('can fill a round at every level, with varied reasons', () => {
    for (const level of [1, 2, 3, 4]) expect(safeRound(rows, level, level >= 3 ? 8 : 10, lcg(level))).toHaveLength(level >= 3 ? 8 : 10);
    const codes = new Set(rows.flatMap(([fen, cands]) => cands.filter((c) => c[1]).map((c) => reasonFor(fen, c[0], c[2]!.split(' ')).code)));
    for (const code of ['undefended', 'fork', 'backrank', 'discovered'] as const) expect(codes).toContain(code);
  }, 120_000);

  it('has enough clock positions of both kinds, with legal moves', () => {
    const clock = clockFile as unknown as ClockRow[];
    expect(clock.filter((r) => r[1]).length).toBeGreaterThanOrEqual(100);
    expect(clock.filter((r) => !r[1]).length).toBeGreaterThanOrEqual(100);
    for (const [fen, critical, moves] of clock) {
      const all = moves.split(' ');
      if (critical) expect(all).toHaveLength(1);
      for (const u of all) expect(tryMove(new Chess(fen), u), `${fen} ${u}`).not.toBeNull();
    }
  });
});

it('puts Is it safe? first', () => expect(TRAINERS[0]!.id).toBe('safe'));
