import { expect, it } from 'vitest';

// The fact pool: public/data/facts/<n>.json (500 ids each) + index.json. Facts are never rewritten by a model.
const TOPICS = ['space', 'war', 'spies', 'crime', 'food', 'animals', 'science', 'history', 'chess', 'places', 'art', 'sea', 'air', 'body', 'people', 'sport', 'music', 'odd'];
type Fact = { id: number; text: string; topic: string; page: string };
const mods = import.meta.glob<{ default: unknown }>('../public/data/facts/*.json', { eager: true });
const byName = (n: string) => Object.entries(mods).find(([p]) => p.endsWith(`/${n}`))![1].default;
const index = byName('index.json') as { version: number; count: number; files: string[] };
const all: Fact[] = index.files.flatMap((f) => byName(f) as Fact[]);

it('index matches the files', () => {
  // The version changes with the pool, so that a phone looks through the new order from the front.
  expect(index.version).toBe(index.count);
  expect(index.count).toBe(all.length);
  expect(index.files.length).toBeGreaterThan(0);
  expect(all.length).toBeGreaterThan(50000);
  for (const f of index.files) expect(f).toMatch(/^\d+\.json$/);
});

it('every fact has the right shape and limits', () => {
  for (const f of all) {
    expect(Number.isInteger(f.id) && f.id > 0, `id ${f.id}`).toBe(true);
    expect(f.text.length, `text ${f.id}`).toBeLessThanOrEqual(500);
    expect(f.text.length, `text ${f.id}`).toBeGreaterThanOrEqual(40);
    expect(f.text, `text ${f.id}`).toMatch(/^[A-Za-z0-9"'“‘(].*[.!"')”]$/);
    expect(f.text, `markup ${f.id}`).not.toMatch(/[{}\[\]|<>]|&\w+;|''|pictured/i);
    expect(f.text, `dash ${f.id}`).not.toMatch(/—/);
    expect(TOPICS, `topic ${f.id}`).toContain(f.topic);
    expect(f.page.length, `page ${f.id}`).toBeGreaterThan(0);
    expect(Object.keys(f).sort()).toEqual(['id', 'page', 'text', 'topic']);
  }
});

it('ids are unique, files hold at most 500, and texts are unique', () => {
  expect(new Set(all.map((f) => f.id)).size).toBe(all.length);
  expect(new Set(all.map((f) => f.text.toLowerCase())).size).toBe(all.length);
  for (const file of index.files) expect((byName(file) as Fact[]).length).toBeLessThanOrEqual(500);
});

it('keeps out what the spec rules out', () => {
  // A cheap guard on the finished files: the rules ran, so these stems must not survive.
  const bad = /\b(rape|porn|nigger\w*|massacre|genocide)\b/i;
  for (const f of all) expect(f.text, `unwanted ${f.id}`).not.toMatch(bad);
});
