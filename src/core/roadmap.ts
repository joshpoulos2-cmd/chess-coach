import endgames, { type Endgame } from '#endgames';
import { heldPuzzle } from './rating';
import games, { type ModelGame } from '#games';
import lessons, { type Lesson } from '#lessons';
import openings, { type Opening } from '#openings';
import { levelFor } from './elo';
import { fits, learnedAny, lineKey, mastery, openingTask, SLOT_WORDS, unmetSlots, stageSlots, type OpeningTask } from './repertoire';
import { themeLabel } from './stats';
import type { AppData, Profile } from './types';
import { yours } from './yours';

export interface Content { lessons: Lesson[]; openings: Opening[]; endgames: Endgame[]; games: ModelGame[] }
export const CONTENT: Content = { lessons, openings, endgames, games };

/** The next endgame or model game: this level first, then harder, then whatever is left. */
export const nextAt = <T extends { level: number }>(open: T[], level: number): T | null =>
  open.find((x) => x.level === level) ?? open.find((x) => x.level > level) ?? open[0] ?? null;

export interface StageDef { n: number; name: string; floor: number; top: number; blurb: string; themes: string[]; games: number }

export const STAGES: StageDef[] = [
  { n: 1, name: 'Foundations', floor: 600, top: 900, games: 3, themes: ['mateIn1', 'hangingPiece', 'backRankMate'],
    blurb: 'You stop giving pieces away and start spotting mates in one.' },
  { n: 2, name: 'Tactics', floor: 900, top: 1200, games: 5, themes: ['fork', 'pin', 'mateIn2'],
    blurb: 'You start winning material on purpose instead of waiting for gifts.' },
  { n: 3, name: 'Planning', floor: 1200, top: 1500, games: 10, themes: ['discoveredAttack', 'deflection', 'skewer'],
    blurb: 'You choose moves with a plan and reach openings you understand.' },
  { n: 4, name: 'Calculation', floor: 1500, top: 1800, games: 15, themes: ['sacrifice', 'intermezzo', 'defensiveMove'],
    blurb: 'You calculate further and give up material only when it works.' },
  { n: 5, name: 'Mastery', floor: 1800, top: 2100, games: 20, themes: ['quietMove', 'zugzwang', 'interference'],
    blurb: 'You find quiet moves and turn small edges into wins.' },
];

export type GoalKind = 'lessons' | 'elo' | 'themes' | 'openings' | 'games' | 'practice';
export interface Goal {
  kind: GoalKind;
  title: string;
  detail: string;
  /** 0 to 1; exactly 1 only when the goal is met. */
  progress: number;
  done: boolean;
  route: string;
  /** The next thing to do for it, in plain words, and why. */
  next: string;
  reason: string;
}

interface Ctx { data: AppData; content: Content; stage: StageDef }
/** One goal per provider. New kinds of goal are added to the list below. */
type Provider = (c: Ctx) => Goal | null;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const goal = (g: Omit<Goal, 'done'>): Goal => ({ ...g, done: g.progress >= 1 });
const lower = (theme: string) => themeLabel(theme).toLowerCase();

export const openingRoute = (t: OpeningTask) => `/opening/${t.opening.id}/${t.mode}/${t.index}`;

const lessonGoal: Provider = ({ data, content, stage }) => {
  // Extras are there to browse; only the core lessons make up a stage.
  const all = content.lessons.filter((l) => l.level === stage.n && !l.extra);
  if (!all.length) return null;
  const open = all.filter((l) => !data.profile.lessons[l.id]?.done);
  const next = open.find((l) => (data.profile.lessons[l.id]?.step ?? 0) > 0) ?? open[0];
  return goal({
    kind: 'lessons', title: `Finish the core ${stage.name} lessons`, detail: `${all.length - open.length} of ${all.length} done`,
    progress: (all.length - open.length) / all.length,
    route: next ? `/lesson/${next.id}` : '/learn/lessons',
    next: next ? `Take the short lesson "${next.title}"` : 'Lessons done',
    reason: `${open.length} ${stage.name} ${open.length === 1 ? 'lesson' : 'lessons'} left. They teach what the puzzles test.`,
  });
};

const eloGoal: Provider = ({ data, stage }) => {
  const elo = data.profile.elo.puzzle;
  // Setting your ratings lower does not take a finished stage away.
  const before = elo < stage.top && heldPuzzle(data.profile) >= stage.top;
  return goal({
    kind: 'elo', title: `Reach ${stage.top} puzzle Elo`, detail: before ? 'Reached before you set your rating' : `You are at ${elo}`,
    progress: before ? 1 : clamp((elo - stage.floor) / (stage.top - stage.floor)), route: '/puzzles/train',
    next: 'Solve new puzzles', reason: `${Math.max(0, stage.top - elo)} Elo to go. Only new mixed puzzles move your rating.`,
  });
};

