/**
 * Playing a friend: the protocol between the two phones. Pure, so it can be tested against a channel
 * that loses, repeats, delays and reorders messages.
 *
 * Messages carry the whole game, not single events, and each side only ever moves its own copy forward.
 * A lost message is made good by the next one. Nothing that arrives is trusted.
 */
import { Chess } from 'chess.js';
import { replay, START_FEN, tryMove, uciOf } from './chess';
import { flagResult, isFree, newClock, press, remaining } from './clock';
import type { Clock, Color, Result } from './types';

/** Raise when an older app could no longer follow. The envelope (app, v, t) must never change. */
export const PROTOCOL = 1;
const APP = 'chess-coach-friend';

/** No 0, O, 1, I or L. */
export const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
export const CODE_LENGTH = 6;
export const peerId = (code: string) => `${APP}-${code}`;

function randomText(length: number): string {
  let out = '';
  // Bytes past the last whole run of the alphabet are thrown away, so every letter is equally likely.
  const limit = 256 - (256 % ALPHABET.length);
  while (out.length < length)
    for (const b of crypto.getRandomValues(new Uint8Array(length)))
      if (b < limit && out.length < length) out += ALPHABET[b % ALPHABET.length];
  return out;
}
export const makeCode = () => randomText(CODE_LENGTH);
export const SECRET_LENGTH = 16;
/** The long secret an invitation link may carry after its code. A typed code has none. */
export function readSecret(text: string): string | undefined {
  const found = /#\/friend\/[a-z0-9]+\/([a-z0-9]+)/i.exec(text)?.[1]?.toUpperCase();
  return found && cleanSecret(found);
}
export const cleanSecret = (s: string | undefined) =>
  (s?.length === SECRET_LENGTH && [...s].every((c) => ALPHABET.includes(c)) ? s : undefined);
/** A code as typed, or a whole invitation pasted in. */
export function readCode(text: string): string | null {
  const linked = /#\/friend\/([a-z0-9]+)/i.exec(text)?.[1];
  const code = (linked ?? text).toUpperCase().replace(/[\s-]/g, '');
  return code.length === CODE_LENGTH && [...code].every((c) => ALPHABET.includes(c)) ? code : null;
}

export const PHRASES = ['Good luck', 'Nice move', 'One moment', 'Good game'];

export const NAME_LENGTH = 20;
export function cleanName(value: unknown): string {
  const name = typeof value === 'string'
    // Control and direction characters would garble the screen.
    ? [...value.replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, NAME_LENGTH).join('').trim() : '';
  return !name || name.toLowerCase() === 'you' ? 'Friend' : name;
}

/** The one rule for the clocks, as the app states it. */
export const CLOCK_RULE = 'Your clock runs from when your friend’s move reaches your phone until you move, even with the screen locked or no signal.';

/** base and inc in seconds; base 0 means no clock. */
export interface Setup { base: number; inc: number; takebacks: boolean; hostColor: Color }
export interface Person { name: string; blitz: number; rapid: number }
export type Reason = 'mate' | 'stalemate' | 'repetition' | 'material' | 'fifty'
  | 'resign' | 'flag' | 'agreed' | 'claim' | 'unfinished';
export interface End { result: Result; reason: Reason }
interface Offer { k: number; rev: number; ply: number }
export interface Offers {
  draw: Offer | null;
  takeback: Offer | null;
  /** The game number this side wants to start. */
  again: number;
  /** Highest offer this side has turned down. */
  noDraw: number;
  noTakeback: number;
  say: { k: number; i: number } | null;
}
/** rev counts takebacks, so a shorter list with a higher rev is newer. */
export interface GameState { n: number; rev: number; moves: string[]; clock: Clock | null; end: End | null }

/** Everything a phone keeps, so that a reload or a sleeping phone changes nothing. */
export interface SessionData {
  v: number;
  role: 'host' | 'guest';
  code: string;
  /** In the invitation link, for a relay that cannot be read by guessing the code. Never sent. */
  secret?: string;
  me: Person;
  them: Person | null;
  setup: Setup | null;
  /** Names the pair of players; saved games are named after it. */
  sid: string | null;
  /** Given by the host; needed to come back. */
  token: string | null;
  /** The guest's own secret, so a lost welcome can be asked for again. */
  nonce: string | null;
  /** The guest has shown that it holds the token. */
  confirmed: boolean;
  game: GameState | null;
  mine: Offers;
  theirs: Offers;
  /** Counter for offers and phrases. */
  k: number;
  /** Time spent on the turn at ply usedPly. */
  used: number;
  usedPly: number;
  /**
   * When that turn's clock started, by this phone's own time. Time is reckoned from this, never counted
   * up, so a locked, closed or offline phone loses none of it. Null while we do not know that the other
   * side has the move to answer.
   */
  since?: number | null;
  seq: number;
  heardAt: number;
  /** The line was down long enough for the other side to claim the game. */
  longGap: boolean;
  /** Their moves, when they do not follow from ours. The player decides. */
  conflict: { rev: number; moves: string[] } | null;
  /** They have the result of this game. */
  seen: boolean;
  refused: null | 'full' | 'old-me' | 'old-them';
  /** Lets this phone take its own place at the broker back at once, after a reload or a new network. */
  line?: string;
}

