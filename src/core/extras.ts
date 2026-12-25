/**
 * What the app keeps outside the database and a backup should still carry: the game two people are playing
 * on one phone, and the names typed on the import screen.
 *
 * The game with a friend is left out on purpose. It is one seat in a game that lives on two phones, and a
 * copy restored on a second phone would claim the same seat.
 */
import { loadTable, readTable, writeTable, type Table } from './local';
import { keep } from './owner';

export const NAME_SOURCES = ['chesscom', 'lichess', 'pgn'] as const;
type NameSource = (typeof NAME_SOURCES)[number];
export interface Extras { table?: Table; names?: Partial<Record<NameSource, string>> }

export const nameKey = (source: NameSource) => `user-${source}`;
const goodName = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 200;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const left = (v: unknown) => v === null || num(v);
const REASONS = ['mate', 'stalemate', 'repetition', 'material', 'fifty', 'resign', 'flag', 'agreed', 'claim', 'unfinished'];

/** Stricter than loadTable, which only reads what this app wrote itself: a file can hold anything. */
function goodTable(v: unknown): Table | null {
  if (!isObj(v) || typeof v.id !== 'string' || !Array.isArray(v.players) || v.players.length !== 2
    || !v.players.every((p) => isObj(p) && typeof p.name === 'string' && typeof p.time === 'string')
    || (v.white !== 0 && v.white !== 1) || !['turn', 'flat', 'still'].includes(v.board as string)
    || !Array.isArray(v.moves) || !v.moves.every((m) => typeof m === 'string')
    || !isObj(v.left) || !left(v.left.white) || !left(v.left.black)
    || !isObj(v.timer) || !num(v.timer.used) || ![null, 'undo', 'draw'].includes(v.asking as null)
    || typeof v.paused !== 'boolean' || typeof v.scored !== 'boolean' || ![null, 'white', 'black'].includes(v.mine as null)) return null;
  const end = v.end;
  if (end !== null && !(isObj(end) && ['1-0', '0-1', '1/2-1/2', '*'].includes(end.result as string) && REASONS.includes(end.reason as string))) return null;
  return loadTable(JSON.stringify(v));
}

/** Whatever of the extras part can be used. A damaged piece is dropped and the rest kept; never throws. */
export function parseExtras(raw: unknown): Extras {
  const out: Extras = {};
  if (!isObj(raw)) return out;
  try {
    const table = goodTable(raw.table);
    if (table) out.table = table;
  } catch { /* left out */ }
  const names = raw.names;
  if (isObj(names)) {
    const good = NAME_SOURCES.flatMap((s) => (goodName(names[s]) ? [[s, names[s]] as const] : []));
    if (good.length) out.names = Object.fromEntries(good);
  }
  return out;
}

export function readExtras(): Extras {
  try {
    const table = readTable();
    const names = Object.fromEntries(NAME_SOURCES.map((s) => [s, localStorage.getItem(nameKey(s))]));
    return parseExtras({ table, names });
  } catch { return {}; }
}

/** Puts back what a restored backup carried. What it does not carry is left as it is. */
export function applyExtras({ table, names }: Extras) {
  try {
    for (const s of NAME_SOURCES) if (names?.[s]) keep(nameKey(s), names[s]);
    const here = readTable();
    // A game still being played here is never thrown away for an older one.
    if (table && !(here && !here.end)) writeTable(table);
  } catch { /* storage full or blocked: the progress itself has been restored */ }
}
