import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { START_FEN, uciOf } from '../src/core/chess';
import { phaseOf } from '../src/core/classify';
import { buildPlan, stepRoute } from '../src/core/daily';
import { causeOf, factsOf } from '../src/core/facts';
import { applyFocus } from '../src/core/focus';
import { insights } from '../src/core/insights';
import { pgnToGame } from '../src/core/importGames';
import { longestStreak } from '../src/core/milestones';
import { monday, weeklyReport } from '../src/core/report';
import { compare, wilson } from '../src/core/stat';
import { emptyData } from '../src/core/store';
import { gameStory } from '../src/core/story';
import { addTime } from '../src/core/times';
import { track } from '../src/core/track';
import type { AppData, CurrentGame, Game, MoveClass, ReviewedMove } from '../src/core/types';

/** Repeatable random numbers. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Legal games that swap pieces often enough to reach endings. */
function randomGame(seed: number) {
  const rng = seeded(seed);
  const c = new Chess();
  const moves: string[] = [];
  const fens = [c.fen()];
  while (moves.length < 90 && !c.isGameOver()) {
    const all = c.moves({ verbose: true });
    const takes = all.filter((m) => m.captured);
    const from = takes.length && rng() < 0.6 ? takes : all;
    const m = from[Math.floor(rng() * from.length)]!;
    c.move(m);
    moves.push(uciOf(m));
    fens.push(c.fen());
  }
  return { moves, fens };
}
const POOL = Array.from({ length: 12 }, (_, i) => randomGame(i + 1)).filter((g) => g.moves.length >= 60);

interface Make {
  i: number;
  rng: () => number;
  color?: 'white' | 'black';
  result?: Game['result'];
  /** Accuracy of a move of yours. */
  accuracy?: (ply: number, fen: string) => number;
  /** A mistake to plant at this move of yours, or null. */
  error?: (nth: number, fen: string) => ReviewedMove['kind'] | null;
  cp?: (ply: number) => number;
  extra?: Partial<Game>;
}

function make({ i, rng, color, result, accuracy, error, cp, extra }: Make): Game {
  const line = POOL[i % POOL.length]!;
  const userColor = color ?? (rng() < 0.5 ? 'white' : 'black');
  let nth = 0;
  const moves = line.moves.map((uci, ply): ReviewedMove => {
    const mine = line.fens[ply]!.split(' ')[1] === userColor[0];
    const kind = mine ? (error?.(nth++, line.fens[ply]!) ?? null) : null;
    const acc = mine ? (accuracy?.(ply, line.fens[ply]!) ?? 55 + rng() * 45) : 70;
    const cls: MoveClass = kind ? 'blunder' : 'good';
    return { san: 'x', uci, best: uci, bestSan: 'x', cls, drop: kind ? 25 : 2, accuracy: kind ? 30 : acc, note: '', ...(kind ? { kind } : {}) };
  });
  const r = rng();
  return {
    id: `g${i}`, t: 1_700_000_000_000 + i * 3_600_000, source: 'bot', white: 'You', black: 'Coach', userColor, startFen: START_FEN,
    moves: line.moves, result: result ?? (r < 0.45 ? '1-0' : r < 0.9 ? '0-1' : '1/2-1/2'),
    review: { moves, evals: line.fens.map((_, p) => ({ cp: cp?.(p) ?? 0, mate: null })), accuracy: { white: 70, black: 70 } },
    ...extra,
  };
}

function history(n: number, build: (i: number, rng: () => number) => Partial<Make> = () => ({}), seed = 7): AppData {
  const rng = seeded(seed);
  const data = emptyData();
  for (let i = 0; i < n; i++) {
    const g = make({ i, rng, ...build(i, rng) });
    data.games[g.id] = g;
  }
  return data;
}

/** No weakness planted: noisy accuracy, and now and then a mistake of any kind. */
const KINDS = ['hanging', 'missedCapture', 'fork', 'pin', 'other'] as const;
const noise = (rng: () => number) => (): ReviewedMove['kind'] | null => (rng() < 0.015 ? KINDS[Math.floor(rng() * KINDS.length)]! : null);

describe('tracking a game without a rules engine', () => {
  it('matches chess.js position for position', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const g = randomGame(seed * 31);
      const board = track();
      g.moves.forEach((m, i) => {
        expect(board.fen()).toBe(g.fens[i]);
        expect(board.pieces() <= 16).toBe(phaseOf(g.fens[i]!) === 'endgame');
        board.move(m);
      });
    }
  }, 30_000);
  it('handles castling, en passant and promotion', () => {
    const c = new Chess('r3k2r/1P6/8/8/5p2/8/4P3/R3K2R w KQkq - 0 1');
    const board = track(c.fen());
    for (const u of ['e2e4', 'f4e3', 'e1c1', 'e8g8', 'b7b8q']) {
      c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      board.move(u);
      expect(board.fen()).toBe(c.fen());
    }
  });
});

