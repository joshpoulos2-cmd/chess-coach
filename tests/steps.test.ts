import { describe, expect, it } from 'vitest';
import openings from '#openings';
import { Chess, type Square } from 'chess.js';
import { exportJson, readBackup } from '../src/core/backup';
import { biteKey, openUnit, type Lesson } from '../src/core/begun';
import { buildUnit, defaultWhy, graded, type Bite } from '../src/core/bites';
import { unitsOf } from '../src/core/path';
import { emptyData, memoryBackend, Store } from '../src/core/store';
import { moveClue, tapHint } from '../src/core/tapHint';
import { buildTrackUnit, MAX_NOTES, toBite, unquiz } from '../src/core/trackBites';
import { judgeMove, lookAt } from '../src/core/trackJudge';
import { loadTracks, unitsIn } from '../src/core/tracks';
import type { LessonPlace } from '../src/core/types';

const all = async () => (await loadTracks()).flatMap((t) => unitsIn(t));
const SQUARES = [...'abcdefgh'].flatMap((f) => [...'12345678'].map((r) => f + r));
const COLOUR = { white: 'w', black: 'b' } as const;

/** Throws unless what the sentence says of the position is so. */
function truthful(said: string, fen: string, right: string[], tapped: string) {
  const chess = new Chess(fen, { skipValidation: true });
  const at = (s: string) => chess.get(s as Square);
  const where = `${said} [${fen} ${right} tapped ${tapped}]`;
  if (/^Read the question/.test(said) || /^Not [a-h][1-8]\./.test(said)) return;
  if (said === 'Look for an empty square.') return right.forEach((s) => expect(at(s), where).toBeFalsy());
  if (said === 'Look for a piece.') return right.forEach((s) => expect(at(s), where).toBeTruthy());
  const colour = said.match(/^Look for a (white|black) piece\.$/);
  if (colour) return right.forEach((s) => expect(at(s)?.color, where).toBe(COLOUR[colour[1] as 'white']));
  if (said === `${tapped} is empty. Look for a piece.`) {
    expect(at(tapped), where).toBeFalsy();
    return right.forEach((s) => expect(at(s), where).toBeTruthy());
  }
  if (said === `There is a piece on ${tapped}. Look for an empty square.`) {
    expect(at(tapped), where).toBeTruthy();
    return right.forEach((s) => expect(at(s), where).toBeFalsy());
  }
  const wrong = said.match(/^That is a (white|black) piece\. Look for a (white|black) one\.$/);
  expect(wrong, where).toBeTruthy();
  expect(at(tapped)?.color, where).toBe(COLOUR[wrong![1] as 'white']);
  right.forEach((s) => expect(at(s)?.color, where).toBe(COLOUR[wrong![2] as 'white']));
}

describe('the hint for a tap', () => {
  it('is true of the position for every tap question and every wrong square, and never names the square', async () => {
    let seen = 0;
    for (const { unit } of await all()) for (const b of unit.bites) {
      if (b.k !== 'tap') continue;
      seen++;
      for (const tapped of ['', ...SQUARES.filter((s) => !b.squares.includes(s))]) {
        const said = tapHint(b, tapped, 1);
        truthful(said, b.fen, b.squares, tapped);
        for (const s of b.squares) expect(said).not.toMatch(new RegExp(`\\b${s}\\b`));
      }
      for (const found of [[], b.squares.slice(0, -1)]) {
        const left = b.squares.filter((s) => !found.includes(s));
        const said = tapHint(b, '', 2, found);
        expect(said).toBe(`${left.length > 1 ? 'One of them' : 'It'} is on the ${left[0]![0]}-file.`);
      }
    }
    expect(seen).toBeGreaterThan(100);
  });

  it('says each kind of thing', () => {
    const fen = '4k3/8/8/8/2p5/8/8/4K3 w - - 0 1';
    expect(tapHint({ fen, squares: ['c4'] }, 'a3', 1)).toBe('a3 is empty. Look for a piece.');
    expect(tapHint({ fen, squares: ['c5'] }, 'c4', 1)).toBe('There is a piece on c4. Look for an empty square.');
    expect(tapHint({ fen, squares: ['c4'] }, 'e1', 1)).toBe('That is a white piece. Look for a black one.');
    expect(tapHint({ fen, squares: ['c4'] }, 'e8', 1)).toBe('Not e8. Read the question again and check each one in turn.');
    expect(tapHint({ fen, squares: ['c4'] }, '', 1)).toBe('Look for a black piece.');
    expect(tapHint({ fen, squares: ['c5'] }, '', 1)).toBe('Look for an empty square.');
  });
});

