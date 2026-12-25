import { describe, expect, it } from 'vitest';
import { makeBackup, readBackup } from '../src/core/backup';
import { replay, START_FEN, posKey } from '../src/core/chess';
import { Engine, type WorkerLike } from '../src/core/engine';
import { addGames, commonName, monthsAgo, readPgnFile } from '../src/core/importGames';
import { addedToday, collectMistakes, filterMistakes, ALL_MISTAKES, inOrder, NEW_A_DAY, recordMistake, sortKind, type Mistake } from '../src/core/mistakes';
import { playing, reviewQueue, waitingGames } from '../src/core/reviewQueue';
import { memoryBackend, Store } from '../src/core/store';
import { bookOf, buildTree, leavings, score, weakSpots } from '../src/core/tree';
import type { Game, GameReview } from '../src/core/types';
import openings from '../src/content/openings';

const game = (id: string, moves: string, extra: Partial<Game> = {}): Game => ({
  id, t: Number(id.replace(/\D/g, '')) || 1, source: 'bot', white: 'You', black: 'Coach', result: '0-1',
  userColor: 'white', startFen: START_FEN, moves: moves.split(' '), ...extra,
});
const fresh = async (games: Game[] = []) => {
  const store = new Store(memoryBackend());
  await store.init();
  await store.commit((tx) => games.forEach((g) => tx.game(g)));
  return store;
};

/** A worker that answers a search only when told to, or when stopped. */
function slowEngine() {
  const log: string[] = [];
  let at = '';
  const say = (l: string) => queueMicrotask(() => w.onmessage?.({ data: l }));
  const w: WorkerLike = {
    onmessage: null, onerror: null, terminate() {},
    postMessage(m) {
      if (m === 'uci') say('uciok');
      if (m === 'isready') say('readyok');
      if (m.startsWith('position')) at = m.split(' ')[2]!;
      if (m.startsWith('go')) log.push(at);
      if (m === 'stop') { log.push('stop'); say('bestmove a2a3'); }
    },
  };
  return { engine: new Engine(() => w), log, finish: () => say('bestmove a2a3') };
}
const until = async (f: () => boolean) => { for (let i = 0; i < 200 && !f(); i++) await new Promise((r) => setTimeout(r, 20)); expect(f()).toBe(true); };

describe('spare-time engine work', () => {
  it('is stopped for an ordinary job and taken up again afterwards', async () => {
    const { engine, log, finish } = slowEngine();
    const spare = engine.analyse('spare w', { background: true });
    await until(() => log.includes('spare'));
    const urgent = engine.analyse('urgent w');
    await until(() => log.includes('urgent'));
    expect(log).toEqual(['spare', 'stop', 'urgent']);
    finish();
    await urgent;
    await until(() => log.length === 4);
    expect(log[3]).toBe('spare');
    finish();
    await expect(spare).resolves.toMatchObject({ best: 'a2a3' });
  });
  it('waits while held, and can be cancelled', async () => {
    const { engine, log } = slowEngine();
    engine.hold = () => true;
    const abort = new AbortController();
    const spare = engine.analyse('spare w', { background: true, signal: abort.signal });
    await new Promise((r) => setTimeout(r, 700));
    expect(log).toEqual([]);
    abort.abort();
    await expect(spare).rejects.toThrow('Cancelled');
  });
});

const review: GameReview = { evals: [], moves: [], accuracy: { white: 50, black: 50 } };

describe('review all my games', () => {
  it('works newest first, counts, and carries on from where it paused', async () => {
    const store = await fresh([game('g1', 'e2e4 e7e5'), game('g2', 'd2d4 d7d5'), game('g3', 'c2c4 e7e5')]);
    const seen: string[] = [];
    let stop: (() => void) | null = null;
    const queue = () => reviewQueue(store, () => ({} as Engine), () => false, async () => ({}),
      async (_e, _f, moves, _b, _p, signal) => {
        seen.push(moves[0]!);
        if (seen.length === 2) await new Promise<void>((_, reject) => { stop = () => reject(new Error('stop')); signal.addEventListener('abort', () => stop!()); });
        return review;
      });
    const q = queue();
    q.start();
    await until(() => seen.length === 2);
    q.pause();
    expect(seen).toEqual(['c2c4', 'd2d4']);
    expect(store.data.profile.reviewAll).toEqual({ on: false, done: 1, total: 3 });
    const again = queue();
    again.start();
    await until(() => store.data.profile.reviewAll?.on === false);
    expect(store.data.profile.reviewAll).toEqual({ on: false, done: 3, total: 3 });
    expect(waitingGames(store.data.games)).toEqual([]);
    // Nothing joins review without you.
    expect(Object.keys(store.data.cards)).toEqual([]);
  });
  it('leaves out a game that will not review', async () => {
    const store = await fresh([game('g1', 'e2e4 e7e5'), game('g2', 'd2d4 d7d5')]);
    const q = reviewQueue(store, () => ({} as Engine), () => false, async () => ({}), async (_e, _f, moves) => {
      if (moves[0] === 'd2d4') throw new Error('no');
      return review;
    });
    q.start();
    await until(() => store.data.profile.reviewAll?.on === false);
    expect(store.data.games.g1!.review).toBeDefined();
    expect(store.data.games.g2!.review).toBeUndefined();
  });
});