describe('statistics', () => {
  it('does not believe a gap from three games', () => {
    expect(compare([40, 45, 50], [80, 85, 90, 75, 70, 95, 60, 80], 8).below).toBe(true);
    expect(compare([65, 70], [80, 85, 90, 75], 8).below).toBe(false);
  });
  it('widens the interval for small samples', () => {
    expect(wilson(3, 3)[0]).toBeLessThan(0.6);
    expect(wilson(300, 300)[0]).toBeGreaterThan(0.98);
  });
});

describe('causes from older reviews', () => {
  const move = (note: string, extra: Partial<ReviewedMove> = {}): ReviewedMove =>
    ({ san: 'Nc3', uci: 'b1c3', best: 'e4d5', bestSan: 'exd5', cls: 'blunder', drop: 30, accuracy: 20, note, ...extra });
  const none = { before: 0, after: 0 };
  const fen = () => 'rnb1kbnr/ppp1pppp/8/3q4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3';
  it('reads the note', () => {
    expect(causeOf(move('Nc3 loses material. Your knight on c3 can be taken.'), fen, none, 'opening')).toBe('hung');
    expect(causeOf(move('Nc3 allows mate in 2: Qh4.'), fen, none, 'opening')).toBe('allowedMate');
  });
  it('works out a missed chance from the board', () => {
    expect(causeOf(move('Nc3 lets the chance go.', { cls: 'miss' }), fen, none, 'opening')).toBe('capture');
    expect(causeOf(move('x', { cls: 'miss' }), fen, { before: 2, after: 0 }, 'opening')).toBe('missedMate');
  });
});

describe('findings', () => {
  it('claims nothing from a handful of games', () => {
    const data = history(5, () => ({ result: '0-1', error: () => 'hanging' }));
    const out = insights(data);
    expect(out.enough).toBe(false);
    expect(out.findings).toEqual([]);
    expect(insights(emptyData()).findings).toEqual([]);
  });

  it('finds nothing strong when there is no pattern', () => {
    let claims = 0;
    for (let seed = 1; seed <= 25; seed++) {
      const n = [10, 20, 40, 80][seed % 4]!;
      const data = history(n, (i, rng) => ({ error: noise(rng), extra: { opening: ['C50 Italian Game', 'B20 Sicilian Defense', 'D00 London System'][i % 3]! } }), seed);
      claims += insights(data).findings.length;
    }
    expect(claims).toBe(0);
  });

  it('finds a planted habit of leaving pieces', () => {
    const data = history(30, (i, rng) => ({ error: (nth) => (i % 4 !== 0 && nth === 8 ? 'hanging' : noise(rng)()) }));
    const [top] = insights(data).findings;
    expect(top?.id).toBe('hung');
    expect(top?.numbers).toMatch(/of your last 30 reviewed games/);
    expect(top?.button.route).toBe('/lesson/safety');
    data.profile.lessons.safety = { step: 3, done: true };
    expect(insights(data).findings[0]?.button.route).toBe('/puzzles/train/hangingPiece');
  });

  it('finds a planted weak colour and keeps the plan on the next lesson', () => {
    const data = history(30, (i) => ({ color: i % 2 ? 'black' : 'white', accuracy: () => (i % 2 ? 55 : 85) + (i % 5) }));
    const found = insights(data).findings[0];
    expect(found?.id).toBe('color-black');
    // There is one next lesson everywhere, so what the games say does not swap it out.
    const step = buildPlan(data).steps.find((s) => s.kind === 'opening')!;
    expect(step.reason).toMatch(/^You will learn to /);
  });

  it('points the puzzle step at the missed theme', () => {
    const data = history(30, (i) => ({ error: (nth) => (i % 2 === 0 && nth === 6 ? 'fork' : null) }));
    expect(insights(data).findings[0]?.id).toBe('fork');
    const step = buildPlan(data).steps.find((s) => s.kind === 'puzzles')!;
    expect(stepRoute(step)).toBe('/puzzles/train/fork');
    expect(applyFocus([], insights(data).findings[0]!)).toEqual([]);
  });

  it('finds a planted weak ending, winning positions thrown away and a weak opening', () => {
    const data = history(40, (i, rng) => ({
      color: 'white',
      accuracy: (_, fen) => (phaseOf(fen) === 'endgame' ? 45 : 85) + rng() * 5,
      cp: (p) => (p > 20 ? 600 : 0),
      result: i < 14 ? '0-1' : i % 3 === 0 ? '0-1' : '1-0',
      extra: { opening: i < 14 ? 'B20 Sicilian Defense: Alapin' : 'C50 Italian Game' },
    }));
    const found = insights(data).findings.map((f) => f.id);
    expect(found).toContain('phase-endgame');
    expect(found).toContain('convert');
    expect(found).toContain('opening-white-Sicilian Defense');
  });

  it('finds more mistakes on a low clock', () => {
    const data = history(20, () => {
      const line: number[] = [];
      for (let p = 0; p < 90; p++) line.push(p < 30 ? 120 : 10);
      return { error: (nth) => (nth > 18 && nth % 4 === 0 ? 'other' : null), extra: {} };
    });
    for (const g of Object.values(data.games)) {
      g.control = '180+0';
      g.clocks = g.moves.map((_, p) => (p < 34 ? 120 : 10));
    }
    expect(insights(data).findings.map((f) => f.id)).toContain('time');
  });

  it('leaves out pasted games, odd starts and very short games', () => {
    const rng = seeded(1);
    expect(factsOf(make({ i: 0, rng }))).not.toBeNull();
    const data = emptyData();
    data.games.a = make({ i: 1, rng, extra: { id: 'a', source: 'pgn' } });
    data.games.b = make({ i: 2, rng, extra: { id: 'b', startFen: '8/8/8/8/8/8/8/K6k w - - 0 1' } });
    expect(insights(data).facts).toEqual([]);
  });

  it('stays fast with 600 games, and faster the second time', () => {
    const data = history(600, (i, rng) => ({ error: noise(rng), extra: { opening: 'C50 Italian Game' } }));
    for (const g of Object.values(data.games)) for (const m of g.review!.moves) delete m.kind;
    let t = performance.now();
    expect(insights(data).facts.length).toBe(300);
    const first = performance.now() - t;
    t = performance.now();
    insights(data);
    const again = performance.now() - t;
    console.log(`600 games: first ${first.toFixed(0)} ms, again ${again.toFixed(1)} ms`);
    expect(first).toBeLessThan(2000);
    expect(again).toBeLessThan(100);
  });
});

