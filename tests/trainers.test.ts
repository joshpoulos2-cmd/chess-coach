import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import file from '../public/data/evals.json';
import { makeBackup, readBackup } from '../src/core/backup';
import { boardFen, pieceMap, rebuildScore, trimPieces } from '../src/core/memory';
import { holdouts, type EvalRow } from '../src/core/positions';
import { emptyData, memoryBackend, Store } from '../src/core/store';
import { addRound, evalBand, holdoutVerdict, nextLevel, recordRound, RECENT } from '../src/core/trainers';
import {
  facts, fight, fights, forcingMoves, isLight, isPinned, knightPath, knightTask, notForcing, sameDiagonal,
} from '../src/core/vision';

const sorted = (a: string[]) => [...a].sort();

describe('counting attackers and defenders', () => {
  it('counts direct pieces only: not the rook behind a rook', () => {
    const f = fight('3r2k1/8/8/3p4/8/8/3R4/3R2K1 w - - 0 1', 'd5');
    expect(f.attackers).toEqual(['d2']);
    expect(f.behind).toEqual(['d1']);
    expect(f.defenders).toEqual(['d8']);
    // The exchange does play the second rook: rook takes, rook takes, rook takes.
    expect(f.gain).toBe(1);
  });

  it('sees a piece waiting behind an enemy piece', () => {
    const f = fight('6k1/8/8/3r4/8/8/3P4/3Q2K1 w - - 0 1', 'd5');
    expect(f.attackers).toEqual([]);
    const g = fight('3q2k1/3r4/8/3p4/8/8/3R4/6K1 w - - 0 1', 'd5');
    expect(g.defenders).toEqual(['d7']);
    expect(g.behind).toEqual(['d8']);
  });

  it('counts a pinned piece, and says it is pinned', () => {
    // The knight on c6 is pinned by the bishop on b5 but still defends e5.
    const fen = 'r1bqkbnr/ppp2ppp/2np4/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4';
    const f = fight(fen, 'e5');
    expect(sorted(f.defenders)).toEqual(['c6', 'd6']);
    expect(f.pinned).toEqual(['c6']);
    expect(isPinned(new Chess(fen), 'c6')).toBe(true);
    expect(isPinned(new Chess(fen), 'd6')).toBe(false);
  });

  it('counts the king even when it could not take, and pawns only forwards', () => {
    const f = fight('8/8/3k4/3p4/4P3/8/8/3RK3 w - - 0 1', 'd5');
    expect(sorted(f.attackers)).toEqual(['d1', 'e4']);
    expect(f.defenders).toEqual(['d6']);
    expect(f.gain).toBe(1);
    const g = fight('4k3/8/8/4P3/3p4/8/8/4K3 w - - 0 1', 'd4');
    expect(g.attackers).toEqual([]);
  });

  it('does not count a capture that loses', () => {
    expect(fight('6k1/8/2p5/3p4/8/8/8/3Q2K1 w - - 0 1', 'd5').gain).toBe(0);
  });

  it('asks nothing while in check, and never about a king', () => {
    expect(fights('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', 2)).toEqual([]);
    const list = fights('r1bqkbnr/ppp2ppp/2np4/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4', 3);
    expect(list.map((f) => f.square).sort()).toEqual(['c6', 'e5']);
  });
});

describe('checks, captures and threats', () => {
  const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4';
  it('lists every check and capture', () => {
    expect(sorted(forcingMoves(fen, ['check']).map((m) => m.san))).toEqual(['Bxf7+']);
    expect(sorted(forcingMoves(fen, ['check', 'capture']).map((m) => m.san))).toEqual(['Bxf7+', 'Nxe5']);
  });

  it('finds a new threat of mate and of winning material', () => {
    const threats = forcingMoves(fen, ['threat']);
    const ng5 = threats.find((m) => m.san === 'Ng5')!;
    expect(ng5.why).toContain('f7');
    expect(threats.map((m) => m.san)).not.toContain('a3');
    const scholar = forcingMoves('r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 2 3', ['threat']);
    expect(scholar.find((m) => m.san === 'Qh5')?.why).toBe('It threatens Qxf7 with mate.');
    expect(scholar.find((m) => m.san === 'Qf3')?.why).toContain('mate');
  });

  it('does not call an old threat new', () => {
    // The rook can already take the loose knight on a8, so a king move threatens nothing new.
    const moves = forcingMoves('n5k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', ['threat']);
    expect(moves.map((m) => m.san)).not.toContain('Kf1');
  });

  it('explains a move that is not one', () => {
    expect(notForcing(fen, 'a2', 'a3', ['check', 'capture'])).toBe('a3 does not give check and takes nothing.');
    expect(notForcing(fen, 'a2', 'a5', ['check'])).toBe('That is not a legal move here.');
  });
});