describe('quizzes', () => {
  const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const quiz = (ask: string, options: string[]) => toBite({ k: 'choice', fen, ask, options, answer: 0, why: 'w' }, 'q');

  it('plays a question of moves on the board and reads the others', () => {
    expect(unquiz(quiz('Best start?', ['e4!', 'd4', 'Ke4']))).toMatchObject({ k: 'move', uci: 'e2e4', accept: ['e2e4'], judge: true, ask: 'Best start?', why: 'w' });
    expect(unquiz(quiz('Which of these is best?', ['e4', 'd4', 'a3']))).toMatchObject({ k: 'note', answer: 'e4' });
    expect(unquiz(quiz('Best start?', ['e4', 'Wait', 'Resign']))).toMatchObject({ k: 'note', answer: 'e4' });
    expect(unquiz(quiz('Why?', ['It is so', 'd4', 'a3']))).toMatchObject({ k: 'note', answer: 'It is so' });
    expect(graded(unquiz(quiz('Why?', ['It is so', 'No', 'Never'])))).toBe(false);
  });

  it('asks none in a track unit unless switched on, and always leaves four to answer', async () => {
    for (const at of await all()) for (const mode of ['learn', 'practise', 'check'] as const) {
      const off = buildTrackUnit(at, mode, () => 0.4);
      const where = `${at.unit.id} ${mode}`;
      expect(off.some((b) => b.k === 'choice'), where).toBe(false);
      expect(off.filter((b) => b.k === 'note').length, where).toBeLessThanOrEqual(mode === 'learn' ? MAX_NOTES : 0);
      expect(off.filter(graded).length, where).toBeGreaterThanOrEqual(4);
      if (mode !== 'check') expect(buildTrackUnit(at, mode, () => 0.4, true).filter((b) => b.k === 'choice').length, where)
        .toBe(at.unit.bites.filter((b) => b.k === 'choice').length);
    }
  });

  it('has no questions of words and no speed round in an opening unless switched on', () => {
    for (const o of openings) for (const u of unitsOf(o)) for (const mode of ['learn', 'practise', 'check'] as const) {
      for (const r of [0, 0.4, 0.99]) {
        const off = buildUnit(o, u.n, { mode, rng: () => r });
        const where = `${u.key} ${mode} ${r}`;
        expect(off.some((b) => b.k === 'choice' || b.k === 'speed'), where).toBe(false);
        expect(off.filter((b) => b.k === 'note').length, where).toBeLessThanOrEqual(mode === 'learn' ? 1 : 0);
        if (mode !== 'check') expect(off.filter(graded).length, where).toBeGreaterThanOrEqual(4);
      }
    }
    expect(buildUnit(openings[0]!, 0, { mode: 'learn', quizzes: true }).at(-1)!.k).toBe('speed');
  }, 60_000);

  it('is off in old data and travels in a backup', () => {
    const data = emptyData();
    expect(data.profile.settings.quizzes).toBeUndefined();
    data.profile.settings.quizzes = true;
    expect(readBackup(exportJson(data)).data.profile.settings.quizzes).toBe(true);
    data.profile.settings.quizzes = 'yes' as never;
    expect(() => readBackup(exportJson(data))).toThrow('settings');
  });
});

