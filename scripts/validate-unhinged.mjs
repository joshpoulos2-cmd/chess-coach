// Checks content/unhinged/*.mjs and the extra batches of rants in content/unhinged/more. Usage: node scripts/validate-unhinged.mjs [id...]
// Every file is read, so that a line shared between two characters is found; only the ids asked for are reported.
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const at = (p) => new URL(`../${p}`, import.meta.url);
const load = async (p) => (existsSync(at(p)) ? (await import(at(p))).default : []);
const openings = new Set([...(await load('content/openings.mjs')), ...(await load('content/more/openings.mjs'))].map((o) => o.id));
const styles = new Set(readFileSync(at('src/types/content.d.ts'), 'utf8').split('export type Style =')[1].split(';')[0].match(/[a-z]+/g));

const CAST = {
  'duct-tape-dale': ['Duct Tape Dale', 500, 'wild'], 'aunt-brenda': ['Aunt Brenda', 650, 'queen'], 'moon-gary': ['Moon Gary', 800, 'rush'],
  'tower-seven': ['Tower Seven', 950, 'attacker'], 'cryptid-carl': ['Cryptid Carl', 1050, 'knights'],
  'professor-meltdown': ['Professor Meltdown', 1150, 'positional'], 'the-intern': ['The Intern', 1250, 'balanced'],
  'chef-vendetta': ['Chef Vendetta', 1350, 'gambit'], 'deep-state-debbie': ['Deep State Debbie', 1500, 'solid'],
  'captain-static': ['Captain Static', 1650, 'pawnstorm'], 'the-librarian': ['The Librarian', 1850, 'trader'],
  'grandmaster-paranoia': ['Grandmaster Paranoia', 2150, 'endgame'],
};
const REACTIONS = ['youBlunder', 'youMistake', 'youGood', 'youBrilliant', 'iTake', 'youTake', 'iCheck', 'youCheck', 'iAmWinning',
  'iAmLosing', 'youCastle', 'youAreSlow', 'early', 'endgame', 'youWin', 'youLose', 'draw', 'youResign', 'undo'];
const TOPICS = new Set(['space', 'war', 'spies', 'crime', 'food', 'animals', 'science', 'history', 'chess', 'places', 'art', 'sea', 'air',
  'body', 'people', 'sport', 'music', 'odd',
  'ufo', 'coverup', 'assassination', 'ancient', 'cryptid', 'ghosts', 'societies', 'technology', 'disappearances', 'hoax', 'legend', 'money', 'media', 'end-times']);
const WHEN = new Set(['opening', 'development', 'castle', 'centre', 'tactics', 'hanging', 'check', 'trade', 'attack', 'defence', 'pawns',
  'rook', 'knight', 'bishop', 'queen', 'king', 'endgame', 'winning', 'losing', 'time', 'any']);
// Slurs, rot13 so the file does not spell them out.
const BANNED = ['avttre', 'avttn', 'snttbg', 'snt', 'ergneq', 'ergneqrq', 'xvxr', 'fcvp', 'genaal', 'phag', 'jrgonpx', 'tbbx', 'qlxr', 'fcnfgvp']
  .map((w) => w.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 84) % 26) + 97)));
const banned = new RegExp(`\\b(${BANNED.join('|')})s?\\b`, 'i');

const dir = 'content/unhinged';
const all = existsSync(at(dir)) ? readdirSync(at(dir)).filter((f) => f.endsWith('.mjs')).map((f) => f.slice(0, -4)).sort() : [];
const wanted = process.argv.slice(2);
const moreDir = `${dir}/more`;
const batches = existsSync(at(moreDir)) ? readdirSync(at(moreDir)).filter((f) => f.endsWith('.mjs')).sort() : [];
const errors = [];
const lines = new Map();
const rantIds = new Map();
const codes = new Map();
/** Every rant's words, to find one told twice in slightly different words. */
const told = [];
/** The app keeps rants heard as this hash of the id, so two ids may not share one. */
const codeOf = (id) => {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36).padStart(6, '0').slice(-6);
};

/** The checks on one thing said, shared by a character's own file and the extra batches. */
function checks(id, report, bad) {
  /** A line said on screen or aloud. */
  const text = (where, s, max, placeholders = false) => {
    if (typeof s !== 'string' || !s.trim()) return bad(`${where}: missing`);
    if (s.length > max) bad(`${where}: ${s.length} characters, at most ${max}`);
    if (/—/.test(s)) bad(`${where}: em dash`);
    if (/\p{Extended_Pictographic}/u.test(s)) bad(`${where}: emoji`);
    if (banned.test(s)) bad(`${where}: a slur`);
    for (const p of s.match(/\{[^}]*\}?|\}/g) ?? [])
      if (!placeholders || !['{piece}', '{square}', '{san}', '{you}'].includes(p)) bad(`${where}: placeholder ${p} not allowed`);
    const key = s.toLowerCase().replace(/[^a-z0-9{}]+/g, '');
    const other = lines.get(key);
    if (!other) lines.set(key, { id, where });
    else if (report || !wanted.length || wanted.includes(other.id)) errors.push(`${id}: ${where} repeats ${other.id} ${other.where}`);
  };
  const list = (where, v, min) => {
    if (Array.isArray(v) && v.length >= min) return v;
    bad(`${where}: needs ${min} or more, has ${Array.isArray(v) ? v.length : 0}`);
    return Array.isArray(v) ? v : [];
  };

  const rant = (at, r) => {
    const where = `${at}${r?.id ? ` ${r.id}` : ''}`;
    // A short prefix such as dale- will do: what matters is that no two anywhere are the same.
    if (typeof r?.id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)+$/.test(r.id)) bad(`${where}: id must be words joined by hyphens, led by the character's name`);
    else if (rantIds.has(r.id)) bad(`${where}: id also used by ${rantIds.get(r.id)}`);
    else {
      rantIds.set(r.id, `${id} ${at}`);
      if (codes.has(codeOf(r.id))) bad(`${where}: change this id, it hashes like ${codes.get(codeOf(r.id))}`);
      codes.set(codeOf(r.id), r.id);
    }
    if (r?.kind !== 'true' && r?.kind !== 'theory') bad(`${where}: kind must be true or theory`);
    text(`${where}.say`, r?.say, 150);
    text(`${where}.more`, r?.more, 700);
    if (r?.kind === 'theory' && !(typeof r.known === 'string' && r.known.trim())) bad(`${where}: a theory needs "known"`);
    if (!/^https?:\/\/[^\s/]+\.[^\s]+$/.test(r?.source?.url ?? '')) bad(`${where}: no source url`);
    if (!r?.source?.name) bad(`${where}: no source name`);
    if (typeof r?.say === 'string' && typeof r.more === 'string') told.push({ id, report, name: where, say: words(r.say), more: pairs(r.more) });
  };
  return { text, list, rant };
}

