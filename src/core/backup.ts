import { validMemory } from './banter';
import { parseExtras, type Extras } from './extras';
import { migrate, SCHEMA } from './store';
import { TEXT_SIZES } from './textSize';
import { dayKey } from './stats';
import { validStudies } from './study';
import type { AppData } from './types';

/** `extras` is beside `data`, where apps from before it do not look, so they can still read the file. */
export interface Backup { app: 'chess-coach'; schema: number; exportedAt: number; data: AppData; extras?: Extras }

export const makeBackup = (data: AppData, now = Date.now(), extras: Extras = {}): string =>
  JSON.stringify({ app: 'chess-coach', schema: SCHEMA, exportedAt: now, data, ...(Object.keys(extras).length ? { extras } : {}) } satisfies Backup);

/** The file you export is itself the backup, so restoring it must not say a backup is due. */
export const exportJson = (data: AppData, now = Date.now(), extras: Extras = {}): string =>
  makeBackup({ ...data, profile: { ...data.profile, lastBackup: now } }, now, extras);

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const str = (v: unknown) => typeof v === 'string';
const strs = (v: unknown) => Array.isArray(v) && v.every(str);
const every = (v: unknown, ok: (x: Obj) => boolean) => isObj(v) && Object.values(v).every((x) => isObj(x) && ok(x));
const isPuzzle = (p: unknown) => isObj(p) && str(p.id) && str(p.fen) && strs(p.moves) && num(p.rating) && strs(p.themes);

function isCardData(d: unknown) {
  if (!isObj(d)) return false;
  if (d.kind === 'puzzle') return isPuzzle(d.puzzle);
  if (d.kind === 'endgame') return str(d.endgameId);
  if (d.kind === 'pattern') return str(d.patternId);
  return (d.kind === 'mistake' || d.kind === 'opening') && str(d.fen) && strs(d.accept);
}

const count = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;
function isBegun(x: Obj) {
  const a = x.at;
  return num(x.t) && ['learn', 'practise', 'check'].includes(x.mode as string) && num(x.seed) && num(x.print) && count(x.of)
    && strs(x.done) && strs(x.missed) && isObj(a) && strs(a.again) && str(a.counted)
    && (a.shown === undefined || typeof a.shown === 'boolean') && [a.index, a.cleared, a.slips, a.misses, a.sub].every(count) && isObj(a.tally) && num(a.tally.ms)
    && [a.tally.asked, a.tally.right, a.tally.run, a.tally.combo, a.tally.moves].every(count);
}

const isSet = (x: unknown) => isObj(x) && str(x.id) && str(x.theme) && Array.isArray(x.puzzles) && x.puzzles.every(isPuzzle)
  && Array.isArray(x.passes) && x.passes.every((q) => isObj(q) && num(q.t) && num(q.ms) && num(q.ok))
  && (x.going === undefined || isRun(x.going));
const isRun = (x: unknown) => isObj(x) && count(x.next) && count(x.ok) && num(x.ms) && strs(x.missed) && (x.spent === undefined || num(x.spent));

/** Moves taken back and positions given away, in a game under way or finished. */
const isTried = (g: Obj) => (g.tries === undefined || (Array.isArray(g.tries) && g.tries.every((t) => isObj(t) && str(t.fen) && str(t.uci))))
  && (g.helped === undefined || strs(g.helped));

