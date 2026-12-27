import openings from '#openings';
import { describe, expect, it } from 'vitest';
import { exportJson, readBackup } from '../src/core/backup';
import { dropBegun, KEEP_BEGUN, openUnit, placeOf, type Lesson, type Mode } from '../src/core/begun';
import { buildUnit, type Bite } from '../src/core/bites';
import { buildCourse } from '../src/core/course';
import { KEEP_PAUSED, pause, pausedAt, unpause } from '../src/core/paused';
import { emptyData, memoryBackend, Store } from '../src/core/store';
import type { LessonPlace } from '../src/core/types';

const o = openings[0]!;
const real = (mode: Mode, rng: () => number) => buildUnit(o, 0, { mode, rng });
const ask = (n: number, why = 'w'): Bite => ({ id: `${n}`, k: 'choice', fen: `f${n}`, ask: `q${n}`, options: ['a', `b${n}`], answer: 1, why });
const fens = (l: Lesson) => l.bites.map((b) => (b as { fen: string }).fen);
const list = (...ns: number[]) => () => ns.map((n) => ask(n));

async function fresh(disk = { saved: null as never }) {
  const store = new Store(memoryBackend(disk));
  await store.init();
  return { store, disk };
}
const at = (more: Partial<LessonPlace> = {}): LessonPlace => ({
  again: [], index: 2, cleared: 2, tally: { asked: 2, right: 2, run: 2, combo: 2, ms: 900, moves: 2 }, counted: '', slips: 0, misses: 0, sub: 0, ...more,
});
const save = (l: Lesson, p: LessonPlace) => l.save(p, [...l.bites, ...p.again.map((id) => ({ ...l.bites.find((b) => `${b.id}~` === id)!, id }))]);