const noOffers = (): Offers => ({ draw: null, takeback: null, again: 0, noDraw: 0, noTakeback: 0, say: null });

export function newSession(role: 'host' | 'guest', code: string, me: Person, setup: Setup | null = null, secret?: string): SessionData {
  return {
    v: PROTOCOL, role, code, secret: role === 'host' ? randomText(SECRET_LENGTH) : secret, me, them: null, setup, sid: null, token: null, nonce: role === 'guest' ? randomText(16) : null,
    confirmed: false, game: null, mine: noOffers(), theirs: noOffers(), k: 0, used: 0, usedPly: 0, since: null, seq: 0, heardAt: 0,
    longGap: false, conflict: null, seen: false, refused: null, line: randomText(16),
  };
}

/** A stored session, or null if it cannot be used. */
export function loadSession(text: string | null): SessionData | null {
  try {
    const d = JSON.parse(text ?? 'null') as SessionData | null;
    if (!d || d.v !== PROTOCOL || !readCode(d.code) || !d.me || !d.mine || !d.theirs) return null;
    if (d.game && !(d.setup && d.them && replay(START_FEN, d.game.moves).sans.length === d.game.moves.length)) return null;
    return d;
  } catch { return null; }
}

export const other = (c: Color): Color => (c === 'white' ? 'black' : 'white');
export const colorAt = (ply: number): Color => (ply % 2 === 0 ? 'white' : 'black');
/** Colours swap with every rematch. */
export function myColor(d: SessionData): Color {
  const host = d.setup!.hostColor;
  const first = d.role === 'host' ? host : other(host);
  return d.game!.n % 2 === 1 ? first : other(first);
}
export const gameId = (d: SessionData) => `friend-${d.sid}-${d.game!.n}`;

const freshClock = (s: Setup): Clock | null => (s.base ? newClock({ base: s.base, inc: s.inc }, 0) : null);
const freshGame = (s: Setup, n: number): GameState => ({ n, rev: 0, moves: [], clock: freshClock(s), end: null });

/** Where a takeback asked for at this ply leaves the game: the asker to move. -1 if they have not moved. */
export function takebackTarget(ply: number, asker: Color): number {
  let n = ply - 1;
  while (n >= 0 && colorAt(n) !== asker) n--;
  return n;
}

export function boardEnd(moves: string[]): End | null {
  const { chess } = replay(START_FEN, moves);
  if (chess.isCheckmate()) return { result: chess.turn() === 'w' ? '0-1' : '1-0', reason: 'mate' };
  if (!chess.isDraw()) return null;
  const reason = chess.isStalemate() ? 'stalemate' : chess.isThreefoldRepetition() ? 'repetition'
    : chess.isInsufficientMaterial() ? 'material' : 'fifty';
  return { result: '1/2-1/2', reason };
}

const winFor = (c: Color): Result => (c === 'white' ? '1-0' : '0-1');
/** When both phones ended the game at once, the higher rank stands; a tie goes to the host. */
const RANK: Record<Reason, number> = {
  mate: 5, stalemate: 5, repetition: 5, material: 5, fifty: 5, resign: 4, flag: 3, agreed: 2, claim: 1, unfinished: 1,
};

const isPrefix = (short: string[], long: string[]) => short.length <= long.length && short.every((m, i) => long[i] === m);

/** Every move legal and written the one way. */
function legal(moves: string[]): boolean {
  const c = new Chess(START_FEN);
  return moves.every((u) => { const m = tryMove(c, u); return !!m && uciOf(m) === u; });
}

// What arrives ---------------------------------------------------------------

export const MAX_BYTES = 16_000;
const MAX_PLIES = 1200;
const MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

