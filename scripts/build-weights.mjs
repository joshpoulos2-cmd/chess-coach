// How often master games play each reply the openings know, for opening practice.
// Writes src/content/replyWeights.json: position key -> { san: games }. Positions already
// there are not asked again, so run it after adding lines. Plain GET, one request a second.
import { Chess } from 'chess.js';
import fs from 'node:fs';

const root = new URL('..', import.meta.url);
const load = async (p) => (fs.existsSync(new URL(p, root)) ? (await import(new URL(p, root).href)).default : null);
const base = await load('content/openings.mjs');
const more = (await load('content/more/openings.mjs')) ?? [];
const extra = (await load('content/more/lines.mjs')) ?? {};
const openings = [...base, ...more.filter((m) => !base.some((b) => b.id === m.id))]
  .map((o) => (extra[o.id] ? { ...o, lines: [...o.lines, ...extra[o.id]] } : o));

const plain = (san) => san.replace(/[+#]/g, '');
/** Opponent-to-move positions where some line set has a choice. */
const wanted = new Map();
for (const o of openings) {
  const tree = new Map();
  for (const line of o.lines) {
    const chess = new Chess();
    for (const word of line.pgn.replace(/\{[^}]*\}/g, ' ').split(/\s+/)) {
      const san = word.replace(/^\d+\.+/, '');
      if (!san || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(san)) continue;
      const key = chess.fen().split(' ').slice(0, 4).join(' ');
      const theirs = key.split(' ')[1] !== o.side[0];
      const made = chess.move(san);
      if (theirs) (tree.get(key) ?? tree.set(key, new Set()).get(key)).add(plain(made.san));
    }
  }
  for (const [key, sans] of tree) {
    if (sans.size < 2) continue;
    wanted.set(key, new Set([...(wanted.get(key) ?? []), ...sans]));
  }
}

const out = new URL('src/content/replyWeights.json', root);
const have = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : {};
const todo = [...wanted].filter(([key, sans]) => !have[key] || [...sans].some((s) => !(s in have[key])));
console.log(`${wanted.size} positions with a choice, ${todo.length} to ask`);
for (const [i, [key, sans]] of todo.entries()) {
  await new Promise((r) => setTimeout(r, 1000));
  const url = `https://explorer.lichess.ovh/masters?fen=${encodeURIComponent(`${key} 0 1`)}&moves=30&topGames=0`;
  const res = await fetch(url);
  if (!res.ok) {
    console.log(`Stopped: HTTP ${res.status} after ${i} requests.`);
    break;
  }
  const games = new Map((await res.json()).moves.map((m) => [plain(m.san), m.white + m.draws + m.black]));
  have[key] = Object.fromEntries([...sans].map((s) => [s, games.get(s) ?? 0]));
  fs.writeFileSync(out, `${JSON.stringify(have)}\n`);
}
console.log(`${Object.keys(have).length} positions saved`);
