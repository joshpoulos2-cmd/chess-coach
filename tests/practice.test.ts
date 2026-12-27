import { describe, expect, it } from 'vitest';
import openings from '#openings';
import { chooseWeak, weakParams } from '../src/core/bot';
import { BOTS, bookMove, eloText, groupAt, grouped, recommended, restyle, restyleStrong, STYLE_MARGIN, STYLES } from '../src/core/bots';
import { filterGames, NO_FILTERS, openingStats } from '../src/core/library';
import { dayFraction, goodEnough, nextSquare, streakTarget } from '../src/core/practice';
import { makeBackup, readBackup } from '../src/core/backup';
import { emptyData, type Store } from '../src/core/store';
import { recordGame } from '../src/core/record';
import { START_FEN, tryMove } from '../src/core/chess';
import { Chess } from 'chess.js';
import type { Game } from '../src/core/types';

const line = (uci: string, cp: number) => ({ cp, mate: null, pv: [uci] });

describe('opponents', () => {
  const fen = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 0 2';

  it('only restyle between moves of about equal value', () => {
    const allowed = [{ uci: 'e4e5', loss: 0 }, { uci: 'e4d5', loss: STYLE_MARGIN }];
    expect(restyle('trader', fen, 'e4e5', allowed, () => 0)).toBe('e4d5');
    expect(restyle('trader', fen, 'e4e5', [allowed[0]!, { uci: 'e4d5', loss: STYLE_MARGIN + 1 }], () => 0)).toBe('e4e5');
  });

  it('restyle strong opponents only within a small win% of their own choice', () => {
    const lines = (cp: number) => [{ cp: 30, pv: ['e4e5'] }, { cp, pv: ['e4d5'] }];
    expect(restyleStrong('trader', fen, 'e4e5', lines(20))).toBe('e4d5');
    expect(restyleStrong('trader', fen, 'e4e5', lines(-10))).toBe('e4e5');
    expect(restyleStrong('trader', fen, 'e4e5', lines(80))).toBe('e4e5');
    expect(restyleStrong('trader', fen, 'a2a3', lines(20))).toBe('a2a3');
  });

  it('leave the plain Coach unchanged', () => {
    const lines = [line('e4e5', 30), line('c3d5', 20)];
    for (const r of [0, 0.3, 0.99]) {
      const plain = chooseWeak(fen, lines, 1000, () => r);
      expect(chooseWeak(fen, lines, 1000, () => r, undefined)).toBe(plain);
    }
  });

  it('are well formed, with a style rule, known openings and legal book moves', () => {
    expect(new Set(BOTS.map((b) => b.id)).size).toBe(BOTS.length);
    for (const bot of BOTS) {
      expect(STYLES[bot.style], bot.name).toBeTruthy();
      for (const id of [...bot.openings.white, ...bot.openings.black]) expect(openings.some((o) => o.id === id), id).toBe(true);
      const move = bookMove(bot, START_FEN, () => 0);
      if (bot.openings.white.length) expect(move && tryMove(new Chess(), move), bot.name).toBeTruthy();
      else expect(move).toBeNull();
    }
  });

  it('are offered near your rating', () => {
    const three = recommended(BOTS, 1000);
    expect(three).toHaveLength(3);
    for (const b of three) expect(Math.abs(b.elo - 1000)).toBeLessThanOrEqual(100);
    expect(grouped(BOTS).find(([g]) => g === groupAt(BOTS, 1000))![1].some((b) => b.elo === 1000)).toBe(true);
    expect(eloText(2700)).toBe('about 2700');
  });
});

describe('practice', () => {
  it('picks the same daily fraction for a date', () => {
    expect(dayFraction('2026-12-24')).toBe(dayFraction('2026-12-24'));
    expect(dayFraction('2026-12-24')).not.toBe(dayFraction('2026-12-25'));
  });

  it('makes the streak harder', () => {
    expect(streakTarget(1200, 5)).toBeGreaterThan(streakTarget(1200, 0));
  });

  it('never asks for the same square twice running', () => {
    expect(nextSquare('a1', () => 0)).not.toBe('a1');
  });

  it('accepts a move within 50 centipawns of the best', async () => {
    const engine = (after: number) => ({
      analyse: async (fen: string) => ({ cp: fen === START_FEN ? 40 : after, mate: null, best: 'e2e4', lines: [] }),
    });
    expect(await goodEnough(engine(-10), START_FEN, 'd2d4')).toBe(true);
    expect(await goodEnough(engine(-11), START_FEN, 'd2d4')).toBe(false);
  });
});