const move = (uci: string, san: string, best: string, note: string, extra = {}) =>
  ({ uci, san, best, bestSan: 'x', cls: 'blunder' as const, drop: 30, accuracy: 10, note, ...extra });

describe('learn from my mistakes', () => {
  const hung = game('g5', 'd2d4 e7e5 c1h6', {
    review: {
      evals: [], accuracy: { white: 50, black: 50 },
      moves: [
        { ...move('d2d4', 'd4', 'd2d4', ''), cls: 'best' as const },
        move('e7e5', 'e5', 'd7d5', 'theirs'),
        move('c1h6', 'Bh6', 'd4e5', 'Bh6 loses material. Your bishop on h6 can be taken with Nxh6. dxe5 was better.', { kind: 'hanging' }),
      ],
    },
  });

  it('collects only your own mistakes, with their kind and pattern', () => {
    const list = collectMistakes({ g5: hung });
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ id: 'm:g5:2', kind: 'hung', theme: 'hangingPiece', phase: 'opening', speed: 'none' });
    expect(collectMistakes({ g5: { ...hung, source: 'pgn' } })).toEqual([]);
    expect(collectMistakes({ g5: { ...hung, source: 'pgn', mine: true } })).toHaveLength(1);
    expect(filterMistakes(list, { ...ALL_MISTAKES, kind: 'mate' })).toEqual([]);
    expect(filterMistakes(list, { ...ALL_MISTAKES, kind: 'hung', phase: 'opening' })).toHaveLength(1);
  });
  it('names a theme only when the pattern is known', () => {
    const at = (note: string, san = 'Qd2') => ({ uci: 'd1d2', san, best: 'g1f3', note });
    expect(sortKind(START_FEN, at('You had mate in 2 starting with Qh7.'), 'missedMate')).toEqual({ kind: 'mate', theme: 'mateIn2' });
    expect(sortKind(START_FEN, at('Qd2 allows mate in 6: x.'), 'allowedMate')).toEqual({ kind: 'allowed', theme: null });
    expect(sortKind(START_FEN, at('', 'Qxd7'), 'hung')).toEqual({ kind: 'trade', theme: null });
    expect(sortKind(START_FEN, at('Your pawn on d4 can be taken with Qxd4.'), 'hung')).toEqual({ kind: 'other', theme: null });
    expect(sortKind(START_FEN, at(''), 'fork')).toEqual({ kind: 'tactic', theme: 'fork' });
  });
  it('adds at most ten new review cards a day, only for misses', async () => {
    const store = await fresh();
    const base = collectMistakes({ g5: hung })[0]!;
    const now = Date.UTC(2026, 11, 24, 12);
    const out: string[] = [];
    for (let i = 0; i < NEW_A_DAY + 2; i++) await store.commit((tx) => { out.push(recordMistake(tx, { ...base, id: `m:g5:${i}` }, false, ['d4e5'], now)); });
    expect(out.filter((x) => x === 'added')).toHaveLength(NEW_A_DAY);
    expect(out.at(-1)).toBe('full');
    expect(addedToday(store.data.cards, now)).toBe(NEW_A_DAY);
    await store.commit((tx) => { expect(recordMistake(tx, { ...base, id: 'm:g5:90' }, true, [], now)).toBe('none'); });
    await store.commit((tx) => { expect(recordMistake(tx, { ...base, id: 'm:g5:11' }, false, ['d4e5'], now + 86_400_000)).toBe('added'); });
  });
  it('puts untried positions first, then missed, then solved', () => {
    const list = ['a', 'b', 'c'].map((id) => ({ id }) as Mistake);
    expect(inOrder(list, { a: { t: 1, ok: true }, b: { t: 2, ok: false } }).map((m) => m.id)).toEqual(['c', 'b', 'a']);
  });
  it('keeps the new fields in backups', async () => {
    const store = await fresh([{ ...hung, mine: true }]);
    await store.commit((tx) => { tx.profile.reviewAll = { on: true, done: 2, total: 9 }; tx.profile.mistakeTries = { 'm:g5:2': { t: 1, ok: true } }; });
    const { data } = readBackup(makeBackup(store.data));
    expect(data.profile.reviewAll).toEqual({ on: true, done: 2, total: 9 });
    expect(data.profile.mistakeTries).toEqual({ 'm:g5:2': { t: 1, ok: true } });
    expect(data.games.g5!.mine).toBe(true);
    expect(() => readBackup(makeBackup({ ...store.data, profile: { ...store.data.profile, reviewAll: { on: 1 } as never } }))).toThrow('review progress');
  });
});

