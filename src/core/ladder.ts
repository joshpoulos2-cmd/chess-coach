/** The ladder: one step for every part of the course, each with a test and a game. */
import roster from '#bots';
import type { Bot } from '#bots';
import openings, { type Opening } from '#openings';
import unclear from '../../content/unclear.mjs';
import { UNHINGED } from '../content/unhinged';
import { asks } from './bites';
import { checkKey, finishedKeys, seeded } from './begun';
import { START_FEN, tryMove, uciOf } from './chess';
import { Chess } from 'chess.js';
import { buildCourse, TEST_COUNT, testKey, type Stop } from './course';
import { crownOf, unitsOf } from './path';
import { unpause } from './paused';
import { lineKey } from './repertoire';
import { today } from './record';
import { dayKey } from './stats';
import { puzzlesNear } from './puzzleData';
import type { StepState } from './stepState';
import type { Store, Tx } from './store';
import { findUnit, loadedTracks, type Track } from './tracks';
import type { Game, Profile, Puzzle } from './types';

export { TEST_COUNT, testKey };
export const TEST_PASS = 9;
const LESSON_QUESTIONS = 6;

export interface Step {
  n: number;
  to: number;
  from?: number;
  title: string;
  goal?: string;
  /** The lessons, without the test and game. */
  lessons: Stop[];
  chapters: { title: string; done: number; of: number }[];
  /** All lessons passed, or the test. */
  done: boolean;
  /** Test and game both. */
  gold: boolean;
  state: StepState;
}

export function stepsOf(p: Profile, stops: Stop[]): Step[] {
  const steps: Step[] = [];
  for (const s of stops) {
    if (!s.part.to || s.kind === 'test' || s.kind === 'game') continue;
    let step = steps.at(-1);
    if (step?.n !== s.part.n) {
      const { n, title, to, from, goal } = s.part;
      steps.push(step = { n, to: to!, from, title, goal, lessons: [], chapters: [], done: false, gold: false, state: p.steps?.[to!] ?? {} });
    }
    step.lessons.push(s);
    if (s.lesson.n === 1) step.chapters.push({ title: s.chapter.title, done: 0, of: s.lesson.of });
    if (s.crowns) step.chapters.at(-1)!.done++;
  }
  for (const step of steps) {
    step.done = !!step.state.passed || step.lessons.every((s) => s.crowns);
    step.gold = !!step.state.passed && !!step.state.game;
  }
  return steps;
}

export const stepRange = (s: { from?: number; to: number }) => (s.from ? `${s.from} to ${s.to}` : `up to ${s.to}`);

/** The opponent of a step's game: the weakest of the roster at its rating or above, a plain one if there is a choice. */
export function stepBot(to: number, bots: Bot[] = roster): Bot {
  const sorted = [...bots].sort((a, b) => a.elo - b.elo);
  const at = sorted.find((b) => b.elo >= to)?.elo ?? sorted.at(-1)!.elo;
  return sorted.find((b) => b.elo === at && b.style === 'balanced') ?? sorted.find((b) => b.elo === at)!;
}

/** How far above its step a boss may be rated. */
const BOSS_REACH = 150;

/** The character of a step's game: the weakest unhinged one at the step's rating or a little above, if any is. */
export function stepBoss(to: number, bots: Bot[] = UNHINGED): Bot | undefined {
  const found = [...bots].sort((a, b) => a.elo - b.elo).find((b) => b.elo >= to);
  return found && found.elo <= to + BOSS_REACH ? found : undefined;
}

/** With "Bots that swear" off the characters are not offered anywhere, so there is no boss. */
export const bossOf = (p: Profile, to: number) => (p.settings.swear === false ? undefined : stepBoss(to));

/** What a stop is called on screen: a step's game goes by its boss. */
export function stopTitle(p: Profile, s: Stop): string {
  const boss = s.kind === 'game' ? bossOf(p, Number(s.ref)) : undefined;
  return boss ? `Boss: ${boss.name}` : s.title;
}