describe('a unit begun', () => {
  it('comes back with the same questions, place and mode, however long after and after another copy of the app', async () => {
    const { store, disk } = await fresh();
    const first = openUnit(store, 't:u', 'learn', real, 1);
    save(first, at({ again: [`${first.bites[0]!.id}~`] }));
    await store.flush();
    const later = (await fresh(disk)).store;
    const second = openUnit(later, 't:u', 'practise', real, 2);
    expect(second.bites).toEqual(first.bites);
    expect([second.mode, second.from]).toEqual(['learn', at({ again: [`${first.bites[0]!.id}~`] })]);
    expect(placeOf(later.data.profile, 't:u')).toMatchObject({ done: 2, of: first.bites.length });
  });
  it('writes nothing before a step is finished, nor twice for the same place', async () => {
    const { store } = await fresh();
    const l = openUnit(store, 't:u', 'learn', list(1, 2, 3), 1);
    save(l, at({ index: 0, cleared: 0 }));
    expect(store.data.profile.begun).toEqual({});
    save(l, at());
    const version = store.version;
    save(l, at({ tally: { ...at().tally, ms: 999 } }));
    expect(store.version).toBe(version);
  });
  it('keeps the answered ones out when the content changes, and keeps the tally', async () => {
    const { store } = await fresh();
    const l = openUnit(store, 't:u', 'learn', list(1, 2, 3, 4), 1);
    // 1 right, 2 missed and waiting, the board on 3.
    save(l, at({ again: ['2~'], cleared: 1, tally: { ...at().tally, right: 1 } }));
    const reworded = () => [ask(5), ask(4, 'new words'), ask(3), ask(2), ask(1)].map((b, i) => ({ ...b, id: `x${i}` }));
    const next = openUnit(store, 't:u', 'learn', reworded, 9);
    expect(fens(next)).toEqual(['f1', 'f2', 'f5', 'f4', 'f3']);
    expect(next.from).toMatchObject({ index: 2, cleared: 1, again: [`${next.bites[1]!.id}~`], tally: { asked: 2, right: 1 } });
    // And the same again after leaving once more.
    save(next, { ...next.from!, index: 3, cleared: 2 });
    const third = openUnit(store, 't:u', 'learn', reworded, 9);
    expect(fens(third)).toEqual(['f1', 'f5', 'f2', 'f4', 'f3']);
    expect(third.from).toMatchObject({ index: 3, cleared: 2, again: [`${third.bites[2]!.id}~`] });
  });
  it('is forgotten when it ends, and saves no more', async () => {
    const { store } = await fresh();
    const l = openUnit(store, 't:u', 'learn', list(1, 2, 3), 1);
    save(l, at());
    await l.end();
    save(l, at({ index: 3, cleared: 3 }));
    expect(store.data.profile.begun).toEqual({});
    await dropBegun(store, ['nothing']);
  });
  it('keeps the newest forty', async () => {
    const { store } = await fresh();
    for (let i = 0; i < KEEP_BEGUN + 3; i++) {
      store.data.profile.begun = Object.fromEntries(Object.entries(store.data.profile.begun!).map(([k, e]) => [k, { ...e, t: e.t - 1000 }]));
      save(openUnit(store, `t:${i}`, 'learn', list(1, 2, 3), 1), at());
    }
    const keys = Object.keys(store.data.profile.begun!);
    expect([keys.length, keys.includes('t:0'), keys.includes(`t:${KEEP_BEGUN + 2}`)]).toEqual([KEEP_BEGUN, false, true]);
  });
  it('is in a backup, is refused when damaged, and is empty in data from before', async () => {
    const { store } = await fresh();
    save(openUnit(store, 't:u', 'check', list(1, 2, 3), 1), at());
    const back = readBackup(exportJson(store.data)).data;
    expect(back.profile.begun).toEqual(store.data.profile.begun);
    const bad = structuredClone(store.data);
    (bad.profile.begun!['t:u']!.at as { index: unknown }).index = -1;
    expect(() => readBackup(exportJson(bad))).toThrow('lessons under way');
    const old = emptyData();
    delete old.profile.begun;
    expect(readBackup(exportJson(old)).data.profile.begun).toEqual({});
  });
  it('is taken up from the trail: next if it is next, offered beside it if not', async () => {
    const { store } = await fresh();
    const track = { id: 'tactics', name: 'T', blurb: '', sections: [{ id: 's', title: 'S', level: 1, units: ['a', 'b', 'c'].map((id) => ({ id, title: id, can: id, bites: [] })) }] };
    const look = () => buildCourse(store.data.profile, [track], [], [{ title: 'P', chapters: [{ title: 'C', section: 's' }] }]);
    expect([look().next!.key, look().also]).toEqual(['t:a', null]);
    save(openUnit(store, 't:c', 'learn', list(1, 2, 3), 1), at());
    const { next, also } = look();
    expect([next!.key, also!.key, also!.begun]).toEqual(['t:a', 't:c', { done: 2, of: 3 }]);
    save(openUnit(store, 't:a', 'learn', list(1, 2, 3), 1), at());
    expect([look().next!.begun, look().also!.key]).toEqual([{ done: 2, of: 3 }, 't:c']);
  });
});

describe('a game, line or lesson left part way', () => {
  it('is kept, bounded, forgotten, and travels in a backup', async () => {
    const { store } = await fresh();
    for (let i = 0; i < KEEP_PAUSED + 2; i++) void pause(store, `end:${i}`, { fen: 'f', moves: ['a1a2'] }, i);
    expect([Object.keys(store.data.profile.paused!).length, pausedAt(store.data.profile, 'end:0')]).toEqual([KEEP_PAUSED, undefined]);
    await unpause(store, 'end:41');
    store.data.profile.lessons.l = { step: 3, done: true, again: 1 };
    store.data.profile.sets = [{ id: 's', theme: '', puzzles: [], passes: [], going: { next: 2, ok: 1, ms: 5000, spent: 700, missed: [] } }];
    const back = readBackup(exportJson(store.data)).data.profile;
    expect([back.paused, back.lessons.l, back.sets![0]!.going]).toEqual([store.data.profile.paused, store.data.profile.lessons.l, store.data.profile.sets[0]!.going]);
    const bad = structuredClone(store.data);
    bad.profile.paused!['end:5']!.moves = 3 as never;
    expect(() => readBackup(exportJson(bad))).toThrow('games under way');
  });
});