describe('opening tree', () => {
  const games = [
    game('g1', 'e2e4 e7e5 g1f3', { result: '0-1' }),
    game('g2', 'e2e4 e7e5 g1f3', { result: '0-1' }),
    game('g3', 'g1f3 e7e5 e2e4', { result: '1/2-1/2' }),
    game('g4', 'd2d4 d7d5', { result: '1-0' }),
  ];

  it('counts moves, scores them and joins different move orders', () => {
    const tree = buildTree(games, 'white');
    const root = tree.get(posKey(START_FEN))!;
    expect(root.games).toBe(4);
    expect(root.moves.get('e2e4')).toMatchObject({ games: 2, lost: 2 });
    expect(score(root)).toBe(38);
    const same = tree.get(posKey(replay(START_FEN, ['e2e4', 'e7e5', 'g1f3']).chess.fen()))!;
    expect(same.games).toBe(3);
    expect(buildTree(games, 'black').size).toBe(0);
  });
  it('finds weak spots once for a run of the same games', () => {
    const weak = weakSpots(buildTree(games, 'white'));
    expect(weak.length).toBeGreaterThan(0);
    expect(weak.every((n) => n.games >= 3 && score(n)! < 40)).toBe(true);
    expect(new Set(weak.map((n) => [...n.ids].sort().join())).size).toBe(weak.length);
  });
  it('shows where you leave your lines', () => {
    const book = bookOf(openings.filter((o) => o.id === 'london'), 'white');
    const left = leavings(buildTree(games, 'white'), book);
    expect(left.map((l) => l.branch.san)).toContain('e4');
    expect(left.map((l) => l.branch.san)).not.toContain('d4');
  });
});

describe('importing more', () => {
  const pgn = (w: string, b: string, moves: string, n: number) =>
    `[Event "x"]\n[White "${w}"]\n[Black "${b}"]\n[Date "2026.01.${String(n).padStart(2, '0')}"]\n[Result "1-0"]\n\n${moves} 1-0\n`;
  const file = [pgn('Me', 'A', '1. e4 e5', 1), pgn('B', 'Me', '1. d4 d5', 2), pgn('C', 'D', '1. c4 c5', 3)].join('\n');

  it('works out your colour and which games are yours from your name', async () => {
    expect(commonName(file)).toBe('Me');
    const games = await readPgnFile(file, 'me', 'black');
    expect(games.map((g) => [g.userColor, !!g.mine])).toEqual([['black', false], ['black', true], ['white', true]]);
  });
  it('adds only what is new', async () => {
    const store = await fresh();
    const games = await readPgnFile(file, 'me', 'white');
    await store.commit((tx) => { expect(addGames(tx, games)).toEqual({ added: 3, had: 0, full: 0 }); });
    await store.commit((tx) => { expect(addGames(tx, games)).toEqual({ added: 0, had: 3, full: 0 }); });
  });
  it('counts months back without spilling into the next one', () => {
    expect(new Date(monthsAgo(1, Date.UTC(2026, 2, 31))).toISOString().slice(0, 10)).toBe('2026-02-28');
    expect(new Date(monthsAgo(12, Date.UTC(2026, 11, 24))).toISOString().slice(0, 10)).toBe('2025-12-24');
  });
});

it('stands still on the game screens only', () => {
  expect(['#/game', '#/friend/play'].every(playing)).toBe(true);
  expect(['#/games', '#/you', '#/friend', '#/analysis/x'].some(playing)).toBe(false);
});