/** The line on the result card of a game that has just counted for these steps. */
export function countedNote(p: Profile, stops: Stop[], counted: number[], bot: string | undefined, score: number): string | undefined {
  if (!counted.length) return undefined;
  const to = Math.max(...counted);
  const steps = stepsOf(p, stops);
  const at = steps.findIndex((s) => s.to === to);
  const beaten = bot && stepBoss(to)?.id === bot ? (score === 1 ? 'Boss beaten. ' : 'A draw counts. ') : '';
  if (steps[at]?.gold) return `${beaten}Step ${to} finished.${steps[at + 1] ? ` Next: ${steps[at + 1]!.title}.` : ''}`;
  return `${beaten}That is the ${to} step's game done.`;
}

/* Jumping ahead */

/** Rated puzzles needed before the puzzle rating is trusted to say where to start. */
const PUZZLES_TRUSTED = 10;
const NEARER_BY = 150;

export interface JumpRow { id: 'near' | 'lesson' | 'step' | 'ladder'; title: string; sub: string; to: string }

/** The rows of "Too easy?", for the lesson that is next. */
export function jumpRows(p: Profile, next: Stop, stops: Stop[]): JumpRow[] {
  const steps = stepsOf(p, stops);
  const here = next.part.to;
  const rows: JumpRow[] = [];
  if (here && p.count.puzzle >= PUZZLES_TRUSTED && p.elo.puzzle >= here + NEARER_BY) {
    const near = steps.filter((s) => s.to <= p.elo.puzzle && !s.state.passed).at(-1);
    if (near && near.to > here) {
      rows.push({ id: 'near', title: 'Start nearer your level', to: `/step/${near.to}/test`,
        sub: `Your puzzles are at about ${Math.round(p.elo.puzzle / 10) * 10}. Take the ${near.to} test` });
    }
  }
  rows.push({ id: 'lesson', title: 'Skip this lesson', sub: 'A short check, then it is ticked off', to: next.check });
  if (here) rows.push({ id: 'step', title: 'Skip this step', sub: `Take the ${here} test, 12 positions`, to: `/step/${here}/test` });
  rows.push({ id: 'ladder', title: 'Jump further', sub: `See all ${steps.length} steps`, to: '/roadmap' });
  return rows;
}

/* Lessons ticked off by a test */

/** Crown 1 for every one of these lessons without one. */
function crown(tx: Tx, lessons: Stop[], list: Opening[]) {
  const p = tx.profile;
  const fresh = lessons.filter((s) => !s.crowns);
  if (!fresh.length) return;
  p.units = { ...p.units };
  // No time, so that "Continue" stays with what you actually did.
  for (const s of fresh) p.units[s.key] = { c: 1, t: p.units[s.key]?.t ?? 0 };
  // A line whose units are all done counts as learned everywhere else in the app.
  for (const o of list) {
    const units = unitsOf(o);
    for (const line of new Set(units.filter((u) => fresh.some((s) => s.key === u.key)).map((u) => u.line))) {
      if (!units.filter((u) => u.line === line).every((u) => crownOf(p, u) > 0)) continue;
      const stored = (p.lines[lineKey(o.id, line)] ??= { learned: false, streak: 0 });
      if (!stored.learned) { stored.learned = true; stored.last = Date.now(); }
    }
  }
  const gone = finishedKeys(fresh.map((s) => s.key));
  if (gone.some((k) => p.begun?.[k] || p.begun?.[checkKey(k)])) p.begun = Object.fromEntries(Object.entries(p.begun!).filter(([k]) => !gone.includes(k)));
}

const patch = (p: Profile, to: number, change: Partial<StepState>) => {
  p.steps = { ...p.steps, [to]: { ...p.steps?.[to], ...change } };
};

/** Ticks the plan's lesson slot, if it is this step's test or game. */
function tick(p: Profile, to: number, kinds: ('test' | 'match')[]) {
  const step = p.plan?.steps.find((s) => (kinds as string[]).includes(s.kind) && s.ref === String(to) && s.done < s.target);
  if (step && p.plan!.date === dayKey()) step.done++;
}

