import { describe, expect, it } from 'vitest';
import { countedNote, jumpRows, stepBoss, stopTitle } from '../src/core/ladder';
import type { Stop } from '../src/core/course';
import type { Profile } from '../src/core/types';

const profile = (change: object = {}) => ({ elo: { puzzle: 800, play: 800 }, count: { puzzle: 0, play: 0 }, settings: {}, steps: {}, ...change }) as unknown as Profile;
const stop = (n: number, to: number, change: Partial<Stop> = {}) => ({
  key: `u${n}`, ref: `u${n}`, kind: 'unit', title: `Lesson ${n}`, check: `/drill/u${n}/check`, crowns: 0,
  part: { n, to, title: `Part ${n}` }, chapter: { n: 1, of: 1, title: 'C' }, lesson: { n: 1, of: 1 }, ...change,
}) as unknown as Stop;
const stops = [stop(1, 900), stop(2, 1000), stop(3, 1100)];

describe('the boss of a step', () => {
  it('is the weakest character at the rating or at most 150 above', () => {
    expect([900, 1000, 1100, 1700, 2000].map((to) => stepBoss(to)?.id))
      .toEqual(['tower-seven', 'cryptid-carl', 'professor-meltdown', 'the-librarian', 'grandmaster-paranoia']);
    expect(stepBoss(1900)).toBeUndefined();
    for (let to = 900; to <= 2100; to += 100) {
      const b = stepBoss(to);
      if (b) expect(b.elo - to).toBeGreaterThanOrEqual(0), expect(b.elo - to).toBeLessThanOrEqual(150);
    }
  });
  it('names the game stop, unless bots that swear are off', () => {
    const game = stop(2, 1000, { kind: 'game', ref: '1000', title: 'Beat a 1000 bot' });
    expect(stopTitle(profile(), game)).toBe('Boss: Cryptid Carl');
    expect(stopTitle(profile({ settings: { swear: false } }), game)).toBe('Beat a 1000 bot');
  });
  it('is said to be beaten on a win, and a passed step is said to be finished', () => {
    expect(countedNote(profile(), stops, [], 'cryptid-carl', 1)).toBeUndefined();
    expect(countedNote(profile(), stops, [1000], 'cryptid-carl', 1)).toBe("Boss beaten. That is the 1000 step's game done.");
    expect(countedNote(profile(), stops, [1000], 'cryptid-carl', 0.5)).toBe("A draw counts. That is the 1000 step's game done.");
    expect(countedNote(profile(), stops, [900, 1000], 'ravi', 1)).toBe("That is the 1000 step's game done.");
    const both = profile({ steps: { 1000: { passed: 1, game: { t: 1, id: 'g' } } } });
    expect(countedNote(both, stops, [1000], 'cryptid-carl', 1)).toBe('Boss beaten. Step 1000 finished. Next: Part 3.');
  });
});

describe('the rows of "Too easy?"', () => {
  const ids = (p: Profile) => jumpRows(p, stops[0]!, stops).map((r) => r.id);
  it('are the lesson, the step and the ladder', () => {
    expect(ids(profile())).toEqual(['lesson', 'step', 'ladder']);
    expect(jumpRows(profile(), stops[0]!, stops).map((r) => r.to)).toEqual(['/drill/u1/check', '/step/900/test', '/roadmap']);
  });
  it('offer a start nearer your level only once the puzzle rating is settled and well above', () => {
    const p = (puzzle: number, n: number) => profile({ elo: { puzzle, play: 800 }, count: { puzzle: n, play: 0 } });
    expect(ids(p(1120, 9))[0]).toBe('lesson');
    expect(ids(p(1049, 30))[0]).toBe('lesson');
    expect(jumpRows(p(1117, 10), stops[0]!, stops)[0]).toMatchObject({ id: 'near', to: '/step/1100/test', sub: 'Your puzzles are at about 1120. Take the 1100 test' });
    expect(jumpRows(p(1060, 10), stops[0]!, stops)[0]).toMatchObject({ to: '/step/1000/test' });
  });
});
