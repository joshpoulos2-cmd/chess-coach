// @ts-expect-error The app has no Node types; tests run in Node.
import fs from 'node:fs';
import openings from '#openings';
import { expect, it } from 'vitest';
import { loadIntros, openingIntro, readIntro, unitIntro } from '../src/core/intros';
import { unitsOf } from '../src/core/path';

const words = { idea: 'Idea.', why: 'Why.', spot: ['One.', 'Two.'], slip: 'Slip.', keep: 'Keep.' };

it('has the written words of a unit, and nothing for one without them', async () => {
  const all = await loadIntros();
  expect(unitIntro(all, 'tactics-free-take')!.spot.length).toBeGreaterThan(1);
  expect(unitIntro(all, 'no-such-unit')).toBeNull();
});

it('leaves half written words out, so the unit starts without them', () => {
  for (const broken of [null, 'x', {}, { ...words, keep: '' }, { ...words, spot: [] }, { ...words, idea: 3 }]) expect(readIntro(broken)).toBeNull();
  expect(readIntro({ ...words, spot: 'One line.' })!.spot).toEqual(['One line.']);
});

it('adds what an opening unit’s own line teaches', () => {
  const unit = unitsOf(openings.find((o) => o.id === 'italian')!)[0]!;
  const all = { units: {}, openings: { italian: { ...words, lines: { [String(unit.line)]: 'This line.' } } } };
  expect(openingIntro(all, unit)).toMatchObject({ idea: 'Idea.', line: 'This line.' });
  expect(openingIntro(all, { ...unit, line: 99 })!.line).toBeUndefined();
  expect(openingIntro(all, unit)!.later).toBeUndefined();
  expect(openingIntro(all, { ...unit, n: 1 })!.later).toBe(true);
  expect(openingIntro({ units: {}, openings: {} }, unit)).toBeNull();
});

it('never hides the sentence saying what a unit teaches', () => {
  const css = fs.readFileSync('src/styles/intro.css', 'utf8') as string;
  const hiding = [...css.matchAll(/^([^{}\n]*\.words-can[^{}\n]*)\{[^}]*display:\s*none/gm)].map((m) => m[1]!.trim());
  // Only the copy that would repeat the one above the board.
  expect(hiding).toEqual(['.intro-scroll > .words > .words-can']);
});
