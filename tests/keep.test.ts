import { describe, expect, it } from 'vitest';
import { exportJson, readBackup } from '../src/core/backup';
import { START_FEN } from '../src/core/chess';
import { lessonPlace, lessonStep, listPlace, modelPlace, pause, pausedAt, stepsDone } from '../src/core/paused';
import { buildLine } from '../src/core/pgn';
import { emptyData, memoryBackend, Store } from '../src/core/store';
import type { Paused } from '../src/core/types';

const line = buildLine('e4 e5 {? Develop} Nf3 Nc6');
const moves = line.map((m) => m.uci);
const model = (more: Partial<Paused> = {}): Paused => ({ t: 1, fen: START_FEN, moves: moves.slice(0, 3), n: 2, found: 1, ...more });
const listed = (more: Partial<Paused> = {}): Paused => ({ t: 1, fen: '', moves: ['a', 'b'], n: 2, found: 1, ...more });

async function fresh(disk = { saved: null as never }) {
  const store = new Store(memoryBackend(disk));
  await store.init();
  return { store, disk };
}

describe('a lesson place', () => {
  it('never moves backwards on a first go', () => {
    expect(lessonPlace(undefined, 0, 5, false)).toEqual({ step: 0, done: false, sub: 0 });
    const at = { step: 3, done: false, sub: 2 };
    expect(lessonPlace(at, 2, 5, false)).toBeNull();
    // Not moved, so the practice count is left alone.
    expect(lessonPlace(at, 3, 5, false)).toBeNull();
    expect(lessonPlace(at, 4, 5, false)).toEqual({ step: 4, done: false, sub: 0 });
  });
  it('keeps a second go apart, and forwards only', () => {
    const done = { step: 4, done: true };
    expect(lessonPlace(done, 1, 5, true)).toEqual({ step: 4, done: true, sub: 0, again: 1 });
    expect(lessonPlace({ ...done, again: 3 }, 2, 5, true)).toBeNull();
    expect(lessonStep(done, 5)).toBe(0);
    expect(lessonStep({ ...done, again: 3 }, 5)).toBe(3);
    expect(lessonStep({ step: 9, done: false }, 5)).toBe(4);
  });
});

describe('a place kept', () => {
  it('counts steps only within range', async () => {
    const { store } = await fresh();
    await pause(store, 'primer', { fen: '', moves: [], n: 4 });
    expect(stepsDone(store.data.profile, 'primer', 10)).toBe(4);
    expect(stepsDone(store.data.profile, 'primer', 3)).toBe(0);
    expect(stepsDone(store.data.profile, 'placement', 10)).toBe(0);
  });
  it('fits a model game only while the game still begins that way', () => {
    expect(modelPlace(model(), line)).toEqual({ pos: 2, far: 3, found: 1 });
    expect(modelPlace(model(), buildLine('d4 d5 Nf3 Nc6'))).toBeNull();
    expect(modelPlace(model(), line.slice(0, 3))).toBeNull();
    for (const bad of [{ n: 4 }, { found: 2 }, { moves: [] }, { fen: '' }]) expect(modelPlace(model(bad), line)).toBeNull();
    expect(modelPlace(undefined, line)).toBeNull();
  });
  it('fits a list only while it still begins that way', () => {
    expect(listPlace(listed(), ['a', 'b', 'c'])).toEqual({ n: 2, found: 1, asked: 2 });
    expect(listPlace(listed({ asked: 7, found: 5 }), ['a', 'b'])).toEqual({ n: 2, found: 5, asked: 7 });
    expect(listPlace(listed(), ['a', 'x', 'c'])).toBeNull();
    expect(listPlace(listed(), ['a'])).toBeNull();
    expect(listPlace(listed({ n: 1 }), ['a', 'b'])).toBeNull();
    expect(listPlace(listed({ found: 3 }), ['a', 'b'])).toBeNull();
  });
});

describe('saved progress', () => {
  it('goes into a backup and comes out the same', async () => {
    const { store, disk } = await fresh();
    await pause(store, 'model:x', { fen: START_FEN, moves: moves.slice(0, 3), n: 2, found: 1 });
    await pause(store, 'study:s/c', { fen: START_FEN, moves: ['e2e4'], n: 1, found: 2, asked: 3 });
    await store.flush();
    const later = (await fresh(disk)).store;
    const read = readBackup(exportJson(later.data)).data;
    expect(read.profile.paused).toEqual(store.data.profile.paused);
    expect(pausedAt(read.profile, 'study:s/c')).toMatchObject({ n: 1, found: 2, asked: 3 });
  });
  it('from before these fields loads unchanged', () => {
    const data = emptyData();
    const old = { 'end:ladder': { t: 1, fen: START_FEN, moves: ['e2e4'] } };
    data.profile.paused = old;
    expect(readBackup(exportJson(data)).data.profile.paused).toEqual(old);
    delete data.profile.paused;
    expect(readBackup(exportJson(data)).data.profile.paused).toEqual({});
  });
  it('with a count that is not whole or is below zero is refused', () => {
    for (const bad of [{ n: -1 }, { n: 1.5 }, { found: '2' }, { asked: null }]) {
      const data = emptyData();
      data.profile.paused = { primer: { t: 1, fen: '', moves: [], ...bad } as never };
      expect(() => readBackup(exportJson(data))).toThrow();
    }
  });
});
