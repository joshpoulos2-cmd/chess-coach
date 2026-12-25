import { heldPuzzle } from './rating';
import type { Content } from './roadmap';
import { activeDay, dayKey } from './stats';
import type { AppData, DayStat } from './types';
import { yours } from './yours';

/** A quiet list of what has been reached and what comes next. Read from the data, nothing extra is stored. */
export interface Milestone { id: string; done: string | null; next: string | null }

export function longestStreak(days: Record<string, DayStat>): number {
  let best = 0;
  let run = 0;
  let last = '';
  for (const key of Object.keys(days).filter((k) => activeDay(days[k])).sort()) {
    const d = new Date(`${last}T12:00:00`);
    d.setDate(d.getDate() + 1);
    run = last && dayKey(d.getTime()) === key ? run + 1 : 1;
    best = Math.max(best, run);
    last = key;
  }
  return best;
}

function ladder(id: string, value: number, steps: number[], done: (n: number) => string, next: (n: number) => string): Milestone {
  const reached = steps.filter((n) => value >= n).at(-1);
  const ahead = steps.find((n) => value < n);
  return { id, done: reached === undefined ? null : done(reached), next: ahead === undefined ? null : next(ahead) };
}

export function milestones(data: AppData, content: Content): Milestone[] {
  const p = data.profile;
  const solved = data.log.filter((e) => e.k === 'puzzle' && e.ok && e.mode !== 'review');
  const games = Object.values(data.games);
  const beaten = games.filter((g) => g.source === 'bot' && g.rated && g.botElo && g.result === (g.userColor === 'white' ? '1-0' : '0-1'));
  const count = (one: string, many: string) => (n: number) => `${n} ${n === 1 ? one : many}`;
  return [
    ladder('solved', solved.length, [10, 50, 100, 250, 500, 1000, 2500, 5000], count('puzzle solved', 'puzzles solved'), count('puzzle solved', 'puzzles solved')),
    ladder('elo', heldPuzzle(p), [900, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1800, 2000],
      (n) => `Puzzle Elo ${n} or more`, (n) => `Puzzle Elo ${n}`),
    ladder('streak', longestStreak(p.days), [3, 7, 14, 30, 100, 365], (n) => `${n} days in a row`, (n) => `${n} days in a row`),
    ladder('beaten', Math.max(0, ...beaten.map((g) => g.botElo!)), [600, 800, 1000, 1100, 1200, 1300, 1400, 1500, 1700, 2000],
      (n) => `Won a rated game against ${n} or more`, (n) => `Win a rated game against ${n}`),
    ladder('reviewed', games.filter((g) => g.review && yours(g)).length, [1, 10, 25, 50, 100, 250], count('game reviewed', 'games reviewed'), count('game reviewed', 'games reviewed')),
    ladder('lessons', content.lessons.filter((l) => p.lessons[l.id]?.done).length, [1, 5, 10, 20, 30, content.lessons.length],
      count('lesson finished', 'lessons finished'), count('lesson finished', 'lessons finished')),
    ladder('lines', Object.values(p.lines).filter((l) => l.learned).length, [1, 5, 10, 25, 50], count('opening line learned', 'opening lines learned'), count('opening line learned', 'opening lines learned')),
    ladder('endgames', content.endgames.filter((e) => p.endgames[e.id]?.passed).length, [1, 5, 10, content.endgames.length],
      count('endgame passed', 'endgames passed'), count('endgame passed', 'endgames passed')),
  ];
}