describe('knight routes and square colours', () => {
  it('finds the shortest route and goes round blocked squares', () => {
    expect(knightPath('a1', 'b3')).toEqual(['a1', 'b3']);
    expect(knightPath('a1', 'b2')).toHaveLength(5);
    expect(knightPath('a1', 'h8')).toHaveLength(7);
    expect(knightPath('a1', 'c2', new Set(['b3', 'c2']))).toBeNull();
    expect(knightPath('a1', 'd4', new Set(['b3']))).not.toContain('b3');
  });

  it('makes a task at every level that avoids guarded squares', () => {
    for (const level of [1, 2, 3, 4]) {
      for (let i = 0; i < 20; i++) {
        const t = knightTask(level);
        const path = knightPath(t.from, t.to, new Set(t.blocked))!;
        expect(path.length - 1).toBe(t.moves);
        expect(path.some((s) => t.blocked.includes(s))).toBe(false);
      }
    }
  });

  it('knows colours and diagonals', () => {
    expect([isLight('a1'), isLight('h1'), isLight('e4'), isLight('d4')]).toEqual([false, true, true, false]);
    expect(sameDiagonal('a1', 'h8')).toBe(true);
    expect(sameDiagonal('a1', 'a3')).toBe(false);
  });
});

describe('position facts', () => {
  it('states material and passed pawns', () => {
    const out = facts('4k3/8/8/3P4/8/8/8/1N2K3 w - - 0 1').join(' ');
    expect(out).toContain('White is 4 points ahead');
    expect(out).toContain('White has a passed pawn on d5.');
    expect(facts('4k3/8/8/8/8/8/8/4K3 w - - 0 1')).toEqual(['Material is level.']);
  });
});

describe('hidden pieces', () => {
  it('reads and writes a board and scores a rebuild', () => {
    const fen = 'r3k3/8/8/8/8/8/4P3/4K2R w - - 0 1';
    const p = pieceMap(fen);
    expect(boardFen(p).split(' ')[0]).toBe(fen.split(' ')[0]);
    expect(rebuildScore(p, { e1: 'wK', e8: 'bK', a1: 'bR' })).toEqual({ right: 2, extra: 1 });
    const cut = trimPieces(p, 3);
    expect(Object.keys(cut)).toHaveLength(3);
    expect(Object.values(cut).filter((x) => x[1] === 'K')).toHaveLength(2);
  });
});

describe('progress', () => {
  it('moves the level with results and keeps a best and recent rounds', () => {
    expect([nextLevel(1, 0.4, 5), nextLevel(2, 0.4, 5), nextLevel(2, 0.6, 5), nextLevel(5, 1, 5)]).toEqual([1, 1, 2, 5]);
    let s = addRound(undefined, 5, 3, 3, 1);
    expect(s.level).toBe(2);
    s = addRound(s, 5, 1, 3, 2);
    // A failed round higher up does not beat a passed one.
    expect(s.best).toMatchObject({ level: 1, score: 3 });
    for (let i = 0; i < 20; i++) s = addRound(s, 5, 1, 1, i + 3);
    expect(s.recent).toHaveLength(RECENT);
    expect(s.best!.level).toBe(5);
  });

  it('is saved in the profile and in backups', async () => {
    const store = new Store(memoryBackend());
    await recordRound(store, 'checks', 3, 3);
    expect(store.data.profile.trainers!.checks!.level).toBe(2);
    const back = readBackup(makeBackup(store.data)).data;
    expect(back.profile.trainers!.checks!.recent).toHaveLength(1);
    expect(readBackup(makeBackup(emptyData())).data.profile.trainers).toBeUndefined();
  });

  it('judges a play-out', () => {
    expect(holdoutVerdict('convert', 600, 550, 3)).toBe('on');
    expect(holdoutVerdict('convert', 600, 250, 3)).toBe('lost');
    expect(holdoutVerdict('convert', 600, 550, 10)).toBe('won');
    expect(holdoutVerdict('convert', 600, 350, 10)).toBe('lost');
    expect(holdoutVerdict('defend', -200, -350, 3)).toBe('on');
    expect(holdoutVerdict('defend', -200, -450, 3)).toBe('lost');
    expect(holdoutVerdict('defend', -200, -280, 10)).toBe('won');
  });
});

describe('position file', () => {
  const rows = file as unknown as EvalRow[];
  it('has about 300 legal, varied positions clear of every boundary', () => {
    expect(rows.length).toBeGreaterThanOrEqual(270);
    const bands = new Map<number, number>();
    for (const [fen, cp, best] of rows) {
      const c = new Chess(fen);
      expect(c.inCheck() || c.isGameOver()).toBe(false);
      expect(() => c.move({ from: best.slice(0, 2), to: best.slice(2, 4), promotion: best[4] })).not.toThrow();
      const a = Math.abs(cp);
      expect(a <= 45 || (a >= 90 && a <= 170) || (a >= 220 && a <= 380) || a >= 500).toBe(true);
      bands.set(evalBand(cp), (bands.get(evalBand(cp)) ?? 0) + 1);
    }
    expect(bands.size).toBe(7);
    for (const n of bands.values()) expect(n).toBeGreaterThanOrEqual(20);
  });

  it('gives a play-out start for every level', () => {
    for (const range of [[500, 2000], [350, 900], [220, 500], [220, 380], [-170, -90], [-380, -220], [-900, -350]] as [number, number][]) {
      const found = holdouts(emptyData(), rows, range)!;
      expect(found.cp).toBeGreaterThanOrEqual(range[0]);
      expect(found.cp).toBeLessThanOrEqual(range[1]);
      expect(found.fen.split(' ')[1]).toBe(found.side);
    }
  });
});
