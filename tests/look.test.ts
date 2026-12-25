import { describe, expect, it } from 'vitest';
import { makeBackup, readBackup } from '../src/core/backup';
import { defaultProfile, emptyData, migrate } from '../src/core/store';
import type { Settings } from '../src/core/types';

/** Settings as saved before the wood look: no `look` field. */
/** `pieces` as text: old profiles and backups name sets that have since gone. */
const old = (board: Settings['board'], pieces: string) => {
  const data = emptyData();
  const { look: _, ...settings } = data.profile.settings;
  data.profile.settings = { ...settings, board, pieces: pieces as Settings['pieces'] };
  return migrate(data, 1).profile.settings;
};

describe('wood look', () => {
  it('is the look of a new player', () => {
    expect(defaultProfile().settings).toMatchObject({ board: 'wood', pieces: 'wood' });
  });
  it('replaces the old defaults', () => {
    expect(old('moss', 'staunty')).toMatchObject({ board: 'wood', pieces: 'wood', look: 2 });
  });
  it('leaves a choice alone, each on its own', () => {
    expect(old('slate', 'staunty')).toMatchObject({ board: 'slate', pieces: 'wood' });
    expect(old('moss', 'cburnett')).toMatchObject({ board: 'wood', pieces: 'cburnett' });
  });
  it('keeps the old look once chosen again', () => {
    const data = emptyData();
    data.profile.settings.board = 'moss';
    data.profile.settings.pieces = 'cburnett';
    expect(migrate(data, 1).profile.settings).toMatchObject({ board: 'moss', pieces: 'cburnett' });
  });
  it('moves anyone on a set that has gone to Wood, also from a backup made since the wood look', () => {
    const data = emptyData();
    data.profile.settings.pieces = 'staunty' as Settings['pieces'];
    expect(data.profile.settings.look).toBe(2);
    expect(readBackup(makeBackup(data)).data.profile.settings.pieces).toBe('wood');
  });
});
