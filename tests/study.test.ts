import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { makeBackup, readBackup } from '../src/core/backup';
import { START_FEN } from '../src/core/chess';
import { recordPosition } from '../src/core/record';
import { memoryBackend, Store } from '../src/core/store';
import {
  addMove, chapterFromMoves, countNodes, leaves, MAX, newChapter, positions, promote, removeAt, setComment,
  toggleShape, trainLines, type Chapter,
} from '../src/core/study';
import { chapterPgn, parsePgn, PGN_LIMIT, studyPgn } from '../src/core/studyPgn';
import { addChapters, cardData, cardId, deleteStudy, saveChapter } from '../src/core/studyStore';

let n = 0;
const id = () => `c${n++}`;
const read = (text: string) => parsePgn(text, id).chapters;
const strip = (c: Chapter) => ({ ...c, id: '' });
const roundTrip = (c: Chapter) => {
  const out = read(chapterPgn('S', c));
  expect(out).toHaveLength(1);
  expect(strip(out[0]!)).toEqual(strip(c));
};

const RICH = `[Event "Mine: Italian"]
[Orientation "black"]

{ Start here. [%csl Ge4] } 1. e4 {[%clk 0:01:00] centre} e5 (1... c5 {Sicilian} 2. Nf3 (2. c3 d5 (2... Nf6 $14) ) 2... d6) (1... e6!?) 2. Nf3! Nc6 $6 3. Bc4 {[%cal Gc4f7,Rf3g5] aimed at f7} ( {Or} 3. Bb5 a6) 3... Bc5 *`;

describe('study PGN', () => {
  it('reads comments, arrows, glyphs and nested variations', () => {
    const [ch] = read(RICH);
    expect(ch!.name).toBe('Italian');
    expect(ch!.side).toBe('black');
    expect(ch!.root.comment).toBe('Start here.');
    expect(ch!.root.shapes).toEqual([{ from: 'e4', color: 'green' }]);
    const e4 = ch!.root.children[0]!;
    expect(e4.comment).toBe('centre');
    expect(e4.children.map((c) => c.san)).toEqual(['e5', 'c5', 'e6']);
    expect(e4.children[2]!.nags).toEqual([5]);
    const c5 = e4.children[1]!;
    expect(c5.comment).toBe('Sicilian');
    expect(c5.children.map((c) => c.san)).toEqual(['Nf3', 'c3']);
    expect(c5.children[1]!.children.map((c) => c.san)).toEqual(['d5', 'Nf6']);
    const nc6 = e4.children[0]!.children[0]!.children[0]!;
    expect(nc6.nags).toEqual([6]);
    expect(nc6.children.map((c) => c.san)).toEqual(['Bc4', 'Bb5']);
    expect(nc6.children[1]!.comment).toBe('Or');
    expect(nc6.children[0]!.shapes).toHaveLength(2);
  });

  it('gives the same tree after export and import', () => {
    roundTrip(read(RICH)[0]!);
  });

  it('round trips a set position with Black to move, and a root variation', () => {
    const fen = '4k3/8/8/8/8/8/4p3/K7 b - - 0 12';
    const [ch] = read(`[SetUp "1"]\n[FEN "${fen}"]\n\n12... e1=Q+ (12... e1=N {fork?} 13. Kb2) (12... Kd7) 13. Kb2 *`);
    expect(ch!.start).toBe(fen);
    expect(ch!.root.children.map((c) => c.san)).toEqual(['e1=Q+', 'e1=N', 'Kd7']);
    roundTrip(ch!);
  });

  it('round trips random trees', () => {
    let seed = 7;
    const rnd = (k: number) => (seed = (seed * 48271) % 2147483647) % k;
    for (let game = 0; game < 8; game++) {
      let ch = newChapter(id(), 'Say "hi" \\ there', game % 2 ? 'black' : 'white');
      for (let i = 0; i < 60; i++) {
        const all = leaves(ch.root);
        const base = all.length ? all[rnd(all.length)]! : [];
        const path = base.slice(0, rnd(base.length + 1));
        const c = new Chess(ch.start);
        let b = ch.root;
        for (const k of path) { b = b.children[k]!; c.move((b as (typeof ch.root.children)[number]).san); }
        const moves = c.moves({ verbose: true });
        if (!moves.length) continue;
        const m = moves[rnd(moves.length)]!;
        const next = addMove(ch, path, m.from + m.to + (m.promotion ?? ''))!;
        ch = next.chapter;
        if (rnd(4) === 0) ch = setComment(ch, next.path, `note ${i} {brace} [%cal x]\nnew line`);
        if (rnd(6) === 0) ch = toggleShape(ch, next.path, { from: 'a1', to: 'h8', color: 'yellow' });
        if (rnd(9) === 0) ch = setComment(ch, [], 'about the start');
      }
      roundTrip(ch);
    }
  });

  it('reads several games as chapters and exports them all', () => {
    const two = read('1. e4 e5 1-0\n\n1. d4 d5 *');
    expect(two.map((c) => c.root.children[0]!.san)).toEqual(['e4', 'd4']);
    expect(read(studyPgn({ id: 's', name: 'S', updated: 0, chapters: two }))).toHaveLength(2);
  });

  it('survives bad text', () => {
    expect(() => read('')).toThrow(/not a PGN/);
    expect(() => read('<img src=x onerror=alert(1)>')).toThrow();
    expect(() => read('x'.repeat(PGN_LIMIT + 1))).toThrow(/too long/);
    expect(() => read('[Variant "Crazyhouse"]\n\n1. e4 *')).toThrow(/variants/);
    expect(() => read('[FEN "nonsense"]\n\n1. e4 *')).toThrow(/illegal starting/);
    for (const text of ['1. e4 ) ) e5 ( ( 2. Nf3', '1. e4 { never closed', `1. e4 ${'('.repeat(100_000)}`, `1. e4 e5 ${'[x "'.repeat(20_000)}`])
      expect(() => parsePgn(text, id)).not.toThrow();
    expect(() => read('((((((e4')).toThrow(/not a PGN/);
    read(`1. e4 {${'[%a '.repeat(100_000)}} *`);
    const bad = parsePgn('1. e4 e5 2. Ke3 Nc6 (2. Nf3 Nc6) *', id);
    expect(bad.warnings[0]).toMatch(/Ke3/);
    expect(bad.chapters[0]!.root.children[0]!.children[0]!.san).toBe('e5');
    const html = read('[ChapterName "<b>x</b>"]\n\n1. e4 {<script>alert(1)</script>} *')[0]!;
    expect(html.name).toBe('<b>x</b>'); // kept as text, never as markup
  });

  it('limits how much it keeps', () => {
    const [ch] = read(`1. e4 {${'a'.repeat(10_000)}} ${'Nf6 Nf3 Ng8 Ng1 '.repeat(1000)}*`);
    expect(ch!.root.children[0]!.comment).toHaveLength(MAX.comment);
    expect(countNodes(ch!.root)).toBeLessThanOrEqual(MAX.ply);
  });
});

