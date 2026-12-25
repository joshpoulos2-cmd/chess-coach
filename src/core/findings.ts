import { nextAt, type Content } from './roadmap';
import { levelFor } from './elo';
import { nextUnit } from './path';
import { fits } from './repertoire';
import { currentIn, loadedTracks } from './tracks';
import { MIN_GAMES } from './insights';
import type { Cause, Facts } from './facts';
import { compare, mean, paired, wilson } from './stat';
import type { AppData, Color, StepKind } from './types';

/** What the games show, strongest first. Each claim has a minimum sample and clears an interval. */

export interface Finding {
  id: string;
  /** One plain sentence. */
  title: string;
  /** The numbers behind it. */
  numbers: string;
  /** Where the button goes; null shows the games themselves. */
  button: { label: string; route: string | null };
  /** The games it was seen in, newest first. */
  games: string[];
  /** Only for ordering. */
  score: number;
  /** A step for the daily plan, when there is one that fits. */
  step?: { kind: StepKind; ref?: string; title: string };
}

type Action = Pick<Finding, 'button' | 'step'>;
const look: Action = { button: { label: 'Review these games', route: null } };

function puzzles(theme: string, label: string): Action {
  return { button: { label: `Practise ${label}`, route: `/puzzles/train/${theme}` }, step: { kind: 'puzzles', ref: theme, title: `Practise ${label}` } };
}

function toolkit(data: AppData, content: Content) {
  const p = data.profile;
  const stage = levelFor(p.elo.puzzle);
  /** The lesson while it is new, else the fallback. */
  const lesson = (id: string, label: string, then: () => Action): Action => {
    const l = content.lessons.find((x) => x.id === id);
    if (!l || p.lessons[id]?.done) return then();
    return { button: { label, route: `/lesson/${id}` }, step: { kind: 'lesson', ref: id, title: l.title } };
  };
  const endgame = (goal?: 'win'): Action => {
    const open = content.endgames.filter((e) => !p.endgames[e.id]?.passed && (!goal || e.goal === goal));
    const e = nextAt(open, stage);
    return e ? { button: { label: `Play out ${e.title}`, route: `/endgame/${e.id}` }, step: { kind: 'endgame', ref: e.id, title: e.title } } : look;
  };
  const opening = (side: Color): Action => {
    const own = content.openings.filter((o) => fits(o, side));
    const next = nextUnit(p, own);
    if (!next) return look;
    const { opening: o, unit } = next;
    return {
      button: { label: `Train the ${o.name}`, route: `/unit/${o.id}/${unit.n}` },
      step: { kind: 'opening', ref: `${o.id}/${unit.n}/unit`, title: `${o.name}: ${unit.title}` },
    };
  };
  /** The next unit of a track, once the tracks have loaded. */
  const unit = (id: string, then: () => Action): Action => {
    const track = loadedTracks().find((t) => t.id === id);
    const at = track && currentIn(p, track);
    if (!track || !at) return then();
    return {
      button: { label: `Learn: ${at.unit.title}`, route: `/drill/${at.unit.id}` },
      step: { kind: 'unit', ref: at.unit.id, title: `${track.name}: ${at.unit.title}` },
    };
  };
  return { lesson, endgame, opening, unit };
}

/** Our opening pages, by the words the opening book uses. Narrower names first. */
const PAGES: [string, string][] = [
  ["Queen's Gambit Declined", 'qgd'], ["Queen's Gambit", 'qg'], ['Italian', 'italian'], ['London', 'london'], ['Ruy Lopez', 'ruy'],
  ['Caro-Kann', 'caro'], ['Sicilian', 'sicilian'], ['French', 'french'], ['Scotch', 'scotch'], ['Vienna', 'vienna'], ["King's Gambit", 'kingsgambit'],
  ['English', 'english'], ['Catalan', 'catalan'], ['Scandinavian', 'scandi'], ["King's Indian", 'kid'], ['Slav', 'slav'], ['Nimzo-Indian', 'nimzo'], ['Dutch', 'dutch'],
];

const pct = (x: number) => Math.round(x * 100);
const ids = (f: Facts[]) => f.map((x) => x.id);
const shrink = (gap: number, n: number) => gap * (n / (n + 10));

interface CauseRule {
  id: string;
  causes: Cause[];
  /** The share of games the lower end of the interval must reach. */
  floor: number;
  weight: number;
  title: string;
  action: Action;
}

