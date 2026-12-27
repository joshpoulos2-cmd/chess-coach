import { describe, expect, it } from 'vitest';
import { botAids, coachAidsOf, NO_AIDS, setBotAids, setTakebacks, takebacksOf } from '../src/core/aids';
import { exportJson, readBackup } from '../src/core/backup';
import { defaultProfile, emptyData } from '../src/core/store';

const settings = () => defaultProfile().settings;

describe('the board aids a game starts with', () => {
  it('leaves a bot game as it was for someone who has chosen no mode', () => {
    const s = settings();
    expect(botAids(s)).toEqual(NO_AIDS);
    s.aids = { ...NO_AIDS, bar: true };
    expect(botAids(s).bar).toBe(true);
  });
  it('hides the chosen aids under Rated and With help, and brings them back under Custom', () => {
    const s = settings();
    setBotAids(s, { ...NO_AIDS, threats: true });
    expect(s.botMode).toBe('custom');
    for (const mode of ['rated', 'help'] as const) {
      s.botMode = mode;
      expect(botAids(s)).toEqual(NO_AIDS);
      expect(s.aids.threats).toBe(true);
    }
    s.botMode = 'custom';
    expect(botAids(s).threats).toBe(true);
  });
  it('keeps Custom when the last aid goes off, and drops a hidden choice switched off', () => {
    const s = settings();
    setBotAids(s, { ...NO_AIDS, bar: true });
    setBotAids(s, NO_AIDS);
    expect(s.botMode).toBe('custom');
    s.botMode = 'rated';
    setBotAids(s, NO_AIDS);
    expect(s.botMode).toBeUndefined();
  });
  it('gives coach games their own, with suggestions as they were before', () => {
    const s = settings();
    expect(coachAidsOf(s)).toEqual({ bar: true, threats: true, feedback: true, suggest: false });
    s.aids = { ...NO_AIDS, suggest: true };
    expect(coachAidsOf(s).suggest).toBe(true);
    s.coachAids = { ...NO_AIDS, bar: true };
    expect(coachAidsOf(s)).toEqual({ ...NO_AIDS, bar: true });
  });
  it('goes into a backup and is checked on the way back', () => {
    const data = emptyData();
    Object.assign(data.profile.settings, { coachAids: { ...NO_AIDS, bar: true }, botMode: 'help' });
    expect(readBackup(exportJson(data)).data.profile.settings.coachAids?.bar).toBe(true);
    Object.assign(data.profile.settings, { coachAids: { bar: 1 } });
    expect(() => readBackup(exportJson(data))).toThrow('settings');
    Object.assign(data.profile.settings, { coachAids: undefined, botMode: 'odd' });
    expect(() => readBackup(exportJson(data))).toThrow('settings');
  });
});

describe('taking a move back', () => {
  it('is allowed in every kind of game until it is switched off for that kind', () => {
    const s = settings();
    expect(takebacksOf(s)).toEqual({ bots: true, coach: true, friends: true });
    setTakebacks(s, 'bots', false);
    expect(takebacksOf(s)).toEqual({ bots: false, coach: true, friends: true });
    setTakebacks(s, 'friends', false);
    setTakebacks(s, 'bots', true);
    expect(takebacksOf(s)).toEqual({ bots: true, coach: true, friends: false });
  });
  it('goes into a backup and is checked on the way back', () => {
    const data = emptyData();
    data.profile.settings.takebacks = { coach: false };
    expect(takebacksOf(readBackup(exportJson(data)).data.profile.settings).coach).toBe(false);
    Object.assign(data.profile.settings, { takebacks: { coach: 'no' } });
    expect(() => readBackup(exportJson(data))).toThrow('settings');
  });
});
