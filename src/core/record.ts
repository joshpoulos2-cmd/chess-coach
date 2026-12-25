import { opponentName } from './bots';
import { bumpPlan } from './daily';
import { clockCategory, type Category } from './clock';
import { applyPuzzle, applyThemes, PLACEMENT_K, updateElo } from './elo';
import { applyResult } from './rating';
import { autoGrade, newCard, Rating, review, type Attempt } from './srs';
import { dayKey } from './stats';
import { replay, START_FEN } from './chess';
import type { Store, Tx } from './store';
import type { Card, CardData, CurrentGame, DayStat, Game, LogEntry, Profile, Puzzle, PuzzleMode } from './types';

export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function today(p: Profile): DayStat {
  return (p.days[dayKey()] ??= { sec: 0, puzzles: 0, reviews: 0, lessons: 0, lines: 0, games: 0 });
}

export const seenPuzzles = (log: LogEntry[]) => new Set(log.flatMap((e) => (e.k === 'puzzle' ? [e.pid] : [])));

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

/** Called once per new puzzle, with the result of the first attempt. */
export function recordPuzzle(
  store: Store, puzzle: Puzzle, r: { ok: boolean; ms: number; mode: PuzzleMode; placementIndex?: number },
) {
  return store.commit((tx) => {
    const p = tx.profile;
    const score = r.ok ? 1 : 0;
    if (r.mode === 'train' || r.mode === 'theme') applyPuzzle(p, puzzle.themes, puzzle.rating, score);
    if (r.mode === 'drill') applyThemes(p, puzzle.themes, puzzle.rating, score);
    if (r.mode === 'placement') {
      applyThemes(p, puzzle.themes, puzzle.rating, score);
      p.elo.puzzle = updateElo(p.elo.puzzle, puzzle.rating, score, PLACEMENT_K[r.placementIndex ?? 0] ?? 40);
      p.count.puzzle++;
    }
    logPuzzle(tx, puzzle, r.ok, r.ms, r.mode);
    if (!r.ok && r.mode !== 'placement') addPuzzleCard(tx, puzzle);
    if (r.mode !== 'placement') today(p).puzzles++;
    if (r.mode === 'train' || r.mode === 'theme') {
      if (p.pending?.id === puzzle.id) p.pending = null;
      bumpPlan(p, 'puzzles');
    }
  });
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
  tx.current(null);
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
export const lossOnAbandon = (g: CurrentGame) => g.rated && movesMade(g) >= 2;

/** Drops the game in progress, counting it as a loss if it was rated and under way. */
export function abandonGame(store: Store) {
  return store.commit((tx) => {
    const g = tx.data.current;
    if (!g) return;
    if (!lossOnAbandon(g)) return tx.current(null);
    const coach = opponentName(g);
    const moves = replay(g.startFen, g.moves).sans.length;
    fileGame(tx, {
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
