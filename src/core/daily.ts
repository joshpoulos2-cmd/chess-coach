import lessons from '#lessons';
import { levelFor } from './elo';
import { applyFocus, focus } from './focus';
import { nextUnit } from './path';
import { CONTENT, roadmap, type Content, type GoalKind, type Roadmap } from './roadmap';
import { dueCards } from './srs';
import { dayKey, themeLabel, weakestThisWeek } from './stats';
import { buildCourse } from './course';
import { loadedTracks } from './tracks';
import type { AppData, Plan, PlanStep, Profile, StepKind } from './types';

export { levelFor };
export { lineKey, mastery } from './repertoire';

export function nextLesson(p: Profile, level = levelFor(p.elo.puzzle), list = lessons) {
  const open = list.filter((l) => !p.lessons[l.id]?.done);
  return open.find((l) => (p.lessons[l.id]?.step ?? 0) > 0) ?? open.find((l) => l.level >= level) ?? open[0] ?? null;
}

type NewStep = Omit<PlanStep, 'done'>;
interface Ctx { data: AppData; content: Content; map: Roadmap; now: number }

/** " For your Stage 2 lessons goal.", only while that goal is open. */
const serves = (map: Roadmap, kind: GoalKind, words: string) =>
  map.current.goals.some((g) => g.kind === kind && !g.done) ? ` For your Stage ${map.current.n} ${words} goal.` : '';

/** Today's lesson is the next stop on the Learn trail. With every stop done, it practises an opening. */
function lessonStep({ data, content, map }: Ctx): NewStep | null {
  const { next } = buildCourse(data.profile, loadedTracks(), content.openings);
  if (next) {
    const opening = next.kind === 'opening';
    return {
      kind: next.kind, target: 1, title: next.title, ref: opening ? `${next.ref}/unit` : next.ref,
      reason: `You will learn to ${next.can}.${opening ? serves(map, 'openings', 'openings') : ''}`,
    };
  }
  const weak = nextUnit(data.profile, content.openings);
  return weak && {
    kind: 'opening', target: 1, title: `Practise ${weak.opening.name}`, ref: `${weak.opening.id}/${weak.unit.n}/unit`,
    reason: `Recall "${weak.unit.title}" from memory.`,
  };
}

/** Units and opening units fill the same place in the plan. */
const isLesson = (k: StepKind) => k === 'unit' || k === 'opening';
export const sameSlot = (a: StepKind, b: StepKind) => a === b || (isLesson(a) && isLesson(b));
/** Older plans could also hold these in that place. */
const isOldLesson = (k: StepKind) => isLesson(k) || k === 'lesson' || k === 'endgame' || k === 'model';

export function buildPlan(data: AppData, now = Date.now(), content: Content = CONTENT): Plan {
  const p = data.profile;
  const minutes = p.settings.minutes;
  const size = minutes === 10 ? 0 : minutes === 20 ? 1 : 2;
  const ctx: Ctx = { data, content, map: roadmap(data, content), now };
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
  const lesson = lessonStep(ctx);
  add(lesson);
  if (size) add({ kind: 'game', target: 1, title: 'Play a game',
    reason: `Use what you practised, then review it.${serves(ctx.map, 'games', 'games')}` });
  // What your games say may sharpen the puzzles. The lesson is always the next one on the trail.
  const focused = applyFocus(steps, focus(data, content)).map((s, i) => (isLesson(steps[i]!.kind) ? steps[i]! : s));
  return { date: dayKey(now), minutes, steps: focused };
}

/**
 * A plan made earlier today is kept, but its lesson follows the trail: if you tested out or moved on
 * without doing it, it points at the new next one. Null when nothing needs changing.
 */
export function topUpPlan(data: AppData, now = Date.now(), content: Content = CONTENT): Plan | null {
  const plan = data.profile.plan;
  if (!plan || plan.date !== dayKey(now) || plan.steps.every((s) => s.done >= s.target)) return null;
  const old = plan.steps.filter((s) => isOldLesson(s.kind));
  if (old.some((s) => s.done >= s.target)) return null;
  const step = lessonStep({ data, content, map: roadmap(data, content), now });
  if (!step || (old.length === 1 && old[0]!.kind === step.kind && old[0]!.ref === step.ref)) return null;
  const rest = plan.steps.filter((s) => !isOldLesson(s.kind));
  const after = rest.reduce((at, s, i) => (s.kind === 'review' || s.kind === 'puzzles' ? i + 1 : at), 0);
  return { ...plan, steps: [...rest.slice(0, after), { ...step, done: 0 }, ...rest.slice(after)] };
}

export const planStale = (p: Profile, now = Date.now()) =>
  !p.plan || p.plan.date !== dayKey(now) || p.plan.minutes !== p.settings.minutes;

export function bumpPlan(p: Profile, kind: StepKind) {
  if (p.plan?.date !== dayKey()) return;
  const step = p.plan.steps.find((s) => sameSlot(s.kind, kind) && s.done < s.target);
  if (step) step.done++;
}

export function stepRoute(s: PlanStep): string {
  switch (s.kind) {
    case 'review': return '/review';
    case 'puzzles': return s.ref ? `/puzzles/train/${s.ref}` : '/puzzles/train';
    case 'lesson': return `/lesson/${s.ref}`;
    case 'endgame': return `/endgame/${s.ref}`;
    case 'model': return `/model/${s.ref}`;
    case 'unit': return `/drill/${s.ref}`;
    case 'opening': {
      const [o, i, mode = 'learn'] = s.ref!.split('/');
      return mode === 'unit' ? `/unit/${o}/${i}` : `/opening/${o}/${mode}/${i}`;
    }
    case 'game': return '/play';
  }
}

export const nextStep = (p: Profile) =>
  p.plan?.date === dayKey() ? (p.plan.steps.find((s) => s.done < s.target) ?? null) : null;
