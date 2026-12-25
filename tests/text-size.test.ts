import { expect, test } from 'vitest';
import { exportJson, readBackup } from '../src/core/backup';
import { defaultProfile, emptyData, migrate } from '../src/core/store';
import { phoneScale, textScale } from '../src/core/textSize';
import first from './fixtures/first-release-backup.json';

test('the phone’s size is its body text against the usual 17px, between 1 and 1.25', () => {
  expect(phoneScale(17)).toBe(1);
  expect(phoneScale(19)).toBe(1.118);
  expect(phoneScale(21)).toBe(1.235);
  expect(phoneScale(53)).toBe(1.25);
  expect(phoneScale(14)).toBe(1);
  expect(phoneScale(NaN)).toBe(1);
});

test('a chosen size ignores the phone, and no choice follows it', () => {
  expect(textScale('standard', 23)).toBe(1);
  expect(textScale('larger', 17)).toBe(1.12);
  expect(textScale('largest', NaN)).toBe(1.25);
  expect(textScale('phone', 19)).toBe(1.118);
  expect(textScale(undefined, 19)).toBe(1.118);
});

test('the setting defaults to the phone, loads from old backups and is checked on restore', () => {
  expect(defaultProfile().settings.textSize).toBe('phone');
  expect(readBackup(JSON.stringify(first)).data.profile.settings.textSize).toBe('phone');
  const data = migrate(emptyData(), 1);
  data.profile.settings.textSize = 'largest';
  expect(readBackup(exportJson(data)).data.profile.settings.textSize).toBe('largest');
  (data.profile.settings as { textSize: string }).textSize = 'huge';
  expect(() => readBackup(exportJson(data))).toThrow('settings');
});