describe('study edits', () => {
  it('adds, promotes and removes branches', () => {
    let ch = chapterFromMoves(id(), 'x', 'white', START_FEN, ['e2e4', 'e7e5', 'g1f3'], { at: 1, moves: ['c7c5', 'g1f3'] });
    expect(leaves(ch.root)).toEqual([[0, 0, 0], [0, 1, 0]]);
    const up = promote(ch, [0, 1, 0]);
    expect(up.path).toEqual([0, 0, 0]);
    expect(up.chapter.root.children[0]!.children[0]!.san).toBe('c5');
    ch = removeAt(up.chapter, [0, 0]);
    expect(countNodes(ch.root)).toBe(3);
    expect(addMove(ch, [], 'e2e5')).toBeNull();
    expect(addMove(ch, [], 'e2e4')!.chapter).toBe(ch);
  });

  it('asks only for your moves, merging transpositions', () => {
    const [ch] = read('[Orientation "White"]\n\n1. d4 (1. c4 e6 2. d4) 1... d5 2. c4 *');
    expect(trainLines(ch!)).toHaveLength(2);
    expect([...positions(ch!).values()].every((p) => p.fen.split(' ')[1] === 'w')).toBe(true);
    const black = { ...ch!, side: 'black' as const };
    expect([...positions(black).values()].map((p) => p.accept)).toEqual([['d7d5'], ['e7e6']]);
  });
});

describe('study storage', () => {
  it('saves, keeps cards in step, and is in backups', async () => {
    const backend = memoryBackend();
    const store = new Store(backend);
    await store.init();
    const [ch] = read('1. e4 e5 2. Nf3 Nc6 3. Bc4 *');
    const sid = addChapters(store, { name: 'Repertoire' }, [ch!]);
    const all = [...positions(ch!).values()];
    for (const p of all) await recordPosition(store, cardId(ch!.id, p.fen), cardData(sid, ch!.id, p), null);
    expect(Object.keys(store.data.cards)).toHaveLength(3);

    await saveChapter(store, sid, removeAt(ch!, [0, 0, 0, 0, 0]));
    expect(Object.keys(store.data.cards)).toHaveLength(2);

    const again = new Store(backend);
    await again.init();
    expect(again.data.studies![sid]!.name).toBe('Repertoire');
    expect(Object.keys(again.data.cards)).toHaveLength(2);

    const { data } = readBackup(makeBackup(again.data));
    const other = new Store(memoryBackend());
    await other.init();
    await other.replace(data);
    expect(other.data.studies).toEqual(again.data.studies);

    const damaged = JSON.parse(makeBackup(again.data));
    damaged.data.studies[sid].chapters[0].start = 'junk';
    expect(() => readBackup(JSON.stringify(damaged))).toThrow(/studies/);

    await deleteStudy(store, sid);
    expect(store.data.studies).toEqual({});
    expect(store.data.cards).toEqual({});
  });
});
