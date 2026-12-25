import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import sample from './fixtures/sample-track.mjs';
import { graded, type Bite } from '../src/core/bites';
import { makeBackup, readBackup } from '../src/core/backup';
import { tryMove } from '../src/core/chess';
import { buildPlan, stepRoute } from '../src/core/daily';
import { buildIndex, search } from '../src/core/search';
import { emptyData, type Store, type Tx } from '../src/core/store';
import { buildTrackUnit, TEST_BITES, toBite } from '../src/core/trackBites';
import { judgeMove } from '../src/core/trackJudge';
import { continueUnit, nextTrackUnit } from '../src/core/trackPlan';
import { recordTrackMiss, recordTrackUnit } from '../src/core/trackRecord';
import {
  assemble, currentIn, doneIn, loadTracks, openIn, startOf, unitCrowns, unitsIn, type Track, type TrackBite,
} from '../src/core/tracks';
import type { AppData, Card } from '../src/core/types';

const track = assemble({ tactics: sample })[0]!;
const fakeStore = (data: AppData) => {
  const tx = { data, profile: data.profile, card: (c: Card) => { data.cards[c.id] = c; } } as unknown as Tx;
  return { data, commit: async (fn: (t: Tx) => void) => fn(tx) } as unknown as Store;
};
const data = (elo: number) => { const d = emptyData(); d.profile.elo.puzzle = elo; return d; };

