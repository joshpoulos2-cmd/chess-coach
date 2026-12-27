import openings from '#openings';
import { describe, expect, it } from 'vitest';
import { openUnit } from '../src/core/begun';
import { buildUnit } from '../src/core/bites';
import { buildCourse, prevLesson, redo, type Stop } from '../src/core/course';
import { stepBack, stepForward } from '../src/core/lookBack';
import { crownOf, unitsOf } from '../src/core/path';
import { recordUnit } from '../src/core/record';
import { emptyData, memoryBackend, Store } from '../src/core/store';
import { loadTracks } from '../src/core/tracks';

const stop = (key: string, kind: Stop['kind']) => ({ key, kind }) as Stop;
const stops = [stop('a', 'unit'), stop('b', 'opening'), stop('test', 'test'), stop('game', 'game'), stop('c', 'unit')];

describe('the lesson before', () => {
  it('is the nearest lesson back, tests and games passed over', () => {
    expect(prevLesson(stops, 'c')?.key).toBe('b');
    expect(prevLesson(stops, 'game')?.key).toBe('b');
    expect(prevLesson(stops, 'b')?.key).toBe('a');
    expect(prevLesson(stops, 'a')).toBeNull();
  });
  it('is the last one once all are passed, and none for a lesson not on the trail', () => {
    expect(prevLesson(stops, null)?.key).toBe('c');
    expect(prevLesson(stops, 'elsewhere')).toBeNull();
  });
  it('is found on the real course', async () => {
    const { stops: all } = buildCourse(emptyData().profile, await loadTracks());
    expect(prevLesson(all, all[0]!.key)).toBeNull();
    expect(prevLesson(all, all[1]!.key)).toBe(all[0]);
  });
});

describe('doing a lesson again', () => {
  it('starts a passed one over with its explanations, and carries on with any other', () => {
    expect(redo({ to: '/drill/x', crowns: 2 })).toBe('/drill/x/again');
    expect(redo({ to: '/drill/x', crowns: 0 })).toBe('/drill/x');
    expect(redo({ to: '/drill/x', crowns: 1, begun: { done: 1, of: 9 } })).toBe('/drill/x');
  });
  it('shows everything again, takes no crown away, and practice afterwards earns the next', async () => {
    const store = new Store(memoryBackend({ saved: null as never }));
    await store.init();
    const o = openings[0]!;
    const unit = unitsOf(o)[0]!;
    const build = (mode: 'learn' | 'practise' | 'check', rng: () => number) => buildUnit(o, 0, { mode, rng });
    const shown = (mode: 'learn' | 'practise') => openUnit(store, unit.key, mode, build, 1).bites.filter((b) => b.k === 'watch' || b.k === 'show').length;
    const perfect = { asked: 5, right: 5, ms: 1000 };
    await recordUnit(store, o, unit, 'learn', perfect);
    expect(crownOf(store.data.profile, unit)).toBe(1);
    expect(shown('learn')).toBeGreaterThan(shown('practise'));
    await recordUnit(store, o, unit, 'learn', perfect);
    expect(crownOf(store.data.profile, unit)).toBe(1);
    await recordUnit(store, o, unit, 'practise', perfect);
    expect(crownOf(store.data.profile, unit)).toBe(2);
    await recordUnit(store, o, unit, 'learn', perfect);
    expect(crownOf(store.data.profile, unit)).toBe(2);
  });
});

describe('looking back', () => {
  it('steps back to the first screen and no further', () => {
    expect([stepBack(3), stepBack(1), stepBack(0)]).toEqual([2, 0, 0]);
  });
  it('steps forward until the live place', () => {
    expect(stepForward(1, 4)).toBe(2);
    expect(stepForward(3, 4)).toBeNull();
  });
});
