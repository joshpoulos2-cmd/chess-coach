import { describe, expect, it } from 'vitest';
import { render, type Sound } from '../src/core/sound';

const RATE = 48_000;
const ALL: Sound[] = ['move', 'capture', 'check', 'castle', 'promote', 'end', 'success', 'fail', 'tick', 'flourish'];
const peak = (d: Float32Array) => d.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
const energy = (d: Float32Array, a: number, b: number) => d.slice(a * RATE, b * RATE).reduce((s, v) => s + v * v, 0);
/** Zero crossings a second: a rough measure of how bright a sound is. */
const crossings = (d: Float32Array) => d.slice(0, 0.05 * RATE).reduce((n, v, i, x) => n + (i && v * x[i - 1]! < 0 ? 1 : 0), 0) / 0.05 / 2;

describe('sounds', () => {
  it('are never harsh: no clipping, no click at either end', () => {
    for (const s of ALL) for (let take = 0; take < 5; take++) {
      const d = render(s, take, RATE);
      expect(peak(d), s).toBeLessThan(0.75);
      expect(peak(d), s).toBeGreaterThan(0.05);
      expect(Math.abs(d[0]!), s).toBeLessThan(0.01);
      expect(Math.abs(d.at(-1)!), s).toBeLessThan(0.001);
      expect(d.every(Number.isFinite), s).toBe(true);
    }
  });
  it('the flourish is soft: no louder than a capture', () => {
    for (let take = 0; take < 5; take++) expect(peak(render('flourish', take, RATE))).toBeLessThanOrEqual(peak(render('capture', take, RATE)));
  });
  it('a move is short, woody and low', () => {
    const d = render('move', 0, RATE);
    expect(energy(d, 0, 0.09) / energy(d, 0, 1)).toBeGreaterThan(0.95);
    expect(crossings(d)).toBeLessThan(900);
    expect(crossings(d)).toBeGreaterThan(150);
  });
  it('a capture is fuller than a move, and takes differ', () => {
    expect(energy(render('capture', 0, RATE), 0, 1)).toBeGreaterThan(energy(render('move', 0, RATE), 0, 1));
    expect(render('move', 0, RATE).slice(0, 200)).not.toEqual(render('move', 1, RATE).slice(0, 200));
  });
});
