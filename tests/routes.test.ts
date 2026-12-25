import { expect, test } from 'vitest';
import app from '../src/ui/App.tsx?raw';

const body = app.slice(app.indexOf('function screen('), app.indexOf('\n}\n', app.indexOf('function screen(')));

test('no two screens share an address', () => {
  const cases = [...body.matchAll(/case '([^']+)'/g)].map((m) => m[1]);
  expect(cases.length).toBeGreaterThan(10);
  expect(cases.filter((c, i) => cases.indexOf(c) !== i)).toEqual([]);
  const puzzles = body.slice(body.indexOf("case 'puzzles'"), body.indexOf("case 'review'"));
  const subs = [...puzzles.matchAll(/b === '([^']+)'/g)].map((m) => m[1]);
  expect(subs.filter((c, i) => subs.indexOf(c) !== i)).toEqual([]);
});