describe('a unit left part way when quizzes are switched', () => {
  const at = (l: Lesson, passed: number): LessonPlace => ({
    again: [], index: passed, cleared: passed, counted: '', slips: 0, misses: 0, sub: 0,
    tally: { asked: passed, right: passed, run: passed, combo: passed, ms: 1, moves: 1 },
  });

  it('carries on without asking again what was answered, either way', async () => {
    let carried = 0;
    for (const unit of await all()) for (const [before, now] of [[true, false], [false, true]]) {
      const store = new Store(memoryBackend({ saved: null as never }));
      await store.init();
      const build = (quizzes: boolean) => () => buildTrackUnit(unit, 'learn', () => 0.4, quizzes);
      const first = openUnit(store, 't:u', 'learn', build(before!), 1);
      // Everything up to and including the first written question has been answered.
      const passed = first.bites.findIndex((b) => b.k === 'choice' || b.k === 'note' || (b.k === 'move' && b.quiz !== undefined)) + 1;
      if (!passed || passed === first.bites.length) continue;
      carried++;
      const place = at(first, passed);
      first.save(place, first.bites);
      const next = openUnit(store, 't:u', 'learn', build(now!), 1);
      const done = next.bites.slice(0, next.from!.index).map(biteKey);
      const answered = first.bites.slice(0, passed).map(biteKey);
      const still = next.bites.slice(next.from!.index).map(biteKey);
      for (const key of still) expect(answered, `${unit.unit.id} ${before}`).not.toContain(key);
      expect(done.length, unit.unit.id).toBeGreaterThan(0);
      expect(next.from!.tally.right).toBe(passed);
      expect(next.from!.index).toBeLessThan(next.bites.length);
    }
    expect(carried).toBeGreaterThan(100);
  });

  it('remembers that a line had a move shown', async () => {
    const store = new Store(memoryBackend({ saved: null as never }));
    await store.init();
    const list = (): Bite[] => [{ id: '0', k: 'note', fen: 'f', ask: 'q', answer: 'a', why: 'w' }, { id: '1', k: 'note', fen: 'g', ask: 'q', answer: 'b', why: 'w' }];
    const l = openUnit(store, 't:u', 'learn', list, 1);
    l.save({ ...at(l, 0), slips: 3, shown: true }, l.bites);
    expect(openUnit(store, 't:u', 'learn', list, 1).from).toMatchObject({ slips: 3, shown: true });
    expect(readBackup(exportJson(store.data)).data.profile.begun).toEqual(store.data.profile.begun);
  });
});

describe('the early look at the lesson’s move', () => {
  const fen = '4k3/8/8/8/8/8/8/R3K3 w - - 0 1';
  const counting = () => {
    const seen: string[] = [];
    return { seen, analyse: async (f: string) => { seen.push(f); return { cp: 100, mate: null, best: 'e8d7', lines: [] }; } };
  };
  it('saves the second look and gives the same verdict', async () => {
    const plain = counting();
    const usual = await judgeMove(plain, fen, 'a1a6', 'a1a7');
    const engine = counting();
    const early = lookAt(engine, fen, 'a1a7');
    expect(await judgeMove(engine, fen, 'a1a6', 'a1a7', undefined, early)).toEqual(usual);
    expect([plain.seen.length, engine.seen.length]).toEqual([2, 2]);
  });
  it('is taken again when it failed', async () => {
    const engine = counting();
    const early = Promise.reject(new Error('gone'));
    early.catch(() => {});
    expect((await judgeMove(engine, fen, 'a1a6', 'a1a7', undefined, early)).good).toBe(true);
    expect(engine.seen.length).toBe(2);
  });
});

describe('the clue in words', () => {
  it('never names the square or the move, over every move of every opening and track', async () => {
    const moves: { uci: string; san: string; why: string }[] = [];
    for (const o of openings) for (const u of unitsOf(o)) for (const b of buildUnit(o, u.n, { mode: 'practise', rng: () => 0.4 })) {
      if (b.k === 'move') moves.push(b);
      if (b.k === 'two') moves.push(b.first, b.second);
    }
    for (const at of await all()) for (const b of buildTrackUnit(at, 'learn')) if (b.k === 'line') moves.push(...b.moves);
    const said = moves.filter((m) => moveClue(m));
    expect(said.length).toBeGreaterThan(moves.length / 3);
    for (const m of said) {
      expect(moveClue(m)).not.toContain(m.uci.slice(2, 4));
      expect(moveClue(m)).not.toContain(m.san.replace(/[+#]/g, ''));
      expect(m.why).not.toBe(defaultWhy(m));
    }
    expect(moveClue({ uci: 'e1g1', san: 'O-O', why: 'Castles, and the king is safe.' })).toBe('');
  });
});
