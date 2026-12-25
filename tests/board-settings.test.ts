import { describe, expect, it } from 'vitest';
import { exportJson, readBackup } from '../src/core/backup';
import { emptyData, migrate, SCHEMA } from '../src/core/store';

describe('the queen and confirm settings', () => {
  it('are off for a new player and for progress saved before them', () => {
    const old = emptyData();
    delete old.profile.settings.autoQueen;
    delete old.profile.settings.confirmMove;
    const s = migrate(old, SCHEMA).profile.settings;
    expect([s.autoQueen, s.confirmMove]).toEqual([false, false]);
  });
  it('travel in a backup, and a wrong value is refused', () => {
    const d = emptyData();
    d.profile.settings.autoQueen = d.profile.settings.confirmMove = true;
    const s = readBackup(exportJson(d, 1)).data.profile.settings;
    expect([s.autoQueen, s.confirmMove]).toEqual([true, true]);
    d.profile.settings.confirmMove = 'yes' as unknown as boolean;
    expect(() => readBackup(exportJson(d, 1))).toThrow();
  });
});