const split = (s) => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const words = (s) => new Set(split(s));
const pairs = (s) => new Set(split(s).map((w, i, all) => `${w} ${all[i + 1]}`));
/** Shared part of two sets, from 0 to 1. */
const alike = (a, b) => {
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return n / (a.size + b.size - n || 1);
};

for (const id of all) {
  const report = !wanted.length || wanted.includes(id);
  const bad = (msg) => report && errors.push(`${id}: ${msg}`);
  let d;
  try { d = await load(`${dir}/${id}.mjs`); } catch (e) { bad(`does not load: ${e.message}`); continue; }

  const { text, list, rant } = checks(id, report, bad);

  if (d.id !== id) bad(`id "${d.id}" does not match the file name`);
  const cast = CAST[id];
  if (cast) {
    if (d.name !== cast[0] || d.elo !== cast[1] || d.style !== cast[2]) bad(`name, elo and style must be ${cast.join(', ')}`);
  } else if (id !== 'sample') bad('not in the cast');
  if (!styles.has(d.style)) bad(`unknown style ${d.style}`);
  if (d.group !== 'Unhinged') bad('group must be Unhinged');
  text('blurb', d.blurb, 69);
  for (const side of ['white', 'black'])
    for (const o of list(`openings.${side}`, d.openings?.[side], 0)) if (!openings.has(o)) bad(`openings.${side}: no opening "${o}"`);
  for (const k of ['start', 'win', 'lose']) text(`lines.${k}`, d.lines?.[k], 150);
  const hello = list('hello', d.hello, 6);
  hello.forEach((s, i) => text(`hello[${i}]`, s, 150));
  for (const k of REACTIONS) list(`react.${k}`, d.react?.[k], 8).forEach((s, i) => text(`react.${k}[${i}]`, s, 150, true));
  for (const k of Object.keys(d.react ?? {})) if (!REACTIONS.includes(k)) bad(`react.${k}: unknown list`);
  list('teach', d.teach, 25).forEach((t, i) => {
    if (!WHEN.has(t?.when)) bad(`teach[${i}]: unknown when "${t?.when}"`);
    text(`teach[${i}]`, t?.say, 150);
  });
  list('openers', d.openers, 40).forEach((s, i) => text(`openers[${i}]`, s, 80, true));
  list('closers', d.closers, 40).forEach((s, i) => text(`closers[${i}]`, s, 80, true));
  for (const t of list('topics', d.topics, 1)) if (!TOPICS.has(t)) bad(`topics: unknown topic "${t}"`);
  const rants = list('rants', d.rants, 24);
  rants.forEach((r, i) => rant(`rants[${i}]`, r));
  const theories = rants.filter((r) => r?.kind === 'theory').length;
  if (rants.length && (theories < 7 || rants.length - theories < 11)) bad(`rants: about 14 true and 10 theory, has ${rants.length - theories} and ${theories}`);
}
for (const file of batches) {
  const id = file.replace(/-\d+\.mjs$/, '');
  const report = !wanted.length || wanted.includes(id);
  const bad = (msg) => report && errors.push(`more/${file}: ${msg}`);
  if (id === file || !all.includes(id)) { bad('name it <id>-<number>.mjs, for a character that has a file'); continue; }
  let d;
  try { d = await load(`${moreDir}/${file}`); } catch (e) { bad(`does not load: ${e.message}`); continue; }
  if (!Array.isArray(d) || d.length < 20 || d.length > 30) bad(`needs a list of 20 to 30 rants, has ${Array.isArray(d) ? d.length : 'none'}`);
  if (!Array.isArray(d)) continue;
  const { rant } = checks(id, report, bad);
  d.forEach((r, i) => rant(`more/${file}[${i}]`, r));
  const theories = d.filter((r) => r?.kind === 'theory').length;
  if (d.length === 30 && theories < 10) bad(`at least 10 of 30 should be theory, has ${30 - theories} and ${theories}`);
}
// The same story in other words: most of the hook's words, or much of the telling word for word.
for (let i = 0; i < told.length; i++)
  for (let j = i + 1; j < told.length; j++) {
    const a = told[i], b = told[j];
    if ((a.report || b.report) && (alike(a.say, b.say) > 0.6 || alike(a.more, b.more) > 0.35)) errors.push(`${b.id}: ${b.name} is nearly the same as ${a.id} ${a.name}`);
  }
for (const id of wanted) if (!all.includes(id)) errors.push(`${id}: no file ${dir}/${id}.mjs`);

console.log(errors.length ? errors.join('\n') : `ok: ${wanted.length || all.length} of ${all.length} checked`);
process.exit(errors.length ? 1 : 0);