/** a is the last message of ours they have had. Older apps do not send it. */
type Wire = { g: { n: number; rev: number; moves: string[]; w: number; b: number; end: End | null }; o: Offers; u: number; a?: number };
export type Message =
  | { t: 'hello'; nonce: string; token: string | null; person: Person }
  | { t: 'welcome'; nonce: string; token: string; sid: string; setup: Setup; person: Person }
  | { t: 'no'; why: 'full' | 'version' }
  | ({ t: 'state'; seq: number } & Wire)
  | { t: 'away'; seq: number }
  | { t: 'other-version'; v: number };

const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const int = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): v is number =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const word = (v: unknown): v is string => typeof v === 'string' && /^[A-Z0-9]{8,32}$/.test(v);
const color = (v: unknown): v is Color => v === 'white' || v === 'black';

function person(v: unknown): Person | null {
  if (!obj(v) || typeof v.name !== 'string' || !int(v.blitz, 0, 4000) || !int(v.rapid, 0, 4000)) return null;
  return { name: cleanName(v.name), blitz: v.blitz, rapid: v.rapid };
}
function setup(v: unknown): Setup | null {
  if (!obj(v) || !int(v.base, 0, 10_800) || !int(v.inc, 0, 180) || typeof v.takebacks !== 'boolean' || !color(v.hostColor)) return null;
  return { base: v.base, inc: v.inc, takebacks: v.takebacks, hostColor: v.hostColor };
}
const offer = (v: unknown): Offer | null | undefined => (v === null ? null
  : obj(v) && int(v.k, 1) && int(v.rev) && int(v.ply, 0, MAX_PLIES) ? { k: v.k, rev: v.rev, ply: v.ply } : undefined);
function offers(v: unknown): Offers | null {
  if (!obj(v) || !int(v.again) || !int(v.noDraw) || !int(v.noTakeback)) return null;
  const draw = offer(v.draw), takeback = offer(v.takeback), s = v.say;
  const say = s === null ? null : obj(s) && int(s.k, 1) && int(s.i, 0, PHRASES.length - 1) ? { k: s.k, i: s.i } : undefined;
  if (draw === undefined || takeback === undefined || say === undefined) return null;
  return { draw, takeback, say, again: v.again, noDraw: v.noDraw, noTakeback: v.noTakeback };
}
function end(v: unknown): End | null | undefined {
  if (v === null) return null;
  if (!obj(v) || !['1-0', '0-1', '1/2-1/2', '*'].includes(v.result as string) || !Object.hasOwn(RANK, v.reason as string)) return undefined;
  return { result: v.result as Result, reason: v.reason as Reason };
}

/** A checked message, or null to drop it. Only the fields named here survive. */
export function parseMessage(raw: unknown): Message | null {
  if (typeof raw !== 'string' || raw.length > MAX_BYTES) return null;
  let m: unknown;
  try { m = JSON.parse(raw); } catch { return null; }
  if (!obj(m) || m.app !== APP || !int(m.v, 1)) return null;
  if (m.v !== PROTOCOL) return { t: 'other-version', v: m.v };
  switch (m.t) {
    case 'hello': {
      const p = person(m.person);
      if (!p || !word(m.nonce) || !(m.token === null || word(m.token))) return null;
      return { t: 'hello', nonce: m.nonce, token: m.token, person: p };
    }
    case 'welcome': {
      const p = person(m.person), s = setup(m.setup);
      if (!p || !s || !word(m.nonce) || !word(m.token) || !word(m.sid)) return null;
      return { t: 'welcome', nonce: m.nonce, token: m.token, sid: m.sid, setup: s, person: p };
    }
    case 'no': return m.why === 'full' || m.why === 'version' ? { t: 'no', why: m.why } : null;
    case 'away': return int(m.seq, 1) ? { t: 'away', seq: m.seq } : null;
    case 'state': {
      const g = m.g, o = offers(m.o);
      if (!int(m.seq, 1) || !obj(g) || !o || !int(m.u)) return null;
      const e = end(g.end);
      if (e === undefined || !int(g.n, 1) || !int(g.rev) || !int(g.w) || !int(g.b)) return null;
      const moves = g.moves;
      if (!Array.isArray(moves) || moves.length > MAX_PLIES || !moves.every((u) => typeof u === 'string' && MOVE.test(u))) return null;
      return { t: 'state', seq: m.seq, u: m.u, a: int(m.a) ? m.a : undefined, o, g: { n: g.n, rev: g.rev, moves: moves as string[], w: g.w, b: g.b, end: e } };
    }
    default: return null;
  }
}

export const encode = (body: object) => JSON.stringify({ app: APP, v: PROTOCOL, ...body });

