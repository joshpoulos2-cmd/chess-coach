// Checks what each unit says before its first question.  node scripts/validate-intros.mjs [track ...]
import { readdirSync } from 'fs';
const LIMITS = { idea: [18, 45], why: [12, 32], slip: [8, 24], keep: [5, 16] };
// tactics.mjs, tactics2.mjs and so on belong together, in content/tracks and in content/intros alike.
const names = (dir) => readdirSync(new URL(`../content/${dir}`, import.meta.url)).filter((f) => f.endsWith('.mjs')).map((f) => f.slice(0, -4));
const filesOf = (dir, t) => names(dir).filter((f) => f.replace(/\d$/, '') === t).sort();
const TRACKS = Object.fromEntries(['tactics', 'calculation', 'middlegame', 'strategy', 'attack', 'endgames'].map((t) => [t, filesOf('tracks', t)]));
const BAD = [[/\u2014|\u2013/, 'a long dash'], [/\b(he|she|his|her|him|hers)\b/i, 'he or she'], [/!/, 'an exclamation mark'], [/\b(color|center|defense|offense|favorite|maneuver|analyze|practiced)\b/i, 'American spelling'],
  [/\b(powerful|crucial|essential|master|unlock|dive|amazing|simply|just remember|key to)\b/i, 'filler or hype'], [/\b[a-h][1-8]\b/, 'a square name: the words must hold for any position']];
const words = (s) => s.trim().split(/\s+/).length;
let bad = 0; const say = (m) => { bad++; console.log(m); };
// Openings: keyed by opening id, with a note on every line. Square names are allowed there.
async function openings() {
  const { Chess } = await import('chess.js');
  const load = async (f) => (await import(`../content/${f}.mjs`));
  const base = (await load('openings')).default, more = (await load('more/openings')).default;
  const extra = (await load('more/lines')).default, depth = (await load('depth/index')).lines;
  const list = [...base, ...more.filter((m) => !base.some((b) => b.id === m.id))]
    .map((o) => ({ ...o, lines: [...o.lines, ...(extra[o.id] ?? []), ...(depth[o.id] ?? [])] }));
  const intros = (await load('intros/openings')).default;
  const keeps = new Map(); let explained = 0, lines = 0, noWhy = 0;
  for (const id of Object.keys(intros)) if (!list.some((o) => o.id === id)) say(`${id}: no such opening`);
  for (const o of list) {
    for (const [i, l] of o.lines.entries()) {
      // The same reading of a line as parseAnnotated: a comment explains the move just before it, unless it is a "?" question.
      const chess = new Chess(), moves = [];
      for (const [, comment, word] of l.pgn.matchAll(/\{([^}]*)\}|([^\s{}]+)/g)) {
        if (comment !== undefined) { if (moves.length && !comment.trim().startsWith('?')) moves.at(-1).why = comment.trim(); }
        else if (!/^\d+\.+$|^(1-0|0-1|1\/2-1\/2|\*)$/.test(word)) { const turn = chess.turn(); moves.push({ san: chess.move(word.replace(/^\d+\.+/, '')).san, turn, why: '' }); }
      }
      for (const m of moves) if (m.turn === o.side[0] && !m.why) { noWhy++; say(`${o.id}/${i}: no reason for ${m.san}`); }
    }
    const x = intros[o.id];
    if (!x) { say(`${o.id}: not explained`); continue; }
    explained++;
    check(o.id, x, keeps, BAD.filter(([, what]) => !what.startsWith('a square')));
    for (const i of Object.keys(x.lines ?? {})) if (!o.lines[i]) say(`${o.id}.lines.${i}: no such line`);
    for (const i of o.lines.keys()) {
      const s = x.lines?.[i] ?? ''; const n = s ? words(s) : 0;
      if (n < 12 || n > 35) say(`${o.id}.lines.${i}: ${n} words, wanted 12 to 35`); else lines++;
      if (s) sentence(`${o.id}.lines.${i}`, s, BAD.filter(([, what]) => !what.startsWith('a square')));
    }
  }
  console.log(`openings: ${explained} of ${list.length} explained, ${lines} lines noted, ${noWhy} learner moves without a reason`);
}
function sentence(id, s, rules) { if (!/[.?]$/.test(s)) say(`${id}: no full stop: "${s}"`); for (const [re, what] of rules) if (re.test(s)) say(`${id}: ${what} in "${s}"`); }
function check(id, x, keeps, rules) {
  for (const [k, [lo, hi]] of Object.entries(LIMITS)) { const n = words(x[k] ?? ''); if (!x[k] || n < lo || n > hi) say(`${id}.${k}: ${n} words, wanted ${lo} to ${hi}`); }
  if (!Array.isArray(x.spot) || x.spot.length < 2 || x.spot.length > 3) say(`${id}.spot: wanted 2 or 3 lines`);
  for (const s of x.spot ?? []) if (words(s) < 4 || words(s) > 16) say(`${id}.spot: ${words(s)} words in "${s}"`);
  for (const s of [x.idea, x.why, x.slip, x.keep, ...(x.spot ?? [])]) if (s) sentence(id, s, rules);
  if (keeps.has(x.keep)) say(`${id}: same "keep" as ${keeps.get(x.keep)}`); keeps.set(x.keep, id);
}
for (const t of process.argv.slice(2).length ? process.argv.slice(2) : [...Object.keys(TRACKS), 'openings']) {
  if (t === 'openings') { await openings(); continue; }
  const intros = Object.assign({}, ...(await Promise.all(filesOf('intros', t).map((f) => import(`../content/intros/${f}.mjs`)))).map((m) => m.default));
  const units = (await Promise.all(TRACKS[t].map((f) => import(`../content/tracks/${f}.mjs`)))).flatMap((m) => (m.default.sections ?? m.default).flatMap((s) => s.units));
  const ids = new Set(units.map((u) => u.id)); let missing = 0; const keeps = new Map();
  for (const id of Object.keys(intros)) if (!ids.has(id)) say(`${id}: no such unit`);
  for (const u of units) {
    const x = intros[u.id];
    if (!x) { missing++; bad++; continue; }
    // A unit about a fixed structure may name its squares.
    check(u.id, x, keeps, x.named ? BAD.filter(([, what]) => !what.startsWith('a square')) : BAD);
  }
  console.log(`${t}: ${units.length - missing} of ${units.length} units explained`);
}
process.exit(bad ? 1 : 0);