/** The result of a finished test. A pass is never taken away and ticks off the lessons of the step. */
export function finishTest(store: Store, to: number, ok: number, of: number, stops: Stop[], list: Opening[] = openings, now = Date.now()) {
  const lessons = stops.filter((s) => s.part.to === to && (s.kind === 'unit' || s.kind === 'opening'));
  const passed = ok >= TEST_PASS;
  return Promise.all([store.commit((tx) => {
    const p = tx.profile;
    const old = p.steps?.[to];
    patch(p, to, {
      test: { t: now, ok, of, tries: (old?.test?.tries ?? 0) + 1 }, best: Math.max(ok, old?.best ?? 0),
      ...(passed ? { passed: old?.passed ?? now } : {}),
    });
    today(p).lessons++;
    if (!passed) return;
    crown(tx, lessons, list);
    tick(p, to, ['test']);
  }), unpause(store, testKey(to))]);
}

/** Lessons of the steps before this one that are not passed. */
export function earlierOpen(stops: Stop[], to: number): Stop[] {
  const at = stops.find((s) => s.part.to === to)?.part.n ?? 0;
  return stops.filter((s) => s.part.n < at && !s.crowns && (s.kind === 'unit' || s.kind === 'opening'));
}

/** Asked for on the result page. Their tests and games are put off, so that the course does not go back for them. */
export function clearEarlier(store: Store, to: number, stops: Stop[], list: Opening[] = openings, now = Date.now()) {
  const lessons = earlierOpen(stops, to);
  return store.commit((tx) => {
    crown(tx, lessons, list);
    for (const step of new Set(lessons.map((s) => s.part.to))) if (step) patch(tx.profile, step, { later: now });
  });
}

/** "Later" on the trail: the course goes on past this step's test and game. */
export function putOff(store: Store, to: number, now = Date.now()) {
  return store.commit((tx) => {
    patch(tx.profile, to, { later: now });
    tick(tx.profile, to, ['test', 'match']);
  });
}

/* The step game */

/** A game that can count: against a bot, won or drawn, and rated, which any hint, undo or aid stops it being. */
export const cleanResult = (g: Game) => g.source === 'bot' && g.rated === true && !!g.botElo && g.startFen === START_FEN
  && (g.result === '1/2-1/2' || g.result === (g.userColor === 'white' ? '1-0' : '0-1'));

/**
 * Records a finished game where it counts: the highest step the bot is strong enough for, and lower
 * ones already done. Called once, where the game is filed.
 */
export function noteStepGame(tx: Tx, game: Game, list: Opening[] = openings) {
  if (!cleanResult(game)) return;
  const p = tx.profile;
  const tracks = loadedTracks();
  const steps = stepsOf(p, buildCourse(p, tracks, list).stops).filter((s) => s.to <= game.botElo!);
  steps.forEach((s, i) => {
    // Without the lesson files nobody can tell whether a step's lessons are passed.
    const counts = i === steps.length - 1 || !!s.state.passed || (tracks.length > 0 && s.done);
    if (!counts || s.state.game) return;
    patch(p, s.to, { game: { t: game.t, id: game.id } });
    tick(p, s.to, ['match']);
  });
}

/* The step test */

/** Puzzle themes of each step, after the titles of its chapters. */
export const STEP_THEMES: Record<number, string[]> = {
  900: ['hangingPiece', 'mateIn1', 'fork'],
  1000: ['fork', 'hangingPiece', 'mateIn1', 'backRankMate'],
  1100: ['fork', 'pin', 'skewer', 'mateIn2'],
  1200: ['pin', 'discoveredAttack', 'backRankMate', 'mateIn2'],
  1300: ['trappedPiece', 'capturingDefender', 'skewer', 'mateIn2', 'promotion'],
  1400: ['deflection', 'discoveredAttack', 'defensiveMove', 'pawnEndgame'],
  1500: ['attraction', 'deflection', 'kingsideAttack', 'pawnEndgame', 'rookEndgame'],
  1600: ['intermezzo', 'sacrifice', 'exposedKing', 'rookEndgame', 'advancedPawn'],
  1700: ['sacrifice', 'clearance', 'interference', 'mateIn3', 'rookEndgame'],
  1800: ['quietMove', 'defensiveMove', 'attraction', 'bishopEndgame', 'knightEndgame'],
  1900: ['quietMove', 'intermezzo', 'xRayAttack', 'queenEndgame', 'rookEndgame'],
  2000: ['zugzwang', 'interference', 'quietMove', 'mateIn3', 'queenEndgame'],
  2100: ['zugzwang', 'quietMove', 'sacrifice', 'defensiveMove', 'rookEndgame'],
};
export const PUZZLE_TARGET: Record<number, number> = {
  900: 1160, 1000: 1230, 1100: 1305, 1200: 1375, 1300: 1450, 1400: 1520, 1500: 1595,
  1600: 1665, 1700: 1740, 1800: 1815, 1900: 1890, 2000: 1970, 2100: 2050,
};
const targetFor = (to: number) => PUZZLE_TARGET[to] ?? to;