describe('clock history', () => {
  it('pads opening moves and drops moves taken back', () => {
    const game = { moves: ['e2e4', 'e7e5'], clock: { base: 180_000 }, times: [170] } as unknown as CurrentGame;
    expect(addTime(game, 90_000)).toEqual([170, 180, 90]);
    expect(addTime({ ...game, moves: [] }, 90_000)).toEqual([90]);
  });
  it('is read from imported games', () => {
    const g = pgnToGame('[White "a"]\n[Black "b"]\n[WhiteElo "1200"]\n[BlackElo "1000"]\n[TimeControl "180"]\n\n1. e4 {[%clk 0:02:59.1]} e5 {[%clk 0:02:58]} *', 'chesscom', 'b');
    expect(g.clocks).toEqual([179.1, 178]);
    expect(g.oppElo).toBe(1200);
  });
});

describe('weekly report and milestones', () => {
  it('reports last week only', () => {
    const now = new Date(2026, 11, 23, 9).getTime(); // a Wednesday
    expect(new Date(monday(now)).getDate()).toBe(21);
    const data = emptyData();
    expect(weeklyReport(data, now)).toBeNull();
    const at = (day: number) => new Date(2026, 11, day, 12).getTime();
    const entry = (day: number, ok: boolean, elo: number) =>
      ({ id: `${day}${elo}`, t: at(day), k: 'puzzle' as const, pid: 'p', rating: 900, themes: ['fork'], ok, ms: 1, mode: 'train' as const, elo });
    data.log.push(entry(10, true, 900), entry(15, true, 930), entry(16, false, 910), entry(22, true, 990));
    data.profile.days['2026-12-15'] = { sec: 600, puzzles: 2, reviews: 0, lessons: 0, lines: 0, games: 0 };
    const r = weeklyReport(data, now)!;
    expect(r).toMatchObject({ week: '2026-12-21', sec: 600, solved: 1, weak: null });
    expect(r.changes).toEqual([{ label: 'Puzzle', from: 900, to: 910 }]);
  });
  it('counts the longest run of days', () => {
    const d = { sec: 0, puzzles: 1, reviews: 0, lessons: 0, lines: 0, games: 0 };
    expect(longestStreak({ '2026-10-24': d, '2026-10-25': d, '2026-10-26': d, '2026-11-01': d })).toBe(3);
  });
});

describe('game story', () => {
  it('picks a few moments, the turning point and a takeaway', () => {
    const rng = seeded(3);
    const g = make({
      i: 0, rng, color: 'white', result: '0-1',
      error: (nth) => (nth === 5 || nth === 12 ? 'hanging' : null), cp: (p) => (p > 24 ? -700 : 0),
    });
    const s = gameStory(g, g.review!, POOL[0]!.fens);
    expect(s.moments.length).toBeGreaterThanOrEqual(2);
    expect(s.moments.length).toBeLessThanOrEqual(5);
    expect(s.turning).toBe(25);
    expect(s.takeaway).toContain('take');
  });
});
