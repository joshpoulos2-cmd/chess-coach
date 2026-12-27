import { describe, expect, it } from 'vitest';
import bites from '#bites';
import openings from '#openings';
import { Chess } from 'chess.js';
import { makeBackup, readBackup } from '../src/core/backup';
import { buildUnit, MAX_BITES, MIN_BITES, type Bite } from '../src/core/bites';
import { tryMove } from '../src/core/chess';
import { crownOf, currentUnit, leftLine, linesOf, nextUnit, openingNote, pathOpenings, unitsOf, unlocked } from '../src/core/path';
import { noteDeviation, recordUnit } from '../src/core/record';
import { emptyData, type Store, type Tx } from '../src/core/store';
import type { AppData, Card, Game } from '../src/core/types';

const fakeStore = (data: AppData) => {
  const tx = {
    data, profile: data.profile, card: (c: Card) => { data.cards[c.id] = c; }, log: () => {}, game: () => {}, current: () => {},
  } as unknown as Tx;
  return { tx, store: { data, commit: async (fn: (t: Tx) => void) => fn(tx) } as unknown as Store };
};
const legal = (fen: string, uci: string) => !!tryMove(new Chess(fen), uci);
const italian = openings.find((o) => o.id === 'italian')!;

function check(b: Bite) {
  if (b.k === 'watch' || b.k === 'move') expect(legal(b.fen, b.uci), b.id).toBe(true);
  if (b.k === 'two') for (const a of [b.first, b.second]) expect(legal(a.fen, a.uci), b.id).toBe(true);
  if (b.k === 'choice') expect(b.options[b.answer], b.id).toBeTruthy();
  if (b.k === 'tap') expect(b.squares.length, b.id).toBeGreaterThan(0);
  if (b.k === 'punish') for (const u of b.best) expect(legal(b.fen, u), b.id).toBe(true);
  if (b.k === 'speed') for (const a of b.items) expect(legal(a.fen, a.uci), b.id).toBe(true);
}

describe('opening path', () => {
  it('keeps the old lines first, so stored line ids still fit', () => {
    expect(italian.lines[0]!.name).toMatch(/Quiet main line/);
    expect(new Set(openings.map((o) => o.id)).size).toBe(openings.length);
  });

  it('builds playable units of a few minutes for every opening, with or without written bites', () => {
    for (const o of openings) {
      for (const data of [bites[o.id], {}]) {
        const units = unitsOf(o, data);
        expect(units.length, o.id).toBeGreaterThan(0);
        for (const [mode, quizzes] of (['learn', 'practise', 'check'] as const).flatMap((m) => [[m, true], [m, false]] as const)) {
          for (const u of units) {
            const list = buildUnit(o, u.n, { mode, quizzes, data: data ?? {}, rng: () => 0.4 });
            expect(list.length, `${u.key} ${mode}`).toBeGreaterThan(0);
            expect(list.length).toBeLessThanOrEqual(MAX_BITES);
            // Without quizzes there is no speed round to make the eighth.
            if (mode === 'learn' && u.n > 1) expect(list.length, u.key).toBeGreaterThanOrEqual(quizzes ? MIN_BITES : MIN_BITES - 1);
            list.forEach(check);
          }
        }
      }
    }
  }, 30_000);

  it('gives credit for lines learned before the path', () => {
    const p = emptyData().profile;
    const units = unitsOf(italian);
    expect(currentUnit(p, units)!.n).toBe(0);
    expect(unlocked(p, units, 1)).toBe(false);
    p.lines['italian/0'] = { learned: true, streak: 1 };
    expect(crownOf(p, units[0]!)).toBe(2);
    expect(currentUnit(p, units)!.line).not.toBe(0);
  });

  it('starts with the Italian and one answer each to e4 and d4, unless you have your own', () => {
    const p = emptyData().profile;
    expect(pathOpenings(p).map((o) => o.id)).toEqual(['italian', 'e5', 'qgd']);
    p.repertoire = ['london', 'caro'];
    expect(pathOpenings(p).map((o) => o.id)).toEqual(['london', 'caro', 'qgd']);
    expect(nextUnit(emptyData().profile)!.opening.id).toBe('italian');
  });

  it('records crowns, marks finished lines learned and unlocks the next unit', async () => {
    const data = emptyData();
    const { store } = fakeStore(data);
    const units = unitsOf(italian);
    await recordUnit(store, italian, units[0]!, 'learn', { asked: 6, right: 4, ms: 3000 });
    expect(crownOf(data.profile, units[0]!)).toBe(1);
    expect(unlocked(data.profile, units, 1)).toBe(true);
    await recordUnit(store, italian, units[0]!, 'practise', { asked: 6, right: 6, ms: 3000 });
    expect(crownOf(data.profile, units[0]!)).toBe(2);
    const last = units.filter((u) => u.line === 0).at(-1)!;
    await recordUnit(store, italian, last, 'check', { asked: 6, right: 6, ms: 3000 });
    expect(data.profile.lines['italian/0']).toMatchObject({ learned: true });
    expect(readBackup(makeBackup(data)).data.profile.units).toEqual(data.profile.units);
  });

  it('turns the move where you left a line into a review card', () => {
    const line = linesOf(italian)[0]!;
    const moves = line.slice(0, 6).map((m) => m.uci);
    const game = { userColor: 'white' as const, startFen: line[0]!.before, moves: [...moves, 'a2a3', 'a7a6'] };
    expect(leftLine(game, [italian])).toMatchObject({ ply: 6, byYou: true, openingId: 'italian' });
    expect(leftLine({ ...game, moves }, [italian])).toBeNull();
    expect(openingNote(game, [italian])).toMatch(/you left the Italian Game at move 4/);
    expect(openingNote({ ...game, moves: line.map((m) => m.uci) }, [italian])).toMatch(/stayed in/);
    const data = emptyData();
    noteDeviation(fakeStore(data).tx, game as unknown as Game);
    expect(Object.values(data.cards)).toHaveLength(1);
  });
});