/** One question, written so that it can be kept and found again: "L|unit|3", "O|key|1" or "P|id|1234". */
export type Item = string;

const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
function shuffled<T>(list: T[], seed: string): T[] {
  const rng = seeded(hash(seed)), pool = [...list];
  return list.map(() => pool.splice(Math.floor(rng() * pool.length), 1)[0]!);
}

export interface Ask {
  fen: string; accept: string[]; main: string; why: string; ask: string; side: 'w' | 'b';
  /** The whole line, when the question is the first move of one. */
  line?: string[];
}

/** The positions a lesson can ask: its `move` questions and the first move of each line where one move is clearly best. */
function positions(stop: Stop, tracks: Track[], list: Opening[]): { item: Item; ask: Ask }[] {
  const turn = (fen: string) => fen.split(' ')[1] as 'w' | 'b';
  const mates = (fen: string) => new Chess(fen).moves({ verbose: true }).filter((m) => m.san.endsWith('#')).map(uciOf);
  const make = (item: Item, fen: string, accept: string[], why: string, ask: string, side = turn(fen)) =>
    ({ item, ask: { fen, accept: [...new Set([...accept, ...mates(fen)])], main: accept[0]!, why, ask, side } });
  if (stop.kind === 'opening') {
    const o = list.find((x) => stop.ref.startsWith(`${x.id}/`));
    const unit = o && unitsOf(o).find((u) => u.key === stop.key);
    return unit ? asks(o!, unit).map((a, i) => make(`O|${stop.key}|${i}`, a.fen, [a.uci, ...a.accept], a.why, `Play your move in the ${o!.name}.`)) : [];
  }
  const bites = findUnit(tracks, stop.ref)?.unit.bites ?? [];
  return bites.flatMap((raw, i) => {
    try {
      if (raw.k !== 'move' && (raw.k !== 'line' || unclear[stop.ref]?.includes(i))) return [];
      const step = raw.k === 'line' ? raw.moves[0] as { u: string; why: string } : null;
      const accept = raw.k === 'move' ? raw.best : [step!.u];
      if (accept.some((u) => !tryMove(new Chess(raw.fen), u))) return [];
      const why = raw.k === 'move' ? raw.why : step!.why;
      // A line's words say what the whole line does, which would give its first move away.
      const made = make(`L|${stop.ref}|${i}`, raw.fen, accept, why, raw.k === 'line' ? 'Find the best move.' : raw.ask ?? 'Find the best move.', ('side' in raw ? raw.side : undefined) as 'w' | 'b' | undefined);
      return [raw.k === 'line' ? { ...made, ask: { ...made.ask, line: raw.moves.map((m) => ('u' in m ? m.u : m.r) as string) } } : made];
    } catch { return []; }
  });
}

/**
 * Six positions from the step's lessons. The lessons are cut into six stretches in course order, so that the
 * mix follows the chapters, and each try takes the next lesson of each stretch.
 */