// The session ----------------------------------------------------------------

export const BEAT = 1500;
/** Silence for this long means the line is down. */
export const DOWN = 6000;
export const CLAIM = 5 * 60_000;
/** We hear them, but nothing we send has been confirmed for this long: our side of the line is dead. */
export const CONFIRM = 10_000;
/** The same on a relay, where a free service carries every message and so there are far fewer. */
export const SLOW = { beat: 10_000, hello: 3_000, down: 25_000, confirm: 35_000 };

export interface Io {
  send(conn: number, text: string): void;
  close(conn: number): void;
  /** True for a line that goes by a relay. */
  slow?(conn: number): boolean;
}

export class FriendSession {
  /** The one connection we talk on. */
  private conn: number | null = null;
  /** The handshake on it is done. */
  private authed = false;
  private peerAway = false;
  private lastSeq = 0;
  private visible = true;
  /** The newest of our messages they say they have, and when that last moved on. */
  private acked = 0;
  /** They have answered on this line, so it carries both ways. A greeting alone does not show that. */
  private answered = false;
  private confirmedAt = 0;
  private lastTick: number;
  private sentAt = 0;
  private presentSince: number;
  private buckets = new Map<number, { left: number; at: number }>();

  constructor(public data: SessionData, public io: Io, private changed: () => void, now = Date.now()) {
    this.lastTick = now;
    this.presentSince = now;
    // Stored by an app that counted time up: carry on from what it had counted.
    const g = data.game;
    if (data.since === undefined) data.since = g && data.usedPly === g.moves.length && colorAt(data.usedPly) === myColor(data) ? now - data.used : null;
  }

  private get slow() { return this.conn !== null && !!this.io.slow?.(this.conn); }

  /** Hearing them while they have stopped hearing us. */
  unheard(now = Date.now()) {
    return this.conn !== null && this.authed && !this.peerAway && !!this.confirmedAt && now - this.confirmedAt > (this.slow ? SLOW.confirm : CONFIRM);
  }

  // The line -----------------------------------------------------------------

  /** The connection in use, if any. */
  get line() { return this.conn; }

  /** A connection opened. The guest speaks first. */
  open(conn: number, now = Date.now()) {
    if (this.data.role !== 'guest') return;
    this.conn = conn;
    this.authed = false;
    this.peerAway = false;
    this.lastSeq = 0;
    this.confirmedAt = 0;
    this.answered = false;
    this.hello(now);
  }

  closed(conn: number) {
    this.buckets.delete(conn);
    if (conn !== this.conn) return;
    this.conn = null;
    this.authed = false;
    this.changed();
  }

  up(now = Date.now()) {
    return this.conn !== null && this.authed && this.answered && !this.peerAway && now - this.data.heardAt < (this.slow ? SLOW.down : DOWN) && !this.unheard(now);
  }

  setVisible(visible: boolean, now = Date.now()) {
    if (visible === this.visible) return;
    this.tick(now);
    this.visible = visible;
    if (visible) {
      this.presentSince = now;
      this.lastTick = now;
      this.confirmedAt = 0;
      this.send(now);
    } else this.away();
    this.changed();
  }

  /** A line has just come back to life: say where we are without waiting for the next beat. */
  nudge(now = Date.now()) { if (this.visible) this.send(now); }

  /** Our own network came back: time spent without one is not time spent waiting for them. */
  returned(now = Date.now()) { this.presentSince = now; }

  /** Tell the other phone we are going, so it does not take our silence for a fault. */
  away() {
    if (this.conn !== null && this.authed) this.io.send(this.conn, encode({ t: 'away', seq: ++this.data.seq }));
  }

  private hello(now: number) {
    this.sentAt = now;
    const { nonce, token, me } = this.data;
    this.io.send(this.conn!, encode({ t: 'hello', nonce, token, person: me }));
  }

  private send(now: number) {
    if (this.conn === null) return;
    if (!this.authed) { if (this.data.role === 'guest') this.hello(now); return; }
    const d = this.data;
    const g = d.game!;
    this.sentAt = now;
    this.io.send(this.conn, encode({
      t: 'state', seq: ++d.seq, a: this.lastSeq, u: Math.round(d.used), o: d.mine,
      g: { n: g.n, rev: g.rev, moves: g.moves, w: Math.round(g.clock?.white ?? 0), b: Math.round(g.clock?.black ?? 0), end: g.end },
    }));
  }

