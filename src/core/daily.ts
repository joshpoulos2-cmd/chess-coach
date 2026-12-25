import lessons from '#lessons';
import { levelFor } from './elo';
import { openingTask } from './repertoire';
import { CONTENT, roadmap, type Content, type GoalKind, type Roadmap } from './roadmap';
import { dueCards } from './srs';
import { dayKey, themeLabel, weakestThisWeek } from './stats';
import type { AppData, Plan, PlanStep, Profile, StepKind } from './types';

export { levelFor };
export { lineKey, mastery } from './repertoire';

export function nextLesson(p: Profile, level = levelFor(p.elo.puzzle), list = lessons) {
  const open = list.filter((l) => !p.lessons[l.id]?.done);
  return open.find((l) => (p.lessons[l.id]?.step ?? 0) > 0) ?? open.find((l) => l.level >= level) ?? open[0] ?? null;
}

type NewStep = Omit<PlanStep, 'done'>;
interface Ctx { data: AppData; content: Content; map: Roadmap }

/** " For your Stage 2 lessons goal.", only while that goal is open. */
const serves = (map: Roadmap, kind: GoalKind, words: string) =>
  map.current.goals.some((g) => g.kind === kind && !g.done) ? ` For your Stage ${map.current.n} ${words} goal.` : '';

function openingStep({ data, content, map }: Ctx): NewStep | null {
  const task = openingTask(data.profile, content.openings, map.current.n, levelFor(data.profile.elo.puzzle));
  if (!task) return null;
  const line = task.opening.lines[task.index]!.name;
  const learning = task.mode === 'learn';
  const why = serves(map, 'openings', 'openings');
  return {
    kind: 'opening', target: 1,
    title: learning ? task.opening.name : `Practise ${task.opening.name}`,
    reason: `${learning ? `Learn the line "${line}".` : `Play "${line}" from memory.`}${why}`,
    ref: `${task.opening.id}/${task.index}${learning ? '' : '/practise'}`,
  };
}

/** Things the learning slot can hold. It rotates by date among those with something to offer. */
const LEARN_SLOT: ((c: Ctx) => NewStep | null)[] = [
  ({ data, content, map }) => {
    const l = nextLesson(data.profile, map.current.n, content.lessons);
    if (!l) return null;
    const why = l.level === map.current.n ? serves(map, 'lessons', 'lessons') : '';
    return { kind: 'lesson', target: 1, title: l.title, ref: l.id, reason: `Next lesson for you, about ${l.mins} minutes.${why}` };
  },
];

const dayNumber = (t: number) => {
  const d = new Date(t);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
};

export function buildPlan(data: AppData, now = Date.now(), content: Content = CONTENT): Plan {
  const p = data.profile;
  const minutes = p.settings.minutes;
  const size = minutes === 10 ? 0 : minutes === 20 ? 1 : 2;
  const ctx: Ctx = { data, content, map: roadmap(data, content) };
  const steps: PlanStep[] = [];
  const add = (s: NewStep | null) => { if (s) steps.push({ ...s, done: 0 }); };

  const due = dueCards(data.cards, now).length;
  if (due) {
    const n = Math.min(due, [8, 15, 25][size]!);
    add({ kind: 'review', target: n, title: `Review ${n} ${n === 1 ? 'position' : 'positions'}`,
      reason: 'You got these wrong or learned them before. Now is when they stick.' });
  }

  const weak = weakestThisWeek(data.log, now);
  const count = [5, 8, 12][size]!;
  add({ kind: 'puzzles', target: count, title: `Solve ${count} puzzles`,
    reason: (weak ? `${themeLabel(weak.theme)} are your weakest theme: ${weak.pct}% this week.`
      : 'Tactics decide most games. Aimed just below your level.')
      + (serves(ctx.map, 'themes', 'theme') || serves(ctx.map, 'elo', 'puzzle Elo')) });
  add(openingStep(ctx));

  const day = dayNumber(now);
  const offers = size ? LEARN_SLOT.flatMap((f) => f(ctx) ?? []) : [];
  const learn = offers[(size === 1 ? Math.floor(day / 2) : day) % (offers.length || 1)] ?? null;
  const game: NewStep = { kind: 'game', target: 1, title: 'Play a game',
    reason: `Use what you practised, then review it.${serves(ctx.map, 'games', 'games')}` };
  if (size === 1) add(day % 2 === 0 && learn ? learn : game);
  if (size === 2) { add(learn); add(game); }
  return { date: dayKey(now), minutes, steps };
}

/** A plan made earlier today is kept. An unfinished one without an opening step gets one. */
export function topUpPlan(data: AppData, now = Date.now(), content: Content = CONTENT): Plan | null {
  const plan = data.profile.plan;
  if (!plan || plan.date !== dayKey(now) || plan.steps.some((s) => s.kind === 'opening')) return null;
  if (plan.steps.every((s) => s.done >= s.target)) return null;
  const step = openingStep({ data, content, map: roadmap(data, content) });
  if (!step) return null;
  const after = plan.steps.reduce((at, s, i) => (s.kind === 'review' || s.kind === 'puzzles' ? i + 1 : at), 0);
  return { ...plan, steps: [...plan.steps.slice(0, after), { ...step, done: 0 }, ...plan.steps.slice(after)] };
}

export const planStale = (p: Profile, now = Date.now()) =>
  !p.plan || p.plan.date !== dayKey(now) || p.plan.minutes !== p.settings.minutes;

export function bumpPlan(p: Profile, kind: StepKind) {
  if (p.plan?.date !== dayKey()) return;
  const step = p.plan.steps.find((s) => s.kind === kind && s.done < s.target);
  if (step) step.done++;
}

export function stepRoute(s: PlanStep): string {
  switch (s.kind) {
    case 'review': return '/review';
    case 'puzzles': return '/puzzles/train';
    case 'lesson': return `/lesson/${s.ref}`;
    case 'opening': { const [o, i, mode = 'learn'] = s.ref!.split('/'); return `/opening/${o}/${mode}/${i}`; }
    case 'game': return '/play';
  }
}

export const nextStep = (p: Profile) =>
  p.plan?.date === dayKey() ? (p.plan.steps.find((s) => s.done < s.target) ?? null) : null;