export function findingsFor(data: AppData, facts: Facts[], content: Content): Finding[] {
  const out: Finding[] = [];
  const total = facts.length;
  if (total < MIN_GAMES) return out;
  const tools = toolkit(data, content);

  // Mistakes that keep coming back: the share of games with at least one.
  const rules: CauseRule[] = [
    { id: 'hung', causes: ['hung'], floor: 0.3, weight: 45, title: 'You often leave material that can be taken.',
      action: tools.lesson('safety', 'Take the blunder check lesson', () => puzzles('hangingPiece', 'loose pieces')) },
    { id: 'allowedMate', causes: ['allowedMate'], floor: 0.15, weight: 70, title: 'You often let your opponent force checkmate.',
      action: tools.lesson('luft', 'Learn back-rank safety', () => puzzles('mateIn2', 'mate patterns')) },
    { id: 'missedMate', causes: ['missedMate'], floor: 0.15, weight: 55, title: 'You often miss a forced checkmate.',
      action: puzzles('mateIn2', 'mate in 2') },
    { id: 'capture', causes: ['capture'], floor: 0.3, weight: 35, title: 'You often miss a capture that wins material.',
      action: puzzles('hangingPiece', 'loose pieces') },
    { id: 'fork', causes: ['fork'], floor: 0.15, weight: 55, title: 'You often miss a fork.', action: puzzles('fork', 'forks') },
    { id: 'pin', causes: ['pin'], floor: 0.15, weight: 55, title: 'You often miss a pin.', action: puzzles('pin', 'pins') },
    { id: 'skewer', causes: ['skewer'], floor: 0.15, weight: 55, title: 'You often miss a skewer.', action: puzzles('skewer', 'skewers') },
  ];
  for (const r of rules) {
    const hit = facts.filter((f) => f.causes.some((c) => r.causes.includes(c)));
    const [low] = wilson(hit.length, total);
    if (hit.length < 5 || low < r.floor) continue;
    const times = facts.reduce((n, f) => n + f.causes.filter((c) => r.causes.includes(c)).length, 0);
    out.push({ id: r.id, title: r.title, numbers: `Seen in ${hit.length} of your last ${total} reviewed games, ${times} times in all.`,
      games: ids(hit), score: low * r.weight, ...r.action });
  }

  const endings = facts.filter((f) => f.phase.endgame.n >= 5);
  const slipped = endings.filter((f) => f.causes.includes('endgame'));
  if (endings.length >= 8 && slipped.length >= 5 && wilson(slipped.length, endings.length)[0] >= 0.4) {
    out.push({ id: 'technique', title: 'Your endings often include a mistake that is not a simple tactic.',
      numbers: `${slipped.length} of ${endings.length} games that reached an ending.`,
      games: ids(slipped), score: wilson(slipped.length, endings.length)[0] * 30, ...tools.unit('endgames', tools.endgame) });
  }

  // Winning positions that did not become wins.
  const ahead = facts.filter((f) => f.hadWin && f.score !== null);
  const won = ahead.filter((f) => f.score === 1).length;
  if (ahead.length >= 8 && wilson(won, ahead.length)[1] < 0.7) {
    const missed = ahead.filter((f) => f.score !== 1);
    out.push({ id: 'convert', title: 'You often let a winning position slip.',
      numbers: `You won ${won} of ${ahead.length} games where you were clearly winning.`,
      games: ids(missed), score: shrink(0.75 - won / ahead.length, ahead.length) * 80,
      ...tools.lesson('convert', 'Learn to win a won game', () => tools.endgame('win')) });
  }

  // Each phase against the rest of the same game.
  for (const phase of ['opening', 'middlegame', 'endgame'] as const) {
    const pairs = facts.flatMap((f) => {
      const here = f.phase[phase];
      const others = (['opening', 'middlegame', 'endgame'] as const).filter((p) => p !== phase).map((p) => f.phase[p]);
      const n = others[0]!.n + others[1]!.n;
      return here.n >= 5 && n >= 5 ? [{ f, here: here.sum / here.n, rest: (others[0]!.sum + others[1]!.sum) / n }] : [];
    });
    if (pairs.length < 10) continue;
    const gap = paired(pairs.map((p) => p.here - p.rest), 8);
    if (!gap.below || gap.diff > -6) continue;
    const action = phase === 'endgame' ? tools.unit('endgames', tools.endgame)
      : phase === 'middlegame' ? tools.unit('middlegame', () => puzzles('middlegame', 'middlegame puzzles'))
        : tools.lesson('opening101', 'Take the opening principles lesson', () => tools.opening('white'));
    out.push({ id: `phase-${phase}`, title: `Your ${phase} moves are less accurate than the rest of your game.`,
      numbers: `${Math.round(mean(pairs.map((p) => p.here)))}% against ${Math.round(mean(pairs.map((p) => p.rest)))}% elsewhere, over ${pairs.length} games.`,
      games: ids(pairs.filter((p) => p.here < p.rest - 6).map((p) => p.f)), score: shrink(-gap.diff, pairs.length) * 1.5, ...action });
  }

  // One slice of games against all your other games.
  const slice = (id: string, inside: (f: Facts) => boolean, title: string, label: string, action: Action) => {
    const a = facts.filter(inside);
    const b = facts.filter((f) => !inside(f));
    if (a.length < 10 || b.length < 10) return;
    const gap = compare(a.map((f) => f.accuracy), b.map((f) => f.accuracy), 8);
    if (!gap.below || gap.diff > -5) return;
    out.push({ id, title,
      numbers: `${Math.round(mean(a.map((f) => f.accuracy)))}% accuracy ${label} (${a.length} games), ${Math.round(mean(b.map((f) => f.accuracy)))}% in the others (${b.length}).`,
      games: ids(a), score: shrink(-gap.diff, a.length) * 1.5, ...action });
  };
  for (const color of ['white', 'black'] as const) {
    const name = color === 'white' ? 'White' : 'Black';
    slice(`color-${color}`, (f) => f.color === color, `You play less accurately as ${name}.`, `as ${name}`, tools.opening(color));
  }
  for (const speed of ['bullet', 'blitz', 'rapid'] as const)
    slice(`speed-${speed}`, (f) => f.speed === speed, `You play less accurately in ${speed} games.`, `in ${speed}`, look);

  // Openings where the results are clearly worse than usual.
  for (const name of new Set(facts.flatMap((f) => (f.opening ? [f.opening] : [])))) {
    for (const color of ['white', 'black'] as const) {
      const scored = facts.filter((f) => f.score !== null);
      const a = scored.filter((f) => f.opening === name && f.color === color);
      const b = scored.filter((f) => !(f.opening === name && f.color === color));
      if (a.length < 8 || b.length < 8) continue;
      const gap = compare(a.map((f) => f.score!), b.map((f) => f.score!), 0.3);
      if (!gap.below || gap.diff > -0.15) continue;
      const page = PAGES.find(([words]) => name.includes(words))?.[1];
      const ours = content.openings.find((o) => o.id === page && o.side === color);
      out.push({ id: `opening-${color}-${name}`, title: `Your games in the ${name} as ${color === 'white' ? 'White' : 'Black'} go worse than your others.`,
        numbers: `You scored ${pct(mean(a.map((f) => f.score!)))}% in ${a.length} games, ${pct(mean(b.map((f) => f.score!)))}% in the other ${b.length}.`,
        games: ids(a), score: shrink(-gap.diff, a.length) * 60,
        ...(ours ? { button: { label: `Study the ${ours.name}`, route: `/opening/${ours.id}` } } : look) });
    }
  }

  // Short of time.
  const timed = facts.flatMap((f) => (f.trouble && f.trouble.low >= 3 && f.trouble.rest >= 3
    ? [{ f, d: f.trouble.lowErrors / f.trouble.low - f.trouble.restErrors / f.trouble.rest }] : []));
  if (timed.length >= 8) {
    const gap = paired(timed.map((x) => -x.d), 0.1);
    if (gap.below && gap.diff < -0.08) {
      const t = timed.reduce((s, { f: { trouble: x } }) => ({ low: s.low + x!.low, le: s.le + x!.lowErrors, rest: s.rest + x!.rest, re: s.re + x!.restErrors }),
        { low: 0, le: 0, rest: 0, re: 0 });
      out.push({ id: 'time', title: 'You make more mistakes when your clock is low.',
        numbers: `${pct(t.le / t.low)} mistakes per 100 moves under a fifth of the clock, ${pct(t.re / t.rest)} with more time, over ${timed.length} games.`,
        games: ids(timed.filter((x) => x.d > 0).map((x) => x.f)), score: shrink(-gap.diff, timed.length) * 150, ...look });
    }
  }

  return out.sort((a, b) => b.score - a.score);
}