  private allow(conn: number, now: number) {
    const b = this.buckets.get(conn) ?? { left: 40, at: now };
    b.left = Math.min(40, b.left + (Math.max(0, now - b.at) / 1000) * 10);
    b.at = now;
    this.buckets.set(conn, b);
    if (b.left < 1) return false;
    b.left--;
    return true;
  }

  receive(conn: number, raw: unknown, now = Date.now()) {
    if (!this.allow(conn, now)) return;
    const m = parseMessage(raw);
    if (!m) return;
    const d = this.data;
    if (d.role === 'host') {
      if (m.t === 'other-version') {
        this.io.send(conn, encode({ t: 'no', why: 'version' }));
        if (!d.confirmed) d.refused = m.v < PROTOCOL ? 'old-them' : 'old-me';
        this.changed();
        return;
      }
      if (m.t === 'hello') return this.admit(conn, m, now);
    }
    if (conn !== this.conn) return;
    if (d.role === 'guest') {
      if (m.t === 'other-version') { d.refused = m.v < PROTOCOL ? 'old-them' : 'old-me'; this.changed(); return; }
      if (m.t === 'no') {
        // Only a phone that has not joined can be turned away.
        if (!this.authed) { d.refused = m.why === 'full' ? 'full' : 'old-me'; this.changed(); }
        return;
      }
      if (m.t === 'welcome') return this.welcomed(m, now);
    }
    if (!this.authed || (m.t !== 'state' && m.t !== 'away')) return;
    if (m.seq <= this.lastSeq) return;
    this.lastSeq = m.seq;
    this.heard(now);
    this.answered = true;
    if (m.t === 'state' && m.a !== undefined && (m.a > this.acked || !this.confirmedAt)) {
      this.acked = m.a;
      this.confirmedAt = now;
    }
    if (m.t === 'away') this.peerAway = true;
    else {
      this.peerAway = false;
      d.confirmed = true;
      this.merge(m, now);
    }
    this.changed();
  }

  private heard(now: number) {
    if (this.data.heardAt && now - this.data.heardAt >= CLAIM - 30_000) this.data.longGap = true;
    this.data.heardAt = now;
  }

  private admit(conn: number, m: Extract<Message, { t: 'hello' }>, now: number) {
    const d = this.data;
    if (d.token === null) {
      d.token = randomText(16);
      d.sid = randomText(12);
      d.nonce = m.nonce;
      d.game = freshGame(d.setup!, 1);
      d.refused = null;
    } else if (m.token !== d.token && !(m.token === null && !d.confirmed && m.nonce === d.nonce)) {
      this.io.send(conn, encode({ t: 'no', why: 'full' }));
      this.io.close(conn);
      return;
    }
    d.them = m.person;
    if (conn !== this.conn) {
      if (this.conn !== null) this.io.close(this.conn);
      this.conn = conn;
      this.lastSeq = 0;
      this.confirmedAt = 0;
      this.answered = false;
    }
    this.authed = true;
    this.peerAway = false;
    this.heard(now);
    this.io.send(conn, encode({ t: 'welcome', nonce: m.nonce, token: d.token, sid: d.sid, setup: d.setup, person: d.me }));
    this.send(now);
    this.changed();
  }

  private welcomed(m: Extract<Message, { t: 'welcome' }>, now: number) {
    const d = this.data;
    // Someone else answering on this code does not hold our token.
    if (m.nonce !== d.nonce || (d.token !== null && (m.token !== d.token || m.sid !== d.sid))) return;
    d.token = m.token;
    d.sid = m.sid;
    d.them = m.person;
    d.setup ??= m.setup;
    d.game ??= freshGame(d.setup, 1);
    d.refused = null;
    this.peerAway = false;
    this.heard(now);
    if (!this.authed) {
      this.authed = true;
      this.send(now);
    }
    this.changed();
  }

  // Taking in their copy of the game ------------------------------------------