export function pickPositions(to: number, lessons: Stop[], tries: number, tracks: Track[], list: Opening[] = openings): Item[] {
  const of = (stops: Stop[]) => stops.map((s) => ({ key: s.key, all: shuffled(positions(s, tracks, list).map((x) => x.item), `${to} ${s.key}`) }))
    .filter((x) => x.all.length);
  let found = of(lessons.filter((s) => s.kind === 'unit'));
  // Openings only fill in where the lessons on everything else cannot.
  if (found.reduce((n, x) => n + x.all.length, 0) < LESSON_QUESTIONS) found = of(lessons);
  if (found.length >= LESSON_QUESTIONS) {
    return Array.from({ length: LESSON_QUESTIONS }, (_, i) => {
      const stretch = found.slice(Math.floor((i * found.length) / LESSON_QUESTIONS), Math.floor(((i + 1) * found.length) / LESSON_QUESTIONS));
      const lesson = shuffled(stretch, `${to} ${i}`)[tries % stretch.length]!;
      return lesson.all[Math.floor(tries / stretch.length) % lesson.all.length]!;
    });
  }
  // Fewer lessons than questions: one from each in turn, then a second from each, and so on.
  const all: Item[] = [];
  for (let r = 0; found.some((x) => r < x.all.length); r++) for (const x of found) if (x.all[r]) all.push(x.all[r]!);
  return Array.from({ length: Math.min(LESSON_QUESTIONS, all.length) }, (_, i) => all[(tries * LESSON_QUESTIONS + i) % all.length]!);
}

/** `count` puzzles never seen, within 60 of the step's rating, taking the step's themes in turn. */
export function pickPuzzles(to: number, pool: Puzzle[], seen: Set<string>, tries: number, count: number): Puzzle[] {
  const rng = seeded(hash(`${to} puzzles ${tries}`));
  const themes = STEP_THEMES[to] ?? [];
  const taken = new Set(seen);
  const out: Puzzle[] = [];
  const take = (fits: (p: Puzzle) => boolean, width: number) => {
    const ok = pool.filter((p) => !taken.has(p.id) && Math.abs(p.rating - targetFor(to)) <= width && fits(p));
    if (!ok.length) return false;
    const found = ok[Math.floor(rng() * ok.length)]!;
    taken.add(found.id);
    out.push(found);
    return true;
  };
  for (let i = 0; out.length < count; i++) {
    const theme = themes[i % (themes.length || 1)];
    // The step's theme, then any of its themes, then anything at the rating, then a little further off.
    if (!(theme && take((p) => p.themes.includes(theme), 60)) && !take((p) => p.themes.some((t) => themes.includes(t)), 60)
      && !take(() => true, 60) && !take(() => true, 400)) break;
  }
  return out;
}

/** The twelve questions of a new test, lessons and puzzles by turns. */
export async function buildTest(p: Profile, to: number, seen: Set<string>, stops: Stop[], tracks: Track[], list: Opening[] = openings): Promise<Item[]> {
  const lessons = stepsOf(p, stops).find((s) => s.to === to)?.lessons ?? [];
  const tries = p.steps?.[to]?.test?.tries ?? 0;
  const own = pickPositions(to, lessons, tries, tracks, list);
  const puzzles = pickPuzzles(to, await puzzlesNear(targetFor(to), 400), seen, tries, TEST_COUNT - own.length)
    .map((z) => `P|${z.id}|${z.rating}`);
  return Array.from({ length: Math.max(own.length, puzzles.length) }, (_, i) => [own[i], puzzles[i]]).flat()
    .filter((x): x is Item => !!x);
}

/** A kept question: what it is, and whether it was answered rightly. */
export function readItem(text: string): { item: Item; kind: string; id: string; n: number; right?: boolean } {
  const [kind, id, n, mark] = text.split('|');
  return { item: `${kind}|${id}|${n}`, kind: kind!, id: id!, n: Number(n), ...(mark ? { right: mark === '+' } : {}) };
}

/** The position of a lesson question, or null if the lesson has changed since it was chosen. */
export function lessonAsk(text: string, stops: Stop[], tracks: Track[], list: Opening[] = openings): { ask: Ask; stop: Stop } | null {
  const { item, id, kind } = readItem(text);
  const stop = stops.find((s) => (kind === 'L' ? s.ref === id && s.kind === 'unit' : s.key === id));
  const found = stop && positions(stop, tracks, list).find((x) => x.item === item);
  return found ? { ask: found.ask, stop: stop! } : null;
}
