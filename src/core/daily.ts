import lessons from '#lessons';
import openings from '#openings';
import { dueCards } from './srs';
import { dayKey, themeLabel, weakestThisWeek } from './stats';
import type { AppData, Plan, PlanStep, Profile, StepKind } from './types';

export const levelFor = (elo: number) => (elo < 900 ? 1 : elo < 1200 ? 2 : elo < 1500 ? 3 : elo < 1800 ? 4 : 5);

export function nextLesson(p: Profile) {
  const open = lessons.filter((l) => !p.lessons[l.id]?.done);
  const level = levelFor(p.elo.puzzle);
  return open.find((l) => (p.lessons[l.id]?.step ?? 0) > 0) ?? open.find((l) => l.level >= level) ?? open[0] ?? null;
}

export const lineKey = (openingId: string, index: number) => `${openingId}/${index}`;
export const mastery = (p: Profile, openingId: string, index: number) =>
  Math.min(1, (p.lines[lineKey(openingId, index)]?.streak ?? 0) / 3);

export function nextLine(p: Profile) {
  const level = levelFor(p.elo.puzzle);
  const mine = openings.filter((o) => p.repertoire.includes(o.id));
  const rest = openings.filter((o) => !p.repertoire.includes(o.id)).sort((a, b) =>
    Math.abs(a.level - level) - Math.abs(b.level - level));
  for (const o of [...mine, ...rest]) {
    const i = o.lines.findIndex((_, j) => !p.lines[lineKey(o.id, j)]?.learned);
    if (i >= 0) return { opening: o, index: i };
  }
  return null;
}

export function buildPlan(data: AppData, now = Date.now()): Plan {
  const p = data.profile;
  const minutes = p.settings.minutes;
  const size = minutes === 10 ? 0 : minutes === 20 ? 1 : 2;
  const steps: PlanStep[] = [];
  const add = (kind: StepKind, target: number, title: string, reason: string, ref?: string) =>
    steps.push({ kind, target, done: 0, title, reason, ref });

  const due = dueCards(data.cards, now).length;
  if (due) {
    const n = Math.min(due, [8, 15, 25][size]!);
    add('review', n, `Review ${n} ${n === 1 ? 'position' : 'positions'}`, 'You got these wrong or learned them before. Now is when they stick.');
  }
  const weak = weakestThisWeek(data.log, now);
  const count = [6, 10, 15][size]!;
  add('puzzles', count, `Solve ${count} puzzles`,
    weak ? `${themeLabel(weak.theme)} are your weakest theme: ${weak.pct}% this week.`
      : 'Tactics decide most games. Aimed just below your level.');

  const lesson = nextLesson(p);
  const line = nextLine(p);
  const addLesson = () => lesson && add('lesson', 1, lesson.title, `Next lesson for your level, about ${lesson.mins} minutes.`, lesson.id);
  const addLine = () => line && add('opening', 1, line.opening.name, `Learn the line "${line.opening.lines[line.index]!.name}".`, `${line.opening.id}/${line.index}`);
  if (lesson) addLesson(); else addLine();
  if (size === 2 && lesson) addLine();
  if (size >= 1) add('game', 1, 'Play a game', 'Use what you practised. Review it afterwards.');
  if (steps.length < 3 && !steps.some((s) => s.kind === 'opening')) addLine();
  return { date: dayKey(now), minutes, steps };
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
    case 'opening': { const [o, i] = s.ref!.split('/'); return `/opening/${o}/learn/${i}`; }
    case 'game': return '/play';
  }
}

export const nextStep = (p: Profile) =>
  p.plan?.date === dayKey() ? (p.plan.steps.find((s) => s.done < s.target) ?? null) : null;