/** Throws unless the bite can be played exactly as written. */
function check(raw: TrackBite, id: string) {
  const bite: Bite = toBite(raw, id);
  const at = new Chess(raw.fen);
  if (raw.k === 'line') {
    expect(raw.moves[0]!.u, id).toBeDefined();
    expect(raw.moves.at(-1)!.u, id).toBeDefined();
    raw.moves.forEach((m, i) => {
      expect(m.u !== undefined, id).toBe(i % 2 === 0);
      expect(tryMove(at, (m.u ?? m.r)!), `${id} ${m.u ?? m.r}`).toBeTruthy();
    });
  }
  if (bite.k === 'choice') {
    expect(bite.options.length, id).toBe(3);
    // Options that look like moves must all be legal.
    const moves = bite.options.filter((o) => /^([KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?|O-O(-O)?)[+#]?$/.test(o));
    if (moves.length === 3) for (const m of moves) expect(() => new Chess(raw.fen).move(m), `${id} ${m}`).not.toThrow();
  }
  if (raw.k === 'tap') for (const s of raw.squares) expect(s, id).toMatch(/^[a-h][1-8]$/);
  if (raw.k === 'show') for (const a of raw.arrows ?? []) expect(a, id).toMatch(/^([a-h][1-8]){2}$/);
}

function checkTracks(tracks: Track[]) {
  const ids = new Set<string>();
  for (const t of tracks) {
    for (const { unit, section } of unitsIn(t)) {
      expect(ids.has(unit.id), `duplicate ${unit.id}`).toBe(false);
      ids.add(unit.id);
      expect(section.level).toBeGreaterThanOrEqual(1);
      expect(section.level).toBeLessThanOrEqual(5);
      expect(unit.can, unit.id).toBeTruthy();
      unit.bites.forEach((b, i) => check(b, `${unit.id} #${i}`));
    }
  }
}

describe('track files', () => {
  it('has only legal lines and positions in every track present', async () => { checkTracks(await loadTracks()); });
  it('has a correct sample', () => { checkTracks([track]); });
  it('puts a second file of sections after the first and orders them by level', () => {
    const extra = [{ id: 'x', title: 'More', level: 1, units: [sample.sections[0]!.units[0]] }];
    const [t] = assemble({ endgames: { ...sample, id: 'endgames' }, endgames2: { sections: extra } });
    expect(t!.sections.map((s) => s.level)).toEqual([1, 2, 3]);
    expect(assemble({})).toEqual([]);
  });
});

describe('track units', () => {
  const [fork] = unitsIn(track);
  it('builds the unit as written, without the showing later, and a short test', () => {
    expect(buildTrackUnit(fork!, 'learn').map((b) => b.k)).toEqual(['show', 'line', 'line', 'move', 'choice', 'tap', 'play']);
    expect(buildTrackUnit(fork!, 'practise').some((b) => b.k === 'show')).toBe(false);
    for (const at of unitsIn(track)) {
      const test = buildTrackUnit(at, 'check');
      expect(test.length).toBeGreaterThanOrEqual(4);
      expect(test.length).toBeLessThanOrEqual(TEST_BITES);
      expect(test.every((b) => graded(b) && b.k !== 'play')).toBe(true);
    }
  });
  it('attaches each reply to the move before it', () => {
    const line = buildTrackUnit(fork!, 'learn')[1]!;
    expect(line.k === 'line' && line.moves.map((m) => [m.san, m.reply?.san])).toEqual([['Nc7+', 'Kd7'], ['Nxa8', undefined]]);
  });

  it('starts at your level, opens in order and lets you look ahead', () => {
    const low = data(800).profile;
    expect(startOf(low, track)).toBe(0);
    expect([0, 1, 2].map((n) => openIn(low, track, n))).toEqual([true, false, true]);
    const high = data(1300).profile;
    expect(currentIn(high, track)!.unit.id).toBe('tactics-again');
    // Above every level, you start at the hardest there is.
    expect(currentIn(data(2000).profile, track)!.unit.id).toBe('tactics-again');
  });

  it('gives crowns one at a time, clears what a test covers and keeps progress in backups', async () => {
    const d = data(1000);
    const store = fakeStore(d);
    await recordTrackUnit(store, track, 1, 'check', { asked: 6, right: 6 });
    expect([doneIn(d.profile, track), unitCrowns(d.profile, 'tactics-fork'), unitCrowns(d.profile, 'tactics-pin')]).toEqual([2, 1, 1]);
    expect(d.profile.units!['t:tactics-fork']!.t).toBe(0);
    await recordTrackUnit(store, track, 1, 'practise', { asked: 6, right: 6 });
    await recordTrackUnit(store, track, 1, 'practise', { asked: 6, right: 6 });
    await recordTrackUnit(store, track, 1, 'practise', { asked: 6, right: 2 });
    expect(unitCrowns(d.profile, 'tactics-pin')).toBe(3);
    expect(currentIn(d.profile, track)!.unit.id).toBe('tactics-again');
    expect(continueUnit(d, [track])!.unit.id).toBe('tactics-again');
    expect(readBackup(makeBackup(d)).data.profile.units).toEqual(d.profile.units);
  });

  it('files a missed position for review once, counting any mate as right', async () => {
    const d = data(1000);
    const miss = { fen: '6k1/5ppp/8/8/8/8/8/R3Q1K1 w - - 0 1', accept: ['a1a8'], main: 'a1a8', why: 'Mate.', ask: 'Mate in one.' };
    await recordTrackMiss(fakeStore(d), 'tactics', miss);
    await recordTrackMiss(fakeStore(d), 'tactics', miss);
    const cards = Object.values(d.cards);
    expect(cards).toHaveLength(1);
    expect(cards[0]!.data).toMatchObject({ kind: 'opening', openingId: 'track:tactics', ask: 'Mate in one.' });
    expect((cards[0]!.data as { accept: string[] }).accept).toEqual(expect.arrayContaining(['a1a8', 'e1e8']));
    expect(() => readBackup(makeBackup(d))).not.toThrow();
  });

  it('picks the next unit from the weakest track, else the one that is behind', () => {
    const endings: Track = {
      ...track, id: 'endgames', name: 'Endgames',
      sections: track.sections.map((s) => ({ ...s, units: s.units.map((u) => ({ ...u, id: `end-${u.id}` })) })),
    };
    const d = data(1000);
    expect(nextTrackUnit(d, Date.now(), [track, endings])!.track.id).toBe('tactics');
    d.profile.units = { 't:tactics-fork': { c: 1, t: 1 } };
    expect(nextTrackUnit(d, Date.now(), [track, endings])!.track.id).toBe('endgames');
    for (let i = 0; i < 6; i++) d.log.push({ id: `${i}`, t: Date.now(), k: 'puzzle', pid: 'a', rating: 1000, themes: ['fork'], ok: false, ms: 1, mode: 'train', elo: 1000 });
    expect(nextTrackUnit(d, Date.now(), [track, endings])!.track.id).toBe('tactics');
    expect(nextTrackUnit(d, Date.now(), [])).toBeNull();
  });

  it('puts a unit in the daily plan once the tracks are loaded', async () => {
    const d = data(1000);
    d.profile.settings.minutes = 30;
    // Not a brand new player, whose first plan always opens with a lesson.
    d.profile.lessons.done = { step: 0, done: true };
    const step = () => buildPlan(d).steps.find((s) => s.kind === 'unit');
    if (!(await loadTracks()).length) return expect(step()).toBeUndefined();
    // The learning slot takes turns by date.
    const found = [0, 1].map((i) => buildPlan(d, Date.now() + i * 86_400_000).steps.find((s) => s.kind === 'unit')).find(Boolean)!;
    expect(stepRoute(found)).toBe(`/drill/${found.ref}`);
  });

  it('finds units by name', () => {
    expect(search(buildIndex([track]), 'knight fork').find((i) => i.kind === 'unit')!.id).toBe('tactics/tactics-fork');
  });
});

describe('a move the lesson does not list', () => {
  const engine = (cp: Record<string, number>) => ({
    analyse: async (fen: string) => ({ cp: cp[fen.split(' ')[0]!] ?? 0, mate: null, best: 'e8d7', lines: [] }),
  });
  const fen = '4k3/8/8/8/8/8/8/R3K3 w - - 0 1';
  const then = (uci: string) => { const c = new Chess(fen); tryMove(c, uci); return c.fen().split(' ')[0]!; };
  const judged = (mine: number) => judgeMove(engine({ [then('a1a7')]: 500, [then('a1a6')]: mine }), fen, 'a1a6', 'a1a7');

  it('counts within 0.4 of a pawn as good', async () => {
    expect((await judged(460)).good).toBe(true);
    expect((await judged(459)).good).toBe(false);
    expect((await judged(900)).good).toBe(true);
  });
  it('always accepts checkmate', async () => {
    const found = await judgeMove(engine({}), '6k1/5ppp/8/8/8/8/8/R3Q1K1 w - - 0 1', 'e1e8', 'a1a2');
    expect(found).toMatchObject({ good: true, mate: true });
  });
});
