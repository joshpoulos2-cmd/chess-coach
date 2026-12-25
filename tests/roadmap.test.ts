import { describe, expect, it } from 'vitest';
import type { Endgame } from '#endgames';
import type { ModelGame } from '#games';
import type { Lesson } from '#lessons';
import type { Opening } from '#openings';
import { readBackup } from '../src/core/backup';
import { buildPlan, stepRoute, topUpPlan } from '../src/core/daily';
import { openingTask, openingVs, recommend } from '../src/core/repertoire';
import { roadmap, STAGES, type Content } from '../src/core/roadmap';
import { emptyData, memoryBackend, Store } from '../src/core/store';
import { dayKey } from '../src/core/stats';
import type { AppData } from '../src/core/types';

const op = (id: string, side: 'white' | 'black', level: number, first: string, lines = 2): Opening => ({
  id, name: id, side, level, tag: '', blurb: '', plans: [],
  lines: Array.from({ length: lines }, (_, i) => ({ name: `${id} ${i}`, pgn: `1. ${first} {x} e5` })),
});
const lesson = (id: string, level: number): Lesson => ({ id, level, title: id, mins: 5, steps: [] });
const endgame = (id: string, level: number): Endgame => ({ id, level, title: id, idea: '', tip: '', fen: '', goal: 'win', maxMoves: 20 });
const model = (id: string, level: number): ModelGame =>
  ({ id, level, title: id, white: 'A', black: 'B', year: 1900, result: '1-0', side: 'white', idea: '', lessons: [], pgn: '1. e4' });
const content: Content = {
  endgames: [endgame('end1', 1), endgame('end2', 2)],
  games: [model('g1', 1), model('g2', 2)],
  lessons: [lesson('a', 1), lesson('b', 1), lesson('c', 2)],
  openings: [op('w1', 'white', 1, 'e4'), op('w3', 'white', 3, 'd4'), op('vsE4', 'black', 1, 'e4'), op('vsD4', 'black', 2, 'd4')],
};

const at = (elo: number, start?: number): AppData => {
  const d = emptyData();
  d.profile.onboarded = true;
  d.profile.elo.puzzle = elo;
  d.profile.roadmapStart = start;
  return d;
};
const learn = (d: AppData, key: string, streak = 0, last?: number) => { d.profile.lines[key] = { learned: true, streak, last }; };

