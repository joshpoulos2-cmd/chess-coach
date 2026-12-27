import { beforeEach, describe, expect, it, vi } from 'vitest';
import { claimLocal, ME } from '../src/core/owner';
import { dropRuns, KEPT_MS, readRush, readStreak, saveRush, saveStreak } from '../src/core/resume';

const disk = new Map<string, string>();
let full = false;
vi.stubGlobal('localStorage', {
  getItem: (k: string) => disk.get(k) ?? null,
  setItem: (k: string, v: string) => { if (full) throw new Error('full'); disk.set(k, v); },
  removeItem: (k: string) => void disk.delete(k),
});

const puzzle = { id: 'p', fen: 'r3k3/2N5/8/8/8/8/5PPP/6K1 b - - 0 1', moves: ['e8d8', 'c7a8'], rating: 500, themes: ['fork'] };
const rush = { minutes: 3 as const, end: 100_000, score: 2, strikes: 1, puzzle, misses: [puzzle] };

beforeEach(() => { disk.clear(); full = false; });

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