export const THEME_TRIES = 10;
const themeGoal: Provider = ({ data, stage }) => {
  const need = stage.floor + 150;
  const all = stage.themes.map((name) => {
    const s = data.profile.themes[name];
    const n = s?.n ?? 0;
    const elo = s?.elo ?? data.profile.elo.puzzle;
    const done = (n >= THEME_TRIES && elo >= need)
      || !!data.profile.resets?.some((r) => (r.themes[name]?.n ?? 0) >= THEME_TRIES && r.themes[name]!.elo >= need);
    const progress = done ? 1 : (Math.min(1, n / THEME_TRIES) + (n ? clamp((elo - stage.floor) / 150) : 0)) / 2;
    return { name, n, elo, done, progress };
  });
  const open = all.filter((t) => !t.done).sort((a, b) => a.progress - b.progress)[0];
  const ready = all.filter((t) => t.done).length;
  const names = stage.themes.map(lower);
  const state = open
    ? open.n < THEME_TRIES ? `${themeLabel(open.name)}: ${open.n} of ${THEME_TRIES} tries`
      : `${themeLabel(open.name)}: Elo ${open.elo} of ${need}`
    : '';
  return goal({
    kind: 'themes', title: `Get strong at ${names.slice(0, -1).join(', ')} and ${names.at(-1)}`,
    detail: `${ready} of ${all.length} ready${open ? `. ${state}` : ''}`,
    progress: all.reduce((s, t) => s + t.progress, 0) / all.length,
    route: `/puzzles/train/${open?.name ?? stage.themes[0]}`,
    next: open ? `Practise ${lower(open.name)}` : 'Themes done',
    reason: open ? `Each needs Elo ${need} after ${THEME_TRIES} tries. ${state}.` : '',
  });
};

const openingGoal: Provider = ({ data, content, stage }) => {
  const p = data.profile;
  const unmet = unmetSlots(p, content.openings, stage.n);
  // Past Stage 2, once every gap is covered, mastering a learned line comes before learning another.
  const unfinished = stage.n > 2 && !unmet.length
    ? content.openings
      .flatMap((o) => o.lines.map((_, i) => ({ o, i, m: mastery(p, o.id, i) })))
      .filter(({ o, i, m }) => m < 1 && p.lines[lineKey(o.id, i)]?.learned)
      .sort((x, y) => Number(p.repertoire.includes(y.o.id)) - Number(p.repertoire.includes(x.o.id)) || y.m - x.m)[0]
    : undefined;
  const task: OpeningTask | null = unfinished
    ? { opening: unfinished.o, index: unfinished.i, mode: 'practise' }
    : openingTask(p, content.openings, stage.n, levelFor(p.elo.puzzle));
  const route = task ? openingRoute(task) : '/learn/openings';
  const doTask = task
    ? `${task.mode === 'learn' ? 'Learn' : 'Practise'} the ${task.opening.name}`
    : 'Choose an opening';
  const base = { kind: 'openings' as const, route, next: doTask };

  if (stage.n <= 2) {
    const slots = stageSlots(stage.n);
    // Stage 2 wants the line learned and the opening saved: suggest saving when only that is missing.
    const toSave = stage.n === 2
      ? content.openings.find((o) => unmet.some((s) => fits(o, s)) && !p.repertoire.includes(o.id) && learnedAny(p, o))
      : undefined;
    return goal({
      ...base, ...(toSave ? { route: `/opening/${toSave.id}`, next: `Add the ${toSave.name} to My openings` } : {}),
      title: stage.n === 1 ? 'Learn a line as White and as Black' : 'Build My openings: White, against e4, against d4',
      detail: unmet.length ? `Still needed: ${unmet.map((s) => SLOT_WORDS[s]).join(', ')}` : 'All covered',
      progress: (slots.length - unmet.length) / slots.length,
      reason: stage.n === 1 ? 'So you reach a middlegame you know.' : 'An answer ready for every first move.',
    });
  }

  // Mastered lines, with partial credit for clean runs on the way.
  const lines = content.openings.flatMap((o) => o.lines.map((_, i) => ({ o, i, m: mastery(p, o.id, i) })));
  let parts: number[];
  let title: string;
  if (stage.n === 3) {
    parts = stageSlots(3).map((s) => Math.max(0, ...lines
      .filter(({ o, i }) => fits(o, s) && p.repertoire.includes(o.id) && p.lines[lineKey(o.id, i)]?.learned)
      .map((l) => l.m)));
    title = 'Master a line for White, against e4 and against d4';
  } else {
    const want = stage.n === 4 ? 6 : 10;
    const best = lines.map((l) => l.m).sort((a, b) => b - a).slice(0, want);
    parts = Array.from({ length: want }, (_, i) => best[i] ?? 0);
    title = `Master ${want} opening lines`;
  }
  return goal({
    ...base, title, detail: `${parts.filter((m) => m >= 1).length} of ${parts.length} mastered`,
    progress: parts.reduce((s, m) => s + m, 0) / parts.length,
    reason: 'Three clean runs from memory master a line.',
  });
};

