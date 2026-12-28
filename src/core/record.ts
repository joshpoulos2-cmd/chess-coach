import { ratingNow } from './howPlayed';
import type { Opening } from '#openings';
import type { Bite } from './bites';
import { opponentName } from './bots';
import { crownOf, leftLine, pathOpenings, unitsOf, type Unit } from './path';
import { posKey } from './chess';
import { lineKey } from './repertoire';
import { noteStepGame } from './ladder';
import { bumpPlan } from './daily';
import { clockCategory, type Category } from './clock';
import { EXAMPLE_IDS } from './examples';
import { pointsFor } from './puzzlePath';
import { applyThemes } from './elo';
import { applyPuzzleResult, applyResult } from './rating';
import { autoGrade, newCard, Rating, review, type Attempt } from './srs';
import { dayKey } from './stats';
import { replay, START_FEN } from './chess';
import type { Store, Tx } from './store';
import type { Card, CardData, CurrentGame, DayStat, Game, LogEntry, Profile, Puzzle, PuzzleMode } from './types';

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function today(p: Profile): DayStat {
  return (p.days[dayKey()] ??= { sec: 0, puzzles: 0, reviews: 0, lessons: 0, lines: 0, games: 0 });
}

/** Puzzles never to serve as new: those already tried, and the ones shown worked in lessons. */
export const seenPuzzles = (log: LogEntry[]) => new Set([...EXAMPLE_IDS, ...log.flatMap((e) => (e.k === 'puzzle' ? [e.pid] : []))]);

function logPuzzle(tx: Tx, puzzle: Puzzle, ok: boolean, ms: number, mode: PuzzleMode) {
  tx.log({
    id: newId(), t: Date.now(), k: 'puzzle', pid: puzzle.id, rating: puzzle.rating, themes: puzzle.themes,
    ok, ms, mode, elo: tx.profile.elo.puzzle,
  });
}

function addPuzzleCard(tx: Tx, puzzle: Puzzle) {
  const id = `p:${puzzle.id}`;
  if (!tx.data.cards[id]) tx.card(review(newCard(id, { kind: 'puzzle', puzzle }), Rating.Again));
}

/** A first try is right only with no wrong move, hint or solution. */
export const firstTry = (r: { wrong: boolean; hint: boolean }) => !r.wrong && !r.hint;

/** Called once per new puzzle, with the result of the first attempt. */
export function recordPuzzle(
  store: Store, puzzle: Puzzle, r: { ok: boolean; ms: number; mode: PuzzleMode },
) {
  return store.commit((tx) => {
    const p = tx.profile;
    const score = r.ok ? 1 : 0;
    if (r.mode === 'train' || r.mode === 'theme' || r.mode === 'drill' || r.mode === 'placement')
      applyThemes(p, puzzle.themes, puzzle.rating, score);
    // Only puzzles you were told nothing about move your puzzle rating.
    if (r.mode === 'train' || r.mode === 'placement') applyPuzzleResult(p, puzzle.rating, score);
    logPuzzle(tx, puzzle, r.ok, r.ms, r.mode);
    if (!r.ok && PATH_MODES.has(r.mode)) p.pathRun = 0;
    if (!r.ok && r.mode !== 'placement') addPuzzleCard(tx, puzzle);
    if (r.mode !== 'placement') today(p).puzzles++;
    if (r.mode === 'train' || r.mode === 'theme') {
      if (p.pending?.id === puzzle.id) p.pending = null;
      bumpPlan(p, 'puzzles');
    }
  });
}

const PATH_MODES = new Set<PuzzleMode>(['train', 'theme', 'daily']);

/** Path points for finishing a rated, theme or daily puzzle. Paid once per puzzle. */
export function recordSolved(store: Store, puzzleId: string, clean: boolean) {
  return store.commit((tx) => {
    const p = tx.profile;
    if (p.pathAwarded?.includes(puzzleId)) return;
    p.pathRun = clean ? (p.pathRun ?? 0) + 1 : 0;
    p.pathPoints = (p.pathPoints ?? 0) + pointsFor({ clean, solved: true, run: p.pathRun });
    p.pathAwarded = [...(p.pathAwarded ?? []), puzzleId].slice(-300);
  });
}

export function seeTheme(store: Store, theme: string) {
  return store.commit((tx) => {
    const p = tx.profile;
    if (!p.seenThemes?.includes(theme)) p.seenThemes = [...(p.seenThemes ?? []), theme];
  });
}

/** A go at a puzzle you have tried before, from your history. Never rated. */
export function recordRetry(store: Store, puzzle: Puzzle, ok: boolean, ms: number) {
  return store.commit((tx) => logPuzzle(tx, puzzle, ok, ms, 'review'));
}

