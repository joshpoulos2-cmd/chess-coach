import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  botFloor, botThink, category, controlLabel, flagResult, formatClock, newClock, parseControl, pause, press, remaining, resume, spent,
} from '../src/core/clock';

describe('time controls', () => {
  it('sorts them the way chess.com does, with classical as rapid', () => {
    const of = (k: string) => category(parseControl(k));
    expect(['60+0', '60+1', '120+1'].map(of)).toEqual(['bullet', 'bullet', 'bullet']);
    expect(['180+0', '180+2', '300+0', '300+3'].map(of)).toEqual(['blitz', 'blitz', 'blitz', 'blitz']);
    expect(['600+0', '900+10', '1800+0', '1800+20'].map(of)).toEqual(['rapid', 'rapid', 'rapid', 'rapid']);
    expect(of('none')).toBe('none');
    expect([controlLabel('180+2'), controlLabel('none')]).toEqual(['3+2', 'No clock']);
    expect([formatClock(600_000), formatClock(61_200), formatClock(19_950), formatClock(0), formatClock(3_600_000)])
      .toEqual(['10:00', '1:02', '0:19.9', '0:00.0', '1:00:00']);
  });
});

describe('clock', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(1_000_000); });
  afterEach(() => vi.useRealTimers());
  const blitz = () => newClock({ base: 180, inc: 2 }, 0);

  it('counts from timestamps and not while paused', () => {
    let t = resume({ used: 0, since: null });
    vi.advanceTimersByTime(5000);
    t = pause(t);
    vi.advanceTimersByTime(3_600_000);
    expect(spent(t)).toBe(5000);
    t = resume(t);
    vi.advanceTimersByTime(1000);
    expect(spent(t)).toBe(6000);
  });
  it('charges only the time saved when the app was killed', () => {
    let t = resume({ used: 0, since: null });
    vi.advanceTimersByTime(7000);
    const saved = JSON.parse(JSON.stringify({ used: spent(t) })) as { used: number };
    vi.advanceTimersByTime(86_400_000);
    t = resume({ used: saved.used, since: null });
    expect(remaining(blitz(), 'white', spent(t))).toBe(173_000);
  });
  it('gives each side a free first move, then subtracts and adds the increment', () => {
    let c = blitz();
    c = press(c, 'white', 0, 50_000)!;
    c = press(c, 'black', 1, 50_000)!;
    expect([c.white, c.black]).toEqual([180_000, 180_000]);
    c = press(c, 'white', 2, 10_000)!;
    c = press(c, 'black', 3, 1000)!;
    expect([c.white, c.black, c.ply, c.used]).toEqual([172_000, 181_000, 4, 0]);
    expect(newClock({ base: 60, inc: 0 }, 6).from).toBe(6);
  });
  it('lets the flag fall for either side', () => {
    const c = blitz();
    expect(press(c, 'white', 2, 180_000)).toBeNull();
    expect(press(c, 'black', 3, 200_000)).toBeNull();
    const rooks = 'r3k3/8/8/8/8/8/8/4K2R w - - 0 1';
    expect(flagResult(rooks, 'white')).toBe('0-1');
    expect(flagResult(rooks, 'black')).toBe('1-0');
  });
  it('draws when the other side cannot mate', () => {
    expect(flagResult('4k3/8/8/8/8/8/8/Q3K3 w - - 0 1', 'white')).toBe('1/2-1/2');
    expect(flagResult('4k3/8/8/8/8/8/8/Q3K3 w - - 0 1', 'black')).toBe('1-0');
    expect(flagResult('4kn2/8/8/8/8/8/P7/4K3 w - - 0 1', 'white')).toBe('1/2-1/2');
    expect(flagResult('4knn1/8/8/8/8/8/8/4K3 w - - 0 1', 'white')).toBe('1/2-1/2');
    expect(flagResult('4kbn1/8/8/8/8/8/8/4K3 w - - 0 1', 'white')).toBe('0-1');
  });
  it('keeps the bot quick in bullet, low but never flagged', () => {
    for (const [base, inc] of [[60, 0], [60, 1], [180, 0], [600, 0]] as const) {
      for (const rng of [() => 0, () => 0.5, () => 0.999]) {
        const c = newClock({ base, inc }, 0);
        let left = c.white;
        for (let move = 1; move < 200; move++) {
          const think = botThink(c, left, move, rng);
          expect(think).toBeGreaterThanOrEqual(0);
          expect(think).toBeLessThan(left);
          left += c.inc - think;
        }
        expect(left).toBeGreaterThan(0);
        if (inc === 0) expect(left).toBeLessThan(Math.max(botFloor(c) + 1000, c.base * 0.2));
      }
    }
    expect(botThink(newClock({ base: 60, inc: 0 }, 0), 60_000, 20, () => 0.5)).toBeLessThan(3000);
  });
  it('does not keep you waiting at long controls, and still varies', () => {
    for (const [base, inc] of [[900, 10], [1800, 0], [1800, 20]] as const) {
      const c = newClock({ base, inc }, 0);
      const at = (r: number) => botThink(c, c.white, 20, () => r);
      expect(at(0.999)).toBeLessThanOrEqual(16_000);
      expect(at(0)).toBeLessThan(at(0.999) / 2);
    }
  });
});