const gameGoal: Provider = ({ data, stage }) => {
  const games = Object.values(data.games).filter(yours);
  const reviewed = games.filter((g) => g.review).length;
  const waiting = games.filter((g) => !g.review).sort((a, b) => b.t - a.t)[0];
  return goal({
    kind: 'games', title: `Review ${stage.games} of your games`,
    detail: `${Math.min(reviewed, stage.games)} of ${stage.games} reviewed, bot games or imports`,
    progress: clamp(reviewed / stage.games),
    route: waiting ? `/analysis/${waiting.id}` : '/play',
    next: waiting ? 'Review your latest game' : 'Play a game, then review it',
    reason: 'Your own mistakes are the fastest lessons.',
  });
};

/** Endgames and model games of the level share one goal. */
const practiceGoal: Provider = ({ data, content, stage }) => {
  const ends = content.endgames.filter((e) => e.level === stage.n && !e.extra);
  const models = content.games.filter((g) => g.level === stage.n && !g.extra);
  const total = ends.length + models.length;
  if (!total) return null;
  const openEnds = ends.filter((e) => !data.profile.endgames[e.id]?.passed);
  const openModels = models.filter((g) => !data.profile.models[g.id]?.done);
  const end = openEnds[0];
  const model = openModels[0];
  const parts = [
    ends.length ? `${ends.length - openEnds.length} of ${ends.length} endgames` : '',
    models.length ? `${models.length - openModels.length} of ${models.length} games` : '',
  ].filter(Boolean);
  return goal({
    kind: 'practice',
    title: !models.length ? 'Pass the core endgames' : !ends.length ? 'Study the model games' : 'Pass the core endgames and model games',
    detail: parts.join(', '),
    progress: (total - openEnds.length - openModels.length) / total,
    route: end ? `/endgame/${end.id}` : model ? `/model/${model.id}` : '/learn/endgames',
    next: end ? `Play out "${end.title}"` : model ? `Study "${model.title}"` : 'Practice done',
    reason: end ? 'Endings turn a better position into a result.' : 'Guessing a master\'s moves teaches planning.',
  });
};

const PROVIDERS: Provider[] = [lessonGoal, eloGoal, themeGoal, openingGoal, practiceGoal, gameGoal];

export type StageStatus = 'skipped' | 'done' | 'current' | 'ahead';
export interface Stage extends StageDef { goals: Goal[]; progress: number; status: StageStatus }
export interface Roadmap { stages: Stage[]; current: Stage; start: number; complete: boolean; next: Goal | null }

export const startStage = (p: Profile) => p.roadmapStart ?? levelFor(p.elo.puzzle);

export function roadmap(data: AppData, content: Content = CONTENT): Roadmap {
  const start = startStage(data.profile);
  const built = STAGES.map((stage) => {
    const goals = PROVIDERS.flatMap((f) => f({ data, content, stage }) ?? []);
    return { ...stage, goals, progress: goals.reduce((s, g) => s + g.progress, 0) / goals.length };
  });
  const finished = (s: { goals: Goal[] }) => s.goals.every((g) => g.done);
  const open = built.find((s) => s.n >= start && !finished(s));
  const n = open?.n ?? STAGES.length;
  const stages: Stage[] = built.map((s) => ({
    ...s,
    status: finished(s) ? (s.n === n && open ? 'current' : 'done') : s.n === n ? 'current' : s.n < start ? 'skipped' : 'ahead',
  }));
  const current = stages[n - 1]!;
  // The biggest gap first. Elo follows from the other work, so it is suggested only when nothing else is left.
  const left = current.goals.filter((g) => !g.done);
  const work = left.filter((g) => g.kind !== 'elo');
  const next = [...(work.length ? work : left)].sort((a, b) => a.progress - b.progress)[0] ?? null;
  return { stages, current, start, complete: !open, next };
}