/** Grades a due card. Repeats never touch Elo. */
export function recordReview(store: Store, card: Card, attempt: Attempt) {
  return store.commit((tx) => {
    tx.card(review(card, autoGrade(attempt)));
    if (card.data.kind === 'puzzle') logPuzzle(tx, card.data.puzzle, !attempt.wrong && !attempt.hint, attempt.ms, 'review');
    today(tx.profile).reviews++;
    bumpPlan(tx.profile, 'review');
  });
}

/** A card practised before it is due: it counts as training today and the schedule is left alone. */
export function recordPractice(store: Store) {
  return store.commit((tx) => { today(tx.profile).reviews++; });
}

/** The daily puzzle of one date. The puzzle is kept from the first try; a solve ticks the date. */
export function recordDaily(store: Store, date: string, puzzle: Puzzle, solved: boolean) {
  return store.commit((tx) => {
    const p = tx.profile;
    const old = p.dailies?.[date];
    const ticked = solved || (old?.solved ?? false);
    p.dailies = { ...p.dailies, [date]: { id: puzzle.id, rating: puzzle.rating, solved: ticked } };
    if (p.daily?.date === date) p.daily = { ...p.daily, done: true };
  });
}

/** An opening position where it was the user's move. attempt = null when only shown in Learn mode. */
export function recordPosition(
  store: Store, id: string, data: Extract<CardData, { kind: 'opening' }>, attempt: Attempt | null,
) {
  return store.commit((tx) => {
    const old = tx.data.cards[id];
    const card = old ? { ...old, data } : newCard(id, data);
    tx.card(review(card, attempt ? autoGrade(attempt) : Rating.Good));
  });
}

export function recordLine(store: Store, key: string, how: 'learned' | 'clean' | 'missed') {
  return store.commit((tx) => {
    const p = tx.profile;
    const line = (p.lines[key] ??= { learned: false, streak: 0 });
    line.learned = true;
    line.last = Date.now();
    if (how === 'clean') line.streak++;
    if (how === 'missed') line.streak = 0;
    today(p).lines++;
    bumpPlan(p, 'opening');
  });
}

/** One attempt at an endgame. An abandoned one (restarted midway) counts as a try only. */
export function recordEndgame(store: Store, id: string, ok: boolean, moves: number, abandoned = false) {
  return store.commit((tx) => {
    const p = tx.profile;
    const e = (p.endgames[id] ??= { passed: false, best: 0, tries: 0 });
    e.tries++;
    if (ok) {
      e.passed = true;
      e.best = e.best ? Math.min(e.best, moves) : moves;
      const cardId = `e:${id}`;
      // First recall check about a week out.
      if (!tx.data.cards[cardId]) tx.card(review(newCard(cardId, { kind: 'endgame', endgameId: id }), Rating.Easy));
    }
    if (abandoned) return;
    today(p).lessons++;
    bumpPlan(p, 'endgame');
  });
}

/** A question from a model game that was missed. Saving again only widens what is accepted. */
export function recordQuestion(store: Store, id: string, data: Extract<CardData, { kind: 'mistake' }>) {
  return store.commit((tx) => {
    const old = tx.data.cards[id];
    tx.card(old ? { ...old, data } : review(newCard(id, data), Rating.Again));
  });
}

export function recordModel(store: Store, id: string, found: number, asked: number) {
  return store.commit((tx) => {
    const p = tx.profile;
    p.models[id] = { done: true, found, asked };
    today(p).lessons++;
    bumpPlan(p, 'model');
  });
}

function fileGame(tx: Tx, game: Game, score: number | null, cat: Category) {
  const p = tx.profile;
  if (score !== null && game.botElo) {
    const { elo } = applyResult(p, cat, game.botElo, score);
    tx.log({ id: newId(), t: Date.now(), k: 'play', elo, opp: game.botElo, score, ...(cat === 'none' ? {} : { tc: cat }) });
  }
  // Odds and set positions say nothing about beating this opponent.
  if (game.bot && game.result !== '*' && game.startFen === START_FEN) {
    const key = game.result === '1/2-1/2' ? 'd' : (game.result === '1-0') === (game.userColor === 'white') ? 'w' : 'l';
    const old = p.botRecord?.[game.bot] ?? { w: 0, d: 0, l: 0 };
    p.botRecord = { ...p.botRecord, [game.bot]: { ...old, [key]: old[key] + 1 } };
  }
  tx.game(game);
  noteStepGame(tx, game);
  noteDeviation(tx, game);
  // A game with a friend is stored elsewhere while it runs, so a bot game may be waiting here.
  if (game.source !== 'friend') tx.current(null);
  today(p).games++;
  bumpPlan(p, 'game');
}

/** score is from the user's side; null for unrated games. */
export function recordGame(store: Store, game: Game, score: number | null, cat: Category = 'none') {
  return store.commit((tx) => fileGame(tx, game, score, cat));
}

