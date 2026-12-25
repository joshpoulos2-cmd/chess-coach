import { describe, expect, it } from 'vitest';
import { seedPathPoints } from '../src/core/pathSeed';
import { PATH_THEMES, pathLevel } from '../src/core/puzzlePath';
import { defaultProfile, emptyData, migrate } from '../src/core/store';
import type { LogEntry, PuzzleMode } from '../src/core/types';
import { hasThemeIcon } from '../src/ui/themeIcons';

const entry = (i: number, ok: boolean, mode: PuzzleMode = 'train'): LogEntry =>
  ({ id: `${i}`, t: i, k: 'puzzle', pid: `p${i}`, rating: 800, themes: ['fork'], ok, ms: 100, mode, elo: 900 });
/** Data as an earlier version saved it, with no path points. */
const old = (log: LogEntry[]) => {
  const d = emptyData();
  d.profile.onboarded = true;
  d.profile.elo.puzzle = 1234;
  d.log = log;
  return d;
};

describe('path points from earlier solves', () => {
  it('scores runs like live solving and ignores placement', () => {
    expect(seedPathPoints([entry(1, true), entry(2, true), entry(3, false), entry(4, true)])).toBe(10 + 11 + 10);
    expect(seedPathPoints([entry(1, true, 'placement')])).toBe(0);
  });

  it('is applied once by migrate, and leaves Elo alone', () => {
    const d = migrate(old([entry(1, true), entry(2, true)]), 1);
    expect(d.profile.pathPoints).toBe(21);
    expect(d.profile.elo.puzzle).toBe(1234);
    d.log.push(entry(3, true));
    expect(migrate(d, 1).profile.pathPoints).toBe(21);
  });

  it('stops at level 10', () => {
    const d = migrate(old(Array.from({ length: 500 }, (_, i) => entry(i, true))), 1);
    expect(pathLevel(d.profile)).toMatchObject({ level: 10, into: 0 });
  });

  it('starts new and empty profiles at level 1', () => {
    expect(pathLevel(defaultProfile()).level).toBe(1);
    expect(migrate(old([]), 1).profile.pathPoints).toBeUndefined();
  });
});

describe('theme icons', () => {
  it('has one for every pattern on the path', () => {
    expect(PATH_THEMES.filter((t) => !hasThemeIcon(t))).toEqual([]);
  });
});