const game = (over: Partial<Game>): Game => ({
  id: 'g', t: 1, source: 'bot', white: 'You', black: 'Coach 800', result: '1-0', userColor: 'white', startFen: START_FEN, moves: [], ...over,
});

describe('library', () => {
  const list = [
    game({ id: 'a', control: '180+2', opening: 'C50 Italian Game: Two Knights' }),
    game({ id: 'b', t: 2, source: 'lichess', black: 'Rival', result: '0-1', category: 'rapid', opening: 'Italian Game' }),
    game({ id: 'c', t: 3, userColor: 'black', result: '1/2-1/2', opening: 'Sicilian Defense: Dragon Variation' }),
  ];
  const ids = (f: Partial<typeof NO_FILTERS>) => filterGames(list, { ...NO_FILTERS, ...f }).map((g) => g.id);

  it('searches and filters, newest first', () => {
    expect(ids({})).toEqual(['c', 'b', 'a']);
    expect(ids({ text: 'rival' })).toEqual(['b']);
    expect(ids({ result: 'won' })).toEqual(['a']);
    expect(ids({ colour: 'black' })).toEqual(['c']);
    expect(ids({ clock: 'blitz' })).toEqual(['a']);
    expect(ids({ clock: 'none' })).toEqual(['c']);
    expect(ids({ source: 'lichess' })).toEqual(['b']);
  });

  it('scores openings and links the matching one for your side', () => {
    const stats = openingStats(list, openings);
    expect(stats[0]).toMatchObject({ name: 'Italian Game', games: 2, score: 50, id: 'italian' });
    expect(stats[1]).toMatchObject({ name: 'Sicilian Defense', score: 50, id: 'dragon' });
  });
});

describe('records against opponents', () => {
  it('count each finished game once', async () => {
    const data = emptyData();
    const store = { data, commit: async (fn: (tx: unknown) => void) => fn({ profile: data.profile, data, log: () => {}, game: () => {}, current: () => {} }) } as unknown as Store;
    await recordGame(store, game({ bot: 'pip' }), null);
    await recordGame(store, game({ bot: 'pip', result: '1/2-1/2' }), null);
    await recordGame(store, game({ bot: 'pip', userColor: 'black' }), null);
    expect(data.profile.botRecord).toEqual({ pip: { w: 1, d: 1, l: 1 } });
  });
});

describe('new saved fields', () => {
  it('come through a backup, and bad ones are refused', () => {
    const data = emptyData();
    data.profile.best = { streak: 7 };
    data.profile.daily = { date: '2026-12-24', puzzle: { id: 'p', fen: START_FEN, moves: ['e2e4', 'e7e5'], rating: 800, themes: [] } };
    expect(readBackup(makeBackup(data)).data.profile).toMatchObject({ best: { streak: 7 }, daily: { date: '2026-12-24' } });
    (data.profile.best as unknown as Record<string, string>).streak = 'x';
    expect(() => readBackup(makeBackup(data))).toThrow(/best scores/);
  });
});

describe('the weak levels', () => {
  it('get stronger step by step in every way, with no jumps', () => {
    const rows = Array.from({ length: 37 }, (_, i) => weakParams(400 + i * 50));
    rows.slice(1).forEach((b, i) => {
      const a = rows[i]!;
      expect(b.depth - a.depth === 0 || b.depth - a.depth === 1).toBe(true);
      expect([b.maxLoss < a.maxLoss, b.temperature < a.temperature, b.missTactic < a.missTactic, b.takeMate >= a.takeMate]).toEqual([true, true, true, true]);
    });
  });
});