  private merge(m: Extract<Message, { t: 'state' }>, now: number) {
    const d = this.data;
    const their = m.g;
    if (d.game!.end && their.n === d.game!.n + 1 && d.mine.again === their.n) this.startNext();
    const g = d.game!;
    if (their.n !== g.n) {
      // They are still on the last game and may be waiting for our yes.
      if (their.n === g.n - 1) d.theirs.again = m.o.again;
      return;
    }
    d.theirs = m.o;
    d.seen = their.end !== null;
    const before = g.moves.length;
    const moves = g.moves;

    if (their.end && this.acceptEnd(their.end, their.moves, m.o)) { /* the game is over */ }
    else if (!g.end) this.mergeMoves(their.rev, their.moves, now);

    if (!g.end || their.end) this.mergeClock(before, their.moves.length, their.w, their.b);
    if (colorAt(g.moves.length) !== myColor(d) && their.moves.length === g.moves.length && !g.end) {
      // They have the move, so their clock is running: count it down here from their figure.
      d.used = Math.min(m.u, g.clock?.[colorAt(g.moves.length)] ?? 0);
      d.since = now - d.used;
      d.usedPly = g.moves.length;
    }
    if (!g.end && g.moves !== moves) g.end = boardEnd(g.moves);
    if (d.mine.again === g.n + 1 && d.theirs.again === g.n + 1 && g.end) this.startNext();
    // Answer at once when something of ours changed, so the other side is not left a beat behind.
    if (d.game!.moves.length !== before) this.send(now);
  }

  /** Their moves, if they follow from ours. */
  private mergeMoves(rev: number, moves: string[], now: number) {
    const d = this.data;
    const g = d.game!;
    const me = myColor(d);
    const disagree = () => { if (legal(moves)) d.conflict = { rev, moves }; };
    if (rev < g.rev) return;
    if (rev > g.rev) {
      const asked = d.mine.takeback;
      const target = asked && asked.rev === g.rev ? takebackTarget(asked.ply, me) : -1;
      if (rev === g.rev + 1 && target >= 0 && moves.length === target && isPrefix(moves, g.moves)) {
        g.moves = moves;
        g.rev = rev;
        this.newTurn(now);
        d.conflict = null;
      } else disagree();
      return;
    }
    if (isPrefix(moves, g.moves)) { d.conflict = null; return; }
    // Longer and following from ours: theirs wins, unless it has moves we are said to have made.
    const mineIncluded = moves.slice(g.moves.length).some((_, i) => colorAt(g.moves.length + i) === me);
    if (!isPrefix(g.moves, moves) || mineIncluded) return disagree();
    if (!legal(moves)) return;
    g.moves = moves;
    d.longGap = false;
    d.conflict = null;
    this.newTurn(now);
  }

  /** Their clock can only be lowered by what they say, apart from the increment their moves earn. */
  private mergeClock(before: number, theirPlies: number, w: number, b: number) {
    const d = this.data;
    const g = d.game!;
    const clock = g.clock;
    if (!clock || theirPlies !== g.moves.length) return;
    const them = other(myColor(d));
    let earned = 0;
    for (let ply = before; ply < g.moves.length; ply++) if (colorAt(ply) === them && !isFree(clock, ply)) earned += clock.inc;
    clock[them] = Math.min(clock[them] + earned, them === 'white' ? w : b);
  }

  private acceptEnd(end: End, moves: string[], o: Offers): boolean {
    const d = this.data;
    const g = d.game!;
    const me = myColor(d);
    const them = other(me);
    if (g.end && (RANK[end.reason] < RANK[g.end.reason]
      || (RANK[end.reason] === RANK[g.end.reason] && d.role === 'host')
      || (end.reason === g.end.reason && end.result === g.end.result))) return false;
    // Stopping without a result harms nobody once the two copies disagree, or after the long wait.
    // Their final moves must otherwise be ours, fewer of ours, or ours with their own added.
    const follows = isPrefix(moves, g.moves)
      || (isPrefix(g.moves, moves) && moves.slice(g.moves.length).every((_, i) => colorAt(g.moves.length + i) === them) && legal(moves));
    if (end.reason === 'unfinished') {
      if (end.result !== '*' || (follows && !d.longGap && !d.conflict)) return false;
      this.bank();
      if (follows) g.moves = moves;
      g.end = end;
      d.conflict = null;
      return true;
    }
    if (!follows) return false;
    let ok = false;
    if (end.reason === 'resign') ok = end.result === winFor(me);
    else if (end.reason === 'flag')
      ok = !!g.clock && colorAt(moves.length) === them && !isFree(g.clock, moves.length)
        && end.result === flagResult(replay(START_FEN, moves).chess.fen(), them);
    else if (end.reason === 'agreed') ok = end.result === '1/2-1/2' && !!d.mine.draw && o.noDraw < d.mine.draw.k;
    else if (end.reason === 'claim') ok = d.longGap && end.result === winFor(them);
    else {
      const real = boardEnd(moves);
      ok = real?.reason === end.reason && real.result === end.result;
    }
    if (!ok) return false;
    this.bank();
    g.moves = moves;
    g.end = end;
    d.conflict = null;
    return true;
  }

