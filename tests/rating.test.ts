import { describe, expect, it } from 'vitest';
import { engineElo, nearestLevel } from '../src/core/bot';
import { expected } from '../src/core/elo';
import { applyResult, describeRating, gameRating, glicko, idleRd, margin, ratingOf, RD_FLOOR, RD_PLAY_NEW, RD_START, uncertainty } from '../src/core/rating';
import { abandonGame, lossOnAbandon } from '../src/core/record';
import { defaultProfile, memoryBackend, migrate, emptyData, Store } from '../src/core/store';

/** Small seeded generator so the simulation is the same every run. */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function career(truth: number, start: number, games: number, rng: () => number) {
  let rating = start, rd = RD_START;
  const history: number[] = [];
  for (let i = 0; i < games; i++) {
    const opp = nearestLevel(rating);
    ({ rating, rd } = glicko(rating, rd, opp, rng() < expected(truth, opp) ? 1 : 0));
    history.push(rating);
  }
  return { history, rd };
}
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

describe('rating', () => {
  it('finds a 1200 player starting at 800 within 20 games and then holds', () => {
    const rng = seeded(7);
    const runs = Array.from({ length: 500 }, () => career(1200, 800, 120, rng));
    expect(mean(runs.map((r) => Math.abs(r.history[19]! - 1200)))).toBeLessThan(120);
    expect(mean(runs.map((r) => r.history[19]!))).toBeGreaterThan(1100);
    // Stable afterwards: small swings and no drift.
    const late = runs.map((r) => r.history.slice(60));
    expect(mean(late.map((h) => Math.abs(mean(h) - 1200)))).toBeLessThan(60);
    expect(mean(late.map((h) => mean(h.map((x) => Math.abs(x - mean(h))))))).toBeLessThan(40);
    expect(runs[0]!.rd).toBeGreaterThanOrEqual(RD_FLOOR);
  });
  it('does not turn a new player\'s first loss into a collapse, and still finds them', () => {
    expect(800 - glicko(800, RD_PLAY_NEW, 800, 0).rating).toBeLessThan(125);
    const rng = seeded(5);
    for (const truth of [600, 1000, 1200]) {
      const after = Array.from({ length: 500 }, () => {
        let r = 800, rd = RD_PLAY_NEW;
        for (let i = 0; i < 30; i++) {
          const opp = nearestLevel(r);
          ({ rating: r, rd } = glicko(r, rd, opp, rng() < expected(truth, opp) ? 1 : 0));
        }
        return { miss: r - truth, inside: Math.abs(r - truth) <= margin(rd) };
      });
      expect(Math.abs(mean(after.map((a) => a.miss)))).toBeLessThan(50);
      expect(after.filter((a) => a.inside).length / after.length).toBeGreaterThan(0.88);
    }
  });
  it('maps bot labels to engine settings without ever changing their order', () => {
    expect([1320, 1400, 1600, 1900, 3000].map(engineElo)).toEqual([1320, 1400, 1500, 1900, 3000]);
    const all = Array.from({ length: 33 }, (_, i) => engineElo(1400 + i * 50));
    expect(all.every((x, i) => i === 0 || x > all[i - 1]!)).toBe(true);
  });
  it('is provisional until settled and widens when idle', () => {
    expect(describeRating({ elo: 1180, n: 3, rd: 92, t: 0 }, 0)).toBe('1180 ± 180');
    expect(uncertainty({ elo: 1180, n: 30, rd: 59, t: 0 }, 0)).toBeUndefined();
    expect(idleRd(45, 0, 60 * 86_400_000)).toBeCloseTo(100, 0);
    expect(idleRd(45, 0, 3650 * 86_400_000)).toBe(RD_START);
  });
  it('keeps each clock category apart and leaves play Elo exactly as it was on upgrade', () => {
    const data = emptyData();
    data.profile.onboarded = true;
    data.profile.elo.play = 1037;
    const p = migrate(data, 1).profile;
    expect(p.elo.play).toBe(1037);
    expect(p.tc).toEqual({ bullet: { elo: 1037, n: 0 }, blitz: { elo: 1037, n: 0 }, rapid: { elo: 1037, n: 0 } });
    const { delta } = applyResult(p, 'blitz', 1000, 1);
    expect(delta).toBeGreaterThan(0);
    expect(ratingOf(p, 'blitz').n).toBe(1);
    expect([p.elo.play, ratingOf(p, 'bullet').elo]).toEqual([1037, 1037]);
    applyResult(p, 'none', 1000, 0);
    expect(p.elo.play).toBeLessThan(1037);
    expect(ratingOf(defaultProfile(), 'rapid').elo).toBe(700);
  });
  it('counts an abandoned game as a loss only after your second move', async () => {
    const store = new Store(memoryBackend());
    await store.init();
    const game = (moves: string[]) => ({
      id: `g${moves.length}`, startedAt: 0, userColor: 'white' as const, botElo: 700, coach: false, rated: true,
      startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', moves,
      clock: { base: 180_000, inc: 0, white: 180_000, black: 180_000, from: 0 },
    });
    await store.commit((tx) => tx.current(game(['e2e4', 'e7e5'])));
    expect(lossOnAbandon(store.data.current!)).toBe(false);
    await abandonGame(store);
    expect([store.data.current, store.data.log.length]).toEqual([null, 0]);
    await store.commit((tx) => tx.current(game(['e2e4', 'e7e5', 'g1f3'])));
    await abandonGame(store);
    expect(store.data.log[0]).toMatchObject({ k: 'play', score: 0, tc: 'blitz' });
    expect(store.data.games.g3!.result).toBe('0-1');
    expect(store.data.profile.tc!.blitz.elo).toBeLessThan(700);
    expect(store.data.profile.elo.play).toBe(700);
  });
});

describe('the rating beside your name in a game', () => {
  it('has a question mark while unsure and is plain once settled', () => {
    expect(gameRating({ elo: 800, n: 1, rd: 350, t: 1000 }, 1000)).toBe('800?');
    expect(gameRating({ elo: 800, n: 90, rd: 45, t: 1000 }, 1000)).toBe('800');
  });
});
