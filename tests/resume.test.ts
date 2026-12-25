import openings from '#openings';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildUnit } from '../src/core/bites';
import { claimLocal, ME } from '../src/core/owner';
import { dropRuns, KEPT_MS, openLesson, readRush, readStreak, runKey, saveRush, saveStreak, type Mode, type Progress } from '../src/core/resume';

const disk = new Map<string, string>();
let full = false;
vi.stubGlobal('localStorage', {
  getItem: (k: string) => disk.get(k) ?? null,
  setItem: (k: string, v: string) => { if (full) throw new Error('full'); disk.set(k, v); },
  removeItem: (k: string) => void disk.delete(k),
});

const o = openings[0]!;
const build = (mode: Mode, rng: () => number) => buildUnit(o, 0, { mode, rng });
const open = (seed: number, mode: Mode = 'learn', unit = 'u', now = 1000) => openLesson(unit, mode, build, now, seed);
const at = (more: Partial<Progress> = {}): Progress => ({
  again: [], index: 2, cleared: 2, tally: { asked: 1, right: 0, run: 0, combo: 0, ms: 900, moves: 1 }, counted: '', slips: 0, misses: 0, sub: 0, ...more,
});
const puzzle = { id: 'p', fen: 'r3k3/2N5/8/8/8/8/5PPP/6K1 b - - 0 1', moves: ['e8d8', 'c7a8'], rating: 500, themes: ['fork'] };
const rush = { minutes: 3 as const, end: 100_000, score: 2, strikes: 1, puzzle, misses: [puzzle] };

beforeEach(() => { disk.clear(); full = false; });

describe('a lesson under way', () => {
  it('comes back with the same bites, the same queue and place, and the mode it began in', () => {
    const first = open(1);
    const missed = `${first.bites[1]!.id}~`;
    first.save(at({ again: [missed] }));
    const second = open(2, 'practise');
    expect(second.bites).toEqual(first.bites);
    expect(second.mode).toBe('learn');
    expect(second.from).toMatchObject(at({ again: [missed] }));
  });
  it('starts afresh for another unit, changed content, a broken value or after 12 hours', () => {
    open(1).save(at());
    expect(open(2, 'learn', 'other').from).toBeNull();
    expect(open(2, 'learn', 'u', 1000 + Date.now() + KEPT_MS).from).toBeNull();
    const kept = JSON.parse(disk.get(runKey('lesson'))!);
    for (const broken of ['{', 'null', JSON.stringify({ ...kept, print: 1 }), JSON.stringify({ ...kept, at: { ...kept.at, index: 99 } }),
      JSON.stringify({ ...kept, at: { ...kept.at, again: ['nope~'] } })]) {
      disk.set(runKey('lesson'), broken);
      expect(open(2).from).toBeNull();
    }
  });
});

describe('a puzzle run under way', () => {
  it('is read back as it was saved', () => {
    saveRush(rush, 1000);
    expect(readRush(2000)).toMatchObject(rush);
    saveStreak({ score: 2, skipped: true, missed: false, puzzle, misses: [] }, 1000);
    expect(readStreak(2000)).toMatchObject({ score: 2, skipped: true, puzzle });
  });
  it('is gone after 12 hours, when dropped, and when its puzzle cannot be played', () => {
    saveRush(rush, 1000);
    expect(readRush(1001 + KEPT_MS)).toBeNull();
    saveRush({ ...rush, puzzle: { ...puzzle, moves: ['a1a8', 'a8a1'] } }, 1000);
    expect(readRush(2000)).toBeNull();
    saveRush(rush, 1000);
    dropRuns();
    expect(readRush(2000)).toBeNull();
  });
  it('leaves nothing older behind when storage is full', () => {
    saveRush(rush, 1000);
    full = true;
    saveRush({ ...rush, strikes: 2 }, 2000);
    expect(readRush(2000)).toBeNull();
  });
  it('is neither read nor changed by a copy left behind', () => {
    saveRush(rush, 1000);
    claimLocal('another');
    expect(readRush(2000)).toBeNull();
    dropRuns();
    claimLocal(ME);
    expect(readRush(2000)).toMatchObject(rush);
  });
});