  private startNext() {
    const d = this.data;
    const n = d.game!.n + 1;
    d.game = freshGame(d.setup!, n);
    d.mine = { ...noOffers(), again: d.mine.again };
    d.theirs = { ...noOffers(), again: d.theirs.again };
    d.used = 0;
    d.usedPly = 0;
    d.since = null;
    d.seen = false;
    d.longGap = false;
    d.conflict = null;
  }

  /** Our clock starts as the move reaches us. Theirs waits until they say they have it. */
  private newTurn(now: number) {
    const d = this.data;
    d.used = 0;
    d.usedPly = d.game!.moves.length;
    d.since = colorAt(d.usedPly) === myColor(d) ? now : null;
  }

  // Time ---------------------------------------------------------------------

  /** A clock is going down. The line has nothing to do with it. */
  running() {
    const d = this.data;
    const g = d.game;
    return !!g?.clock && !g.end && !d.conflict && !isFree(g.clock, g.moves.length) && d.since != null && d.usedPly === g.moves.length;
  }

  /** Time left as it should be shown. */
  left(side: Color): number {
    const g = this.data.game;
    if (!g?.clock) return 0;
    const onMove = !g.end && colorAt(g.moves.length) === side && this.data.usedPly === g.moves.length;
    return remaining(g.clock, side, onMove ? this.data.used : 0);
  }

  tick(now = Date.now()) {
    const gap = now - this.lastTick;
    this.lastTick = now;
    // Frozen by the phone: we were not here, so none of it counts. Longer than any timer throttling.
    if (gap > 90_000) this.presentSince = now;
    // Nothing we sent could be confirmed while we were frozen.
    if (gap > 5000) this.confirmedAt = 0;
    const d = this.data;
    const g = d.game;
    if (this.running()) {
      // A phone clock set back hands nothing back: count on from what was already spent.
      if (now - d.since! < d.used) d.since = now - d.used;
      d.used = now - d.since!;
      // Only the phone of the player to move calls the flag: it alone knows when they moved.
      if (colorAt(g!.moves.length) === myColor(d) && this.left(myColor(d)) <= 0) this.flag(now);
      this.changed();
    }
    const beat = !this.slow ? BEAT : this.authed ? SLOW.beat : SLOW.hello;
    if (this.visible && now - this.sentAt >= beat) this.send(now);
  }

  private flag(now: number) {
    const g = this.data.game!;
    const me = myColor(this.data);
    g.clock![me] = 0;
    this.data.used = 0;
    this.finish({ result: flagResult(replay(START_FEN, g.moves).chess.fen(), me), reason: 'flag' }, now);
  }

  // What the player does -------------------------------------------------------

  /** The clocks stop where they stand. */
  private bank() {
    const g = this.data.game!;
    if (!g.clock || g.end) return;
    const side = colorAt(g.moves.length);
    g.clock[side] = this.left(side);
    this.data.used = 0;
  }

  private finish(end: End, now: number) {
    this.bank();
    this.data.game!.end = end;
    this.data.conflict = null;
    this.data.seen = false;
    this.send(now);
    this.changed();
  }

  private live() {
    const g = this.data.game;
    return g && !g.end ? g : null;
  }

  move(uci: string, now = Date.now()): boolean {
    this.tick(now);
    const d = this.data;
    const g = this.live();
    // A move needs no line: it is made now, on our own clock, and delivered when the line is back.
    if (!g || d.conflict || colorAt(g.moves.length) !== myColor(d)) return false;
    const { chess } = replay(START_FEN, g.moves);
    const m = tryMove(chess, uci);
    if (!m) return false;
    if (g.clock) {
      const next = press(g.clock, myColor(d), g.moves.length, d.usedPly === g.moves.length ? d.used : 0);
      if (!next) { this.flag(now); return false; }
      g.clock = next;
    }
    g.moves = [...g.moves, uciOf(m)];
    // Moving on turns their offer down.
    if (d.theirs.draw) d.mine.noDraw = Math.max(d.mine.noDraw, d.theirs.draw.k);
    this.newTurn(now);
    g.end = boardEnd(g.moves);
    this.send(now);
    this.changed();
    return true;
  }

  resign(now = Date.now()) {
    if (this.live()) this.finish({ result: winFor(other(myColor(this.data))), reason: 'resign' }, now);
  }

