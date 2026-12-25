import { expect, it } from 'vitest';
// @ts-ignore node module, no type package in this project
import fs from 'node:fs';
// @ts-ignore node module, no type package in this project
import path from 'node:path';
declare const __dirname: string;
// @ts-expect-error plain module shared with the build script
import { TOPICS, BANNED, check } from '../scripts/theories/rules.mjs';

// The theory pool: public/data/theories/<n>.json (500 ids each) + index.json. Same shape as the fact pool.
const dir = path.join(__dirname, '../public/data/theories');
type Theory = { id: number; text: string; topic: string; page: string };
const index = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')) as { version: number; kind: string; count: number; files: string[] };
const all: Theory[] = index.files.flatMap((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as Theory[]);

it('index matches the files', () => {
  // The version changes with the pool, so that a phone looks through the new order from the front.
  expect(index.version).toBe(index.count);
  expect(index.kind).toBe('theory');
  expect(index.count).toBe(all.length);
  expect(index.files.length).toBeGreaterThan(0);
  for (const f of index.files) expect(f).toMatch(/^\d+\.json$/);
});

it('every entry has the right shape and limits', () => {
  for (const t of all) {
    expect(Object.keys(t).sort()).toEqual(['id', 'page', 'text', 'topic']);
    expect(Number.isInteger(t.id) && t.id > 0, `id ${t.id}`).toBe(true);
    expect(t.text.length, `len ${t.id}`).toBeLessThanOrEqual(320);
    expect(TOPICS, `topic ${t.id}`).toContain(t.topic);
    expect(check(t), `rules ${t.id}: ${t.text}`).toBe('');
  }
});

it('no banned subject appears anywhere', () => {
  for (const t of all) expect(BANNED.test(`${t.text} ${t.page}`), `banned ${t.id}: ${t.text}`).toBe(false);
});

it('ids are unique, each sits in its own file, and no two entries are the same text', () => {
  expect(new Set(all.map((t) => t.id)).size).toBe(all.length);
  expect(new Set(all.map((t) => t.text.toLowerCase().replace(/[^a-z0-9]+/g, ' '))).size).toBe(all.length);
  for (const file of index.files) {
    const n = Number(file.replace('.json', ''));
    const list = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')) as Theory[];
    expect(list.length).toBeLessThanOrEqual(500);
    for (const t of list) expect(Math.floor((t.id - 1) / 500) + 1).toBe(n);
  }
});

it('claims are never told as plain fact: each carries a hedge', () => {
  for (const t of all) expect(check(t), `hedge ${t.id}`).not.toBe('not-a-claim');
});
