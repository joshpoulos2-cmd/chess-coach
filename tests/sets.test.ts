import { describe, expect, it } from 'vitest';
import { addPass, clock, compare, newSet } from '../src/core/sets';

describe('custom sets', () => {
  it('times passes and compares them', () => {
    let set = newSet('a', '', []);
    set = addPass(set, { t: 1, ms: 90_000, ok: 8 });
    expect(compare(set.passes)).toContain('First timed pass');
    set = addPass(set, { t: 2, ms: 75_000, ok: 9 });
    expect(compare(set.passes)).toBe('15 seconds faster than last time, with 1 more right.');
    for (let t = 3; t < 20; t++) set = addPass(set, { t, ms: 75_000, ok: 9 });
    expect(set.passes).toHaveLength(10);
    expect(compare(set.passes)).toBe('The same time as last time, with the same number right.');
  });
  it('formats a clock', () => expect(clock(75_400)).toBe('1:15'));
});