  drawOffered() {
    const { theirs, mine } = this.data;
    return !!this.live() && !!theirs.draw && theirs.draw.k > mine.noDraw;
  }
  drawPending() {
    const { theirs, mine } = this.data;
    return !!this.live() && !!mine.draw && theirs.noDraw < mine.draw.k;
  }
  canOfferDraw() {
    const g = this.live();
    // Once per position, so it cannot be used to pester.
    return !!g && g.moves.length >= 2 && !this.drawPending() && !this.drawOffered() && this.data.mine.draw?.ply !== g.moves.length;
  }
  offerDraw(now = Date.now()) {
    const d = this.data;
    if (!this.canOfferDraw()) return;
    d.mine.draw = { k: ++d.k, rev: d.game!.rev, ply: d.game!.moves.length };
    this.send(now);
    this.changed();
  }
  answerDraw(yes: boolean, now = Date.now()) {
    if (!this.drawOffered()) return;
    if (yes) return this.finish({ result: '1/2-1/2', reason: 'agreed' }, now);
    this.data.mine.noDraw = this.data.theirs.draw!.k;
    this.send(now);
    this.changed();
  }

  takebackOffered() {
    const { theirs, mine, setup } = this.data;
    const g = this.live();
    const t = theirs.takeback;
    return !!g && !!setup?.takebacks && !!t && t.k > mine.noTakeback && t.rev === g.rev && t.ply === g.moves.length
      && takebackTarget(t.ply, other(myColor(this.data))) >= 0;
  }
  takebackPending() {
    const { theirs, mine } = this.data;
    const g = this.live();
    const t = mine.takeback;
    return !!g && !!t && theirs.noTakeback < t.k && t.rev === g.rev && g.moves.length <= t.ply + 1;
  }
  canAskTakeback() {
    const g = this.live();
    return !!g && !!this.data.setup?.takebacks && !this.data.conflict && !this.takebackPending()
      && takebackTarget(g.moves.length, myColor(this.data)) >= 0;
  }
  askTakeback(now = Date.now()) {
    const d = this.data;
    if (!this.canAskTakeback()) return;
    d.mine.takeback = { k: ++d.k, rev: d.game!.rev, ply: d.game!.moves.length };
    this.send(now);
    this.changed();
  }
  answerTakeback(yes: boolean, now = Date.now()) {
    if (!this.takebackOffered()) return;
    const d = this.data;
    const g = d.game!;
    if (yes) {
      // Time we have already spent on our own turn stays spent.
      this.tick(now);
      if (g.end) return;
      if (colorAt(g.moves.length) === myColor(d)) this.bank();
      g.moves = g.moves.slice(0, takebackTarget(d.theirs.takeback!.ply, other(myColor(d))));
      g.rev++;
      this.newTurn(now);
    } else d.mine.noTakeback = d.theirs.takeback!.k;
    this.send(now);
    this.changed();
  }

  rematchOffered() {
    const g = this.data.game;
    return !!g?.end && this.data.theirs.again === g.n + 1;
  }
  rematchPending() {
    const g = this.data.game;
    return !!g?.end && this.data.mine.again === g.n + 1;
  }
  rematch(now = Date.now()) {
    const d = this.data;
    if (!d.game?.end) return;
    d.mine.again = d.game.n + 1;
    if (d.theirs.again === d.mine.again) this.startNext();
    this.send(now);
    this.changed();
  }

  say(i: number, now = Date.now()) {
    if (!this.data.game || !PHRASES[i]) return;
    this.data.mine.say = { k: ++this.data.k, i };
    this.send(now);
    this.changed();
  }

  /** How long we have sat here waiting for them. */
  waited(now = Date.now()) {
    return this.up(now) ? 0 : now - Math.max(this.data.heardAt, this.presentSince);
  }
  claimable(now = Date.now()) {
    return !!this.live() && this.waited(now) >= CLAIM;
  }
  /** A win needs a game both sides had started. */
  claim(now = Date.now()) {
    if (this.claimable(now) && this.data.game!.moves.length >= 2) this.finish({ result: winFor(myColor(this.data)), reason: 'claim' }, now);
  }
  /** Stop without a result: after the long wait, or when the two copies disagree. */
  saveUnfinished(now = Date.now()) {
    if (this.live() && (this.claimable(now) || this.data.conflict)) this.finish({ result: '*', reason: 'unfinished' }, now);
  }
  /** Settle a disagreement their way. */
  adopt(now = Date.now()) {
    const d = this.data;
    const c = d.conflict;
    const g = this.live();
    if (!c || !g) return;
    g.moves = c.moves;
    g.rev = c.rev;
    d.conflict = null;
    this.newTurn(now);
    g.end = boardEnd(g.moves);
    this.send(now);
    this.changed();
  }
}