function validate(d: unknown): string | null {
  if (!isObj(d)) return 'no data';
  const p = d.profile;
  if (!isObj(p) || !isObj(p.elo) || !num(p.elo.puzzle) || !num(p.elo.play)) return 'ratings';
  if (!isObj(p.count) || !num(p.count.puzzle) || !num(p.count.play)) return 'counts';
  if (!isObj(p.settings)) return 'settings';
  if (!every(p.themes, (t) => num(t.elo) && num(t.n) && num(t.ok))) return 'themes';
  if (!every(p.days, (x) => num(x.sec) && num(x.puzzles))) return 'daily history';
  if (!every(p.lessons, (x) => num(x.step) && (x.again === undefined || count(x.again)))) return 'lessons';
  if (p.paused !== undefined && !every(p.paused, (x) => num(x.t) && str(x.fen) && strs(x.moves)
    && [x.flawless, x.missed, x.helped, x.harder].every((v) => v === undefined || typeof v === 'boolean')
    && [x.n, x.found, x.asked].every((v) => v === undefined || count(v)))) return 'games under way';
  if (p.begun !== undefined && !every(p.begun, isBegun)) return 'lessons under way';
  if (!every(p.lines, (x) => num(x.streak))) return 'openings';
  if (!strs(p.repertoire)) return 'repertoire';
  // Absent in backups made before these existed.
  if (p.endgames !== undefined && !every(p.endgames, (x) => typeof x.passed === 'boolean' && num(x.best) && num(x.tries))) return 'endgames';
  if (p.tc !== undefined && !every(p.tc, (x) => num(x.elo) && num(x.n))) return 'clock ratings';
  if (p.accounts !== undefined && !every(p.accounts, (x) => str(x.name) && typeof x.check === 'boolean' && num(x.last) && num(x.seen))) return 'saved accounts';
  if (p.external !== undefined && !every(p.external, (x) => num(x.elo) && num(x.t))) return 'outside ratings';
  if ([p.puzzleRd, p.rd].some((v) => v !== undefined && !(num(v) && (v as number) > 0))
    || [p.puzzleAt, p.ratedAt].some((v) => v !== undefined && !num(v))) return 'rating certainty';
  if (p.ratingsVersion !== undefined && !num(p.ratingsVersion)) return 'rating version';
  const real = p.real;
  if (real !== undefined && !(isObj(real) && (real.source === 'chesscom' || real.source === 'lichess') && str(real.name) && num(real.at)
    && isObj(real.ratings) && Object.values(real.ratings).every(num))) return 'chess.com or Lichess rating';
  if (p.offerReset !== undefined && typeof p.offerReset !== 'boolean') return 'rating offer';
  if (p.savedAt !== undefined && !num(p.savedAt)) return 'time of saving';
  if (p.botsNote !== undefined && typeof p.botsNote !== 'boolean') return 'note about the bots';
  if (p.resets !== undefined && !(Array.isArray(p.resets) && p.resets.every((r) => isObj(r) && num(r.t) && num(r.to) && num(r.puzzle)
    && num(r.play) && every(r.themes, (t) => num(t.elo) && num(t.n)) && (r.tc === undefined || every(r.tc, (x) => num(x.elo) && num(x.n))))))
    return 'earlier ratings';
  if (p.models !== undefined && !every(p.models, (x) => typeof x.done === 'boolean' && num(x.found) && num(x.asked))) return 'model games';
  if (p.best !== undefined && !(isObj(p.best) && Object.values(p.best).every(num))) return 'best scores';
  if (p.units !== undefined && !every(p.units, (x) => num(x.c) && num(x.t))) return 'opening path';
  if (p.trainers !== undefined && !every(p.trainers, (x) => num(x.level) && Array.isArray(x.recent))) return 'practice results';
  if (p.reviewAll !== undefined && !(isObj(p.reviewAll) && typeof p.reviewAll.on === 'boolean' && num(p.reviewAll.done) && num(p.reviewAll.total))) return 'review progress';
  if (p.mistakeTries !== undefined && !every(p.mistakeTries, (x) => num(x.t) && typeof x.ok === 'boolean')) return 'mistake practice';
  if (p.coachRun !== undefined && !(isObj(p.coachRun) && num(p.coachRun.step) && num(p.coachRun.run))) return 'coach strength';
  if (p.seenThemes !== undefined && !strs(p.seenThemes)) return 'puzzle lessons';
  if (p.tips !== undefined && !strs(p.tips)) return 'coach notes';
  if (p.friendName !== undefined && !str(p.friendName)) return 'your name';
  const two = (v: unknown) => strs(v) && (v as string[]).length === 2;
  if (p.together !== undefined && !(isObj(p.together) && two(p.together.names) && two(p.together.times)
    && ['turn', 'flat', 'still'].includes(p.together.board as string)
    && (p.together.scores === undefined || every(p.together.scores, (r) => Object.values(r).every(num))))) return 'games on one phone';
  if (p.sets !== undefined && !(Array.isArray(p.sets) && p.sets.every(isSet))) return 'puzzle sets';
  const run = p.setRun;
  if (run !== undefined && !(isObj(run) && isSet(run.set) && isRun(run))) return 'puzzle set under way';
  if (p.banter !== undefined && !validMemory(p.banter)) return 'bot chatter';
  const s = p.settings;
  if (s.textSize !== undefined && !(TEXT_SIZES as readonly unknown[]).includes(s.textSize)) return 'settings';
  if ([s.swear, s.botChat, s.facts, s.theories, s.autoQueen, s.confirmMove, s.quizzes, s.celebrate].some((v) => v !== undefined && typeof v !== 'boolean')) return 'settings';
  if (s.botMode !== undefined && !['rated', 'help', 'custom'].includes(s.botMode as string)) return 'settings';
  const coachAids = s.coachAids;
  if (coachAids !== undefined && !(isObj(coachAids) && ['bar', 'suggest', 'threats', 'feedback'].every((k) => typeof coachAids[k] === 'boolean'))) return 'settings';
  if (s.takebacks !== undefined && !(isObj(s.takebacks) && Object.values(s.takebacks).every((v) => typeof v === 'boolean'))) return 'settings';
  if (p.botRecord !== undefined && !every(p.botRecord, (x) => num(x.w) && num(x.d) && num(x.l))) return 'opponent records';
  if (p.daily !== undefined && !(isObj(p.daily) && str(p.daily.date) && isPuzzle(p.daily.puzzle))) return 'daily puzzle';
  if (p.dailies !== undefined && !every(p.dailies, (x) => str(x.id) && num(x.rating) && typeof x.solved === 'boolean')) return 'daily puzzles';
  if (p.openingDrill !== undefined && !(isObj(p.openingDrill) && typeof p.openingDrill.weak === 'boolean' && typeof p.openingDrill.timed === 'boolean')) return 'opening practice';
  if (p.reminder !== undefined && !str(p.reminder)) return 'reminder';
  if (p.pending != null && !isPuzzle(p.pending)) return 'pending puzzle';
  const logOk = Array.isArray(d.log) && d.log.every((e) => isObj(e) && str(e.id) && num(e.t) && num(e.elo)
    && (e.k === 'play' || (e.k === 'puzzle' && str(e.pid) && strs(e.themes))));
  if (!logOk) return 'history';
  if (!every(d.cards, (c) => str(c.id) && isObj(c.fsrs) && num(c.fsrs.due) && isCardData(c.data))) return 'review cards';
  if (!every(d.games, (g) => str(g.id) && num(g.t) && strs(g.moves) && str(g.startFen)
    && (!isObj(g.review) || g.review.deep === undefined || typeof g.review.deep === 'boolean')
    && (g.mine === undefined || typeof g.mine === 'boolean') && isTried(g) && [g.myElo, g.myRd].every((v) => v === undefined || num(v)))) return 'games';
  if (d.studies !== undefined && !validStudies(d.studies)) return 'studies';
  const c = d.current;
  if (c != null && !(isObj(c) && str(c.id) && strs(c.moves) && str(c.startFen) && num(c.botElo) && isTried(c))) return 'game in progress';
  const k = isObj(c) ? c.clock : undefined;
  if (k !== undefined && !(isObj(k) && num(k.base) && num(k.inc) && num(k.white) && num(k.black) && num(k.from))) return 'game clock';
  return null;
}

export function readBackup(text: string): { data: AppData; summary: string; extras: Extras } {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error('That file is not a Chess Coach backup.'); }
  if (!isObj(raw) || raw.app !== 'chess-coach' || !num(raw.schema) || !num(raw.exportedAt))
    throw new Error('That file is not a Chess Coach backup.');
  const bad = validate(raw.data);
  if (bad) throw new Error(`The backup is damaged (${bad}). Nothing was changed.`);
  const data = migrate(raw.data as AppData, raw.schema as number);
  return { data, summary: summarise(data, raw.exportedAt as number), extras: parseExtras(raw.extras) };
}

export function summarise(data: AppData, at: number) {
  const solved = data.log.filter((e) => e.k === 'puzzle').length;
  const date = new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  return `${solved} puzzles, Elo ${data.profile.elo.puzzle}, ${date}`;
}

/** Share sheet on iPhone, plain download elsewhere. Returns false if cancelled. */
export async function shareBackup(json: string): Promise<boolean> {
  const name = `chess-coach-${dayKey()}.json`;
  const file = new File([json], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}