describe('roadmap', () => {
  it('starts where placement put you and marks earlier stages skipped', () => {
    const map = roadmap(at(1000, 2), content);
    expect(map.current.n).toBe(2);
    expect(map.stages.map((s) => s.status)).toEqual(['skipped', 'current', 'ahead', 'ahead', 'ahead']);
    for (const s of map.stages) {
      expect(s.goals.length).toBeGreaterThanOrEqual(4);
      expect(s.goals.length).toBeLessThanOrEqual(6);
      expect(s.progress).toBeCloseTo(s.goals.reduce((a, g) => a + g.progress, 0) / s.goals.length);
    }
    expect(map.next).not.toBeNull();
  });
  it('moves on when every goal of a stage is met', () => {
    const d = at(900, 1);
    d.profile.lessons = { a: { step: 0, done: true }, b: { step: 0, done: true } };
    for (const t of STAGES[0]!.themes) d.profile.themes[t] = { elo: 750, n: 10, ok: 8 };
    learn(d, 'w1/0');
    learn(d, 'vsE4/0');
    d.profile.endgames.end1 = { passed: true, best: 9, tries: 1 };
    d.profile.models.g1 = { done: true, found: 1, asked: 2 };
    for (let i = 0; i < 3; i++)
      d.games[i] = { id: `${i}`, t: i, source: 'bot', white: '', black: '', result: '1-0', userColor: 'white', startFen: '', moves: [], review: { evals: [], moves: [], accuracy: { white: 0, black: 0 } } };
    const map = roadmap(d, content);
    expect(map.stages[0]!.status).toBe('done');
    expect(map.current.n).toBe(2);
  });
  it('needs both tries and rating for a theme', () => {
    const d = at(800, 1);
    for (const t of STAGES[0]!.themes) d.profile.themes[t] = { elo: 2000, n: 9, ok: 9 };
    const goal = roadmap(d, content).current.goals.find((g) => g.kind === 'themes')!;
    expect(goal.done).toBe(false);
    expect(goal.progress).toBeLessThan(1);
    expect(goal.route).toMatch(/^\/puzzles\/train\//);
  });
  it('counts repertoire and mastery for openings', () => {
    const d = at(1300, 3);
    d.profile.repertoire = ['w1', 'vsE4', 'vsD4'];
    for (const k of ['w1/0', 'vsE4/0', 'vsD4/0']) learn(d, k, 3);
    const map = roadmap(d, content);
    expect(map.stages[1]!.goals.find((g) => g.kind === 'openings')!.done).toBe(true);
    expect(map.stages[2]!.goals.find((g) => g.kind === 'openings')!.done).toBe(true);
    expect(map.stages[3]!.goals.find((g) => g.kind === 'openings')!.progress).toBeCloseTo(0.5);
  });
});

describe('opening choice', () => {
  it('reads the reply from the first line when content has no tag', () => {
    expect(openingVs(op('x', 'black', 1, 'd4'))).toBe('d4');
    expect(openingVs(op('x', 'black', 1, 'c4'))).toBe('other');
    expect(openingVs({ ...op('x', 'black', 1, 'c4'), vs: 'e4' })).toBe('e4');
    expect(recommend(content.openings, 3, (o) => o.side === 'white')!.id).toBe('w3');
  });
  it('alternates colours with no repertoire', () => {
    const d = at(700, 1);
    const first = openingTask(d.profile, content.openings, 1, 1)!;
    expect([first.opening.id, first.mode]).toEqual(['w1', 'learn']);
    learn(d, 'w1/0');
    expect(openingTask(d.profile, content.openings, 1, 1)!.opening.id).toBe('vsE4');
  });
  it('fills a repertoire gap, then deepens, then practises the weakest', () => {
    const d = at(1000, 2);
    d.profile.repertoire = ['w1', 'vsE4'];
    learn(d, 'w1/0', 1);
    learn(d, 'vsE4/0', 1);
    expect(openingTask(d.profile, content.openings, 2, 2)!).toMatchObject({ need: 'd4', opening: { id: 'vsD4' } });
    d.profile.repertoire.push('vsD4');
    learn(d, 'vsD4/0', 1);
    expect(openingTask(d.profile, content.openings, 2, 2)!).toMatchObject({ mode: 'learn', opening: { id: 'w1' }, index: 1 });
    for (const k of ['w1/0', 'w1/1', 'vsE4/0', 'vsE4/1', 'vsD4/0', 'vsD4/1']) learn(d, k, 2, 100);
    learn(d, 'vsE4/1', 2, 5);
    expect(openingTask(d.profile, content.openings, 2, 2)!).toMatchObject({ mode: 'practise', opening: { id: 'vsE4' }, index: 1 });
  });
});

describe('recall before new lines', () => {
  it('practises a line learned earlier and not yet recalled', () => {
    const d = at(700, 1);
    d.profile.repertoire = ['w1'];
    const now = Date.UTC(2026, 0, 10, 12);
    learn(d, 'w1/0', 0, now);
    d.profile.repertoire.push('vsE4');
    learn(d, 'vsE4/0', 1, now);
    expect(openingTask(d.profile, content.openings, 1, 1, now)!.mode).toBe('learn');
    expect(openingTask(d.profile, content.openings, 1, 1, now + 86_400_000)!)
      .toMatchObject({ mode: 'practise', opening: { id: 'w1' }, index: 0 });
  });
  it('suggests an answer to other first moves from Stage 3 without requiring it', () => {
    const list = [...content.openings, { ...op('vsC4', 'black', 3, 'c4'), vs: 'other' as const }];
    const d = at(1300, 3);
    d.profile.repertoire = ['w1', 'vsE4', 'vsD4'];
    for (const k of ['w1/0', 'vsE4/0', 'vsD4/0']) learn(d, k, 3);
    expect(openingTask(d.profile, list, 3, 3)!).toMatchObject({ need: 'other', opening: { id: 'vsC4' } });
    expect(openingTask(d.profile, list, 2, 2)!.need).toBeUndefined();
    expect(roadmap(d, { ...content, openings: list }).stages[2]!.goals.find((g) => g.kind === 'openings')!.done).toBe(true);
  });
});

describe('daily plan', () => {
  it('has an opening step at every length', () => {
    for (const minutes of [10, 20, 30] as const) {
      const d = at(800, 1);
      d.profile.settings.minutes = minutes;
      const kinds = buildPlan(d, Date.now(), content).steps.map((s) => s.kind);
      expect(kinds).toContain('opening');
      expect(kinds.length).toBe(minutes === 10 ? 2 : minutes === 20 ? 3 : 4);
    }
  });
  it('starts a new player with the lesson, not the game', () => {
    const d = at(800, 1);
    for (const day of [1, 2]) expect(buildPlan(d, Date.UTC(2026, 0, day, 12), content).steps.at(-1)!.kind).toBe('lesson');
  });
  it('rotates the learning slot through lessons, endgames and model games', () => {
    const d = at(800, 1);
    d.profile.settings.minutes = 30;
    d.profile.lessons.a = { step: 0, done: true };
    const kinds = [0, 1, 2].map((i) => buildPlan(d, Date.UTC(2026, 0, 1 + i, 12), content).steps.at(-2)!.kind);
    expect([...kinds].sort()).toEqual(['endgame', 'lesson', 'model']);
  });
  it('alternates learning and a game at 20 minutes', () => {
    const d = at(800, 1);
    d.profile.plan = { date: '2000-01-01', minutes: 20, steps: [] };
    const kinds = [0, 1].map((i) => buildPlan(d, Date.UTC(2026, 0, 1 + i, 12), content).steps.at(-1)!.kind);
    expect(kinds.filter((k) => k === 'game')).toHaveLength(1);
  });
  it('adds only the missing opening step to an unfinished plan of today', () => {
    const d = at(800, 1);
    const old = { kind: 'puzzles' as const, target: 10, done: 4, title: 't', reason: 'r' };
    d.profile.plan = { date: dayKey(), minutes: 20, steps: [old, { ...old, kind: 'game', target: 1, done: 0 }] };
    const plan = topUpPlan(d, Date.now(), content)!;
    expect(plan.steps.map((s) => s.kind)).toEqual(['puzzles', 'opening', 'game']);
    expect(plan.steps[0]).toBe(old);
    d.profile.plan = plan;
    expect(topUpPlan(d, Date.now(), content)).toBeNull();
    d.profile.plan = { ...plan, steps: [{ ...old, done: 10 }] };
    expect(topUpPlan(d, Date.now(), content)).toBeNull();
  });
  it('routes learn and practise steps', () => {
    const step = { kind: 'opening' as const, target: 1, done: 0, title: '', reason: '' };
    expect(stepRoute({ ...step, ref: 'italian/1' })).toBe('/opening/italian/learn/1');
    expect(stepRoute({ ...step, ref: 'italian/1/practise' })).toBe('/opening/italian/practise/1');
  });
});

describe('version 1 data', () => {
  // As written by the released app: no roadmapStart, no line timestamps.
  const profile = {
    onboarded: true, created: 1, experience: 'casual', elo: { puzzle: 1234, play: 1100 }, count: { puzzle: 40, play: 2 },
    themes: { fork: { elo: 1200, n: 12, ok: 8 } },
    settings: { minutes: 20, board: 'moss', sound: true, haptics: true, coords: true, theme: 'dark', coach: null },
    days: {}, lessons: { a: { step: 2, done: true } }, lines: { 'italian/0': { learned: true, streak: 2 } },
    repertoire: ['italian'], rushBest: 7,
    plan: { date: dayKey(), minutes: 20, steps: [{ kind: 'puzzles', target: 10, done: 3, title: 't', reason: 'r' }] },
    pending: null, lastBackup: 0, installDismissed: true,
  };
  const file = JSON.stringify({ app: 'chess-coach', schema: 1, exportedAt: 1, data: { profile, log: [], cards: {}, games: {}, current: null } });

  it('loads a backup and places it on the roadmap once', async () => {
    const { data } = readBackup(file);
    const seeded = { elo: 1100, n: 0 };
    expect(data.profile).toEqual({
      ...profile, endgames: {}, models: {}, roadmapStart: 3, puzzleRd: 350, offerReset: true, ratingsVersion: 10,
      settings: {
        ...profile.settings, time: 'none', board: 'wood', pieces: 'wood', look: 2, bot: '', readAloud: false,
        aids: { bar: false, suggest: false, threats: false, feedback: false },
        studyAids: { bar: true, suggest: true, threats: true, feedback: true },
      }, tc: { bullet: seeded, blitz: seeded, rapid: seeded },
    });
    const store = new Store(memoryBackend());
    await store.init();
    await store.replace(data);
    expect(roadmap(store.data).current.n).toBe(3);
    expect(topUpPlan(store.data)!.steps.map((s) => s.kind)).toEqual(['puzzles', 'opening']);
    expect(buildPlan(store.data).steps.some((s) => s.kind === 'opening')).toBe(true);
    await store.commit((tx) => { tx.profile.elo.puzzle = 1600; });
    expect(store.data.profile.roadmapStart).toBe(3);
  });
});