/** Moves you have made in this sitting; with two or more, abandoning the game is a loss. */
export function movesMade(g: CurrentGame): number {
  const start = g.clock?.from ?? g.from ?? 0;
  const first = g.startFen.split(' ')[1] === g.userColor[0] ? 0 : 1;
  return g.moves.reduce((n, _, i) => n + (i >= start && i % 2 === first ? 1 : 0), 0);
}
/** A game with moves in it is never replaced without asking. */
export const worthAsking = (g: CurrentGame) => movesMade(g) >= 2;
export const lossOnAbandon = (g: CurrentGame) => g.rated && movesMade(g) >= 2;

/** Drops the game in progress, counting it as a loss if it was rated and under way. */
/** What a game under way remembers about moves taken back and positions given away. */
export const triesOf = (g: CurrentGame) => ({ ...(g.tries ? { tries: g.tries } : {}), ...(g.helped ? { helped: g.helped } : {}) });

export function abandonGame(store: Store) {
  return store.commit((tx) => {
    const g = tx.data.current;
    if (!g) return;
    if (!lossOnAbandon(g)) return tx.current(null);
    const coach = opponentName(g);
    const moves = replay(g.startFen, g.moves).sans.length;
    fileGame(tx, {
      ...triesOf(g), ...ratingNow(tx.profile, clockCategory(g.clock)),
      id: g.id, t: Date.now(), source: 'bot', userColor: g.userColor, startFen: g.startFen, moves: g.moves.slice(0, moves),
      white: g.userColor === 'white' ? 'You' : coach, black: g.userColor === 'black' ? 'You' : coach,
      result: g.userColor === 'white' ? '0-1' : '1-0', botElo: g.botElo, rated: true, ...(g.bot ? { bot: g.bot } : {}),
    }, 0, clockCategory(g.clock));
  });
}

export function finishLesson(store: Store, id: string, steps: number) {
  return store.commit((tx) => {
    tx.profile.lessons[id] = { step: steps - 1, done: true };
    today(tx.profile).lessons++;
    bumpPlan(tx.profile, 'lesson');
  });
}

function addOpeningCard(tx: Tx, openingId: string, fen: string, accept: string[], main: string, comment: string) {
  const id = `o:${openingId}:${posKey(fen)}`;
  if (!tx.data.cards[id]) tx.card(review(newCard(id, { kind: 'opening', openingId, fen, accept, main, comment }), Rating.Again));
}

/** A game that left a known line by your own move becomes a review of that exact position. */
export function noteDeviation(tx: Tx, game: Game) {
  const found = leftLine(game, pathOpenings(tx.profile));
  if (found?.byYou) addOpeningCard(tx, found.openingId, found.fen, found.accept, found.main.uci, found.main.comment);
}

/** A move missed on the path comes back in spaced review. */
export function recordMiss(store: Store, openingId: string, bite: Bite) {
  return store.commit((tx) => {
    const add = (fen: string, accept: string[], main: string, why: string) => addOpeningCard(tx, openingId, fen, accept, main, why);
    if (bite.k === 'move') add(bite.fen, bite.accept, bite.uci, bite.why);
    if (bite.k === 'two') add(bite.first.fen, bite.first.accept, bite.first.uci, bite.first.why);
    if (bite.k === 'punish') add(bite.fen, bite.best, bite.best[0]!, bite.why);
  });
}

/** Crowns after finishing a unit. A test clears the unit and everything before it. */
export function recordUnit(
  store: Store, o: Opening, unit: Unit, mode: 'learn' | 'practise' | 'check', r: { asked: number; right: number; ms: number },
) {
  return store.commit((tx) => {
    const p = tx.profile;
    const accuracy = r.asked ? r.right / r.asked : 1;
    const units = unitsOf(o);
    const set = (u: Unit, c: number) => {
      p.units = { ...p.units, [u.key]: { c: Math.max(c, p.units?.[u.key]?.c ?? 0), t: Date.now() } };
    };
    const had = crownOf(p, unit);
    const earned = mode !== 'practise' ? 1 : accuracy >= 1 && r.ms < 5000 ? 3 : accuracy >= 0.8 ? 2 : 1;
    // One crown at a time.
    set(unit, mode === 'practise' ? Math.min(had + 1, earned) : earned);
    if (mode === 'check') for (const u of units.slice(0, unit.n)) set(u, 1);
    // A line whose units are all done counts as learned everywhere else in the app.
    for (const line of new Set(units.map((u) => u.line))) {
      if (!units.filter((u) => u.line === line).every((u) => crownOf(p, u) > 0)) continue;
      const stored = (p.lines[lineKey(o.id, line)] ??= { learned: false, streak: 0 });
      if (!stored.learned) { stored.learned = true; stored.last = Date.now(); }
    }
    today(p).lines++;
    bumpPlan(p, 'opening');
  });
}
