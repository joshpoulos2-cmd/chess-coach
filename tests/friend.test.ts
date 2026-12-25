import { describe, expect, it } from 'vitest';
import {
  ALPHABET, CLAIM, cleanName, encode, FriendSession, loadSession, makeCode, myColor, newSession, parseMessage, PROTOCOL,
  readCode, takebackTarget, type Setup,
} from '../src/core/friend';
import { friendRecord, headToHead, saveFriendGame } from '../src/core/friendGames';
import { replay, START_FEN, uciOf } from '../src/core/chess';
import { memoryBackend, Store } from '../src/core/store';

const TOKEN_V = `{"app":"chess-coach-friend","v":${PROTOCOL}`;

interface Packet { at: number; to: 'host' | 'guest'; conn: number; text: string }

/** Two phones and a bad line between them, on a clock we move by hand. */
class World {
  now = 1_700_000_000_000;
  loss = 0;
  dup = 0;
  delay = 0;
  /** No line at all, as when a phone is asleep or out of signal. */
  cut = false;
  asleep = new Set<'host' | 'guest'>();
  /** Nothing reaches this phone, though it can still be heard. */
  deaf: 'host' | 'guest' | null = null;
  private queue: Packet[] = [];
  private conn = 0;
  private dialled = 0;
  private seed: number;
  host!: FriendSession;
  guest!: FriendSession;

  constructor(setup: Partial<Setup> = {}, seed = 1) {
    this.seed = seed;
    const full: Setup = { base: 180, inc: 2, takebacks: true, hostColor: 'white', ...setup };
    this.host = this.make('host', newSession('host', 'ABC234', { name: 'Ann', blitz: 900, rapid: 950 }, full));
    this.guest = this.make('guest', newSession('guest', 'ABC234', { name: 'Ben', blitz: 1100, rapid: 1150 }));
    this.dial();
    this.run(2000);
  }

  rng() {
    this.seed = (this.seed * 48271) % 2147483647;
    return this.seed / 2147483647;
  }

  private make(side: 'host' | 'guest', data: ReturnType<typeof newSession>) {
    const to = side === 'host' ? 'guest' : 'host';
    return new FriendSession(data, {
      send: (conn, text) => {
        if (this.cut || this.deaf === to || this.rng() < this.loss) return;
        const copies = this.rng() < this.dup ? 2 : 1;
        for (let i = 0; i < copies; i++) this.queue.push({ at: this.now + this.rng() * this.delay, to, conn, text });
      },
      close: () => {},
    }, () => {}, this.now);
  }

  dial() {
    this.dialled = this.now;
    this.guest.open(++this.conn, this.now);
  }

  run(ms: number) {
    for (let t = 0; t < ms; t += 100) {
      this.now += 100;
      const due = this.queue.filter((p) => p.at <= this.now);
      this.queue = this.queue.filter((p) => p.at > this.now);
      for (const p of due) if (!this.asleep.has(p.to)) this[p.to].receive(p.conn, p.text, this.now);
      for (const side of ['host', 'guest'] as const) if (!this.asleep.has(side)) this[side].tick(this.now);
      // What the link does: a quiet line is dialled again.
      if (!this.cut && !this.asleep.has('guest') && !this.guest.up(this.now) && this.now - this.dialled > 8000) this.dial();
    }
  }

  /** The app is killed and opened again from what it stored. */
  reload(side: 'host' | 'guest') {
    const stored = loadSession(JSON.stringify(this[side].data));
    expect(stored).not.toBeNull();
    this[side] = this.make(side, stored!);
    if (side === 'guest') this.dial();
  }

  sleep(side: 'host' | 'guest', ms: number) {
    this[side].away();
    this.run(100);
    this.asleep.add(side);
    this.run(ms);
    this.asleep.delete(side);
  }

  get white() { return myColor(this.host.data) === 'white' ? this.host : this.guest; }
  get black() { return this.white === this.host ? this.guest : this.host; }
  get mover() { return this.host.data.game!.moves.length % 2 === 0 ? this.white : this.black; }

  play(...moves: string[]) {
    for (const u of moves) {
      const n = this.host.data.game!.moves.length;
      const s = n % 2 === 0 ? this.white : this.black;
      expect(s.move(u, this.now), `move ${u}`).toBe(true);
      this.run(500);
    }
  }

  same() {
    const [a, b] = [this.host.data.game!, this.guest.data.game!];
    expect(b.moves).toEqual(a.moves);
    expect(b.end).toEqual(a.end);
    expect(b.n).toBe(a.n);
    expect(b.rev).toBe(a.rev);
  }
}

const MATE = ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6', 'h5f7'];

describe('codes and names', () => {
  it('uses six characters with none that look alike', () => {
    expect([...'0O1IL'].some((c) => ALPHABET.includes(c))).toBe(false);
    for (let i = 0; i < 200; i++) expect(readCode(makeCode())).not.toBeNull();
    expect(readCode(' abc-234 ')).toBe('ABC234');
    for (const bad of ['ABC23', 'ABC2345', 'ABC10O', '']) expect(readCode(bad)).toBeNull();
  });
  it('cleans names', () => {
    expect(cleanName('  Ann\n\u202e  Lee  ')).toBe('Ann Lee');
    expect(cleanName('x'.repeat(50))).toHaveLength(20);
    for (const v of ['', '   ', 'you', 42, null]) expect(cleanName(v)).toBe('Friend');
  });
});

describe('the handshake', () => {
  it('admits one guest and swaps names', () => {
    const w = new World();
    expect(w.host.up(w.now) && w.guest.up(w.now)).toBe(true);
    expect(w.host.data.them?.name).toBe('Ben');
    expect(w.guest.data.them?.name).toBe('Ann');
    expect(w.guest.data.token).toBe(w.host.data.token);
    expect([myColor(w.host.data), myColor(w.guest.data)]).toEqual(['white', 'black']);
    expect(w.guest.data.setup).toEqual(w.host.data.setup);
  });

  it('turns a third person and a wrong token away', () => {
    const w = new World();
    const sent: string[] = [];
    w.host.io = { send: (c, t) => { if (c === 99) sent.push(t); }, close: () => {} };
    const line = w.host.line;
    for (const token of [null, 'WRONGTOKEN234567']) {
      w.host.receive(99, encode({ t: 'hello', nonce: 'STRANGER23456789', token, person: { name: 'Cal', blitz: 1, rapid: 1 } }), w.now);
    }
    expect(sent.map((t) => parseMessage(t)?.t)).toEqual(['no', 'no']);
    expect(w.host.line).toBe(line);
    expect(w.host.data.them?.name).toBe('Ben');
  });

  it('tells the older app to update', () => {
    for (const [v, host, reply] of [[PROTOCOL + 1, 'old-me', 'version']] as const) {
      const w = new World();
      const fresh = new FriendSession(newSession('host', 'ABC234', w.host.data.me, w.host.data.setup), w.host.io, () => {}, w.now);
      const sent: string[] = [];
      fresh.io = { send: (_, t) => sent.push(t), close: () => {} };
      fresh.receive(1, JSON.stringify({ app: 'chess-coach-friend', v, t: 'hello' }), w.now);
      expect(fresh.data.refused).toBe(host);
      expect(JSON.parse(sent[0]!)).toMatchObject({ t: 'no', why: reply });
    }
    const guest = new FriendSession(newSession('guest', 'ABC234', { name: 'Ben', blitz: 1, rapid: 1 }), { send: () => {}, close: () => {} }, () => {});
    guest.open(1);
    guest.receive(1, JSON.stringify({ app: 'chess-coach-friend', v: PROTOCOL + 1, t: 'no', why: 'version' }));
    expect(guest.data.refused).toBe('old-me');
  });

  it('survives lost welcomes', () => {
    for (let seed = 2; seed < 12; seed++) {
      const w = new World({}, seed);
      w.loss = 0.6;
      w.reload('guest');
      w.run(60_000);
      w.loss = 0;
      w.run(20_000);
      expect(w.guest.up(w.now)).toBe(true);
    }
  });
});

describe('what arrives', () => {
  const state = (w: World, over: object, o: object = {}) => {
    const g = w.host.data.game!;
    return encode({
      t: 'state', seq: 100_000, u: 0, o: { ...w.guest.data.mine, ...o },
      g: { n: g.n, rev: g.rev, moves: g.moves, w: g.clock?.white ?? 0, b: g.clock?.black ?? 0, end: null, ...over },
    });
  };

  it('drops junk, big messages and unknown kinds', () => {
    for (const raw of [undefined, 5, {}, 'x', '[]', 'null', `${TOKEN_V},"t":"nope"}`, `${TOKEN_V},"t":"away"}`,
      `${TOKEN_V},"t":"away","seq":1.5}`, 'a'.repeat(20_000), encode({ t: 'welcome', nonce: 'x' })])
      expect(parseMessage(raw)).toBeNull();
  });

  it('drops illegal moves, moves out of turn and moves made for us', () => {
    const w = new World();
    const line = w.guest.line!;
    const send = (moves: string[]) => w.host.receive(line, state(w, { moves }), w.now);
    send(['e2e5']);
    expect(w.host.data.game!.moves).toEqual([]);
    // White is the host: a move for white from the guest is put to the player, never just applied.
    w.host.receive(line, state(w, { moves: ['e2e4'] }).replace('"seq":100000', '"seq":100001'), w.now);
    expect(w.host.data.game!.moves).toEqual([]);
    expect(w.host.data.conflict?.moves).toEqual(['e2e4']);
  });

  it('never raises a clock on their word', () => {
    const w = new World();
    w.play('e2e4', 'e7e5', 'g1f3');
    const before = { ...w.host.data.game!.clock! };
    w.host.receive(w.guest.line!, state(w, { w: 9_999_999, b: 9_999_999, moves: [...w.host.data.game!.moves, 'b8c6'] }), w.now);
    const after = w.host.data.game!.clock!;
    expect(after.white).toBe(before.white);
    expect(after.black).toBe(before.black + 2000);
  });

  it('believes no result it cannot check', () => {
    const w = new World();
    w.play('e2e4', 'e7e5');
    const line = w.guest.line!;
    const claims = [
      { result: '0-1', reason: 'mate' }, { result: '0-1', reason: 'resign' }, { result: '0-1', reason: 'claim' },
      { result: '0-1', reason: 'flag' }, { result: '1/2-1/2', reason: 'agreed' }, { result: '*', reason: 'unfinished' },
    ];
    claims.forEach((end, i) => w.host.receive(line, state(w, { end }).replace('"seq":100000', `"seq":${100_000 + i}`), w.now));
    expect(w.host.data.game!.end).toBeNull();
  });

  it('limits the rate', () => {
    const w = new World();
    const line = w.guest.line!;
    for (let i = 0; i < 200; i++) w.host.receive(line, 'junk', w.now);
    const seq = state(w, {}, { say: { k: 500, i: 1 } });
    w.host.receive(line, seq, w.now);
    expect(w.host.data.theirs.say).toBeNull();
    w.host.receive(line, seq, w.now + 2000);
    expect(w.host.data.theirs.say).toEqual({ k: 500, i: 1 });
  });
});

describe('a game', () => {
  it('ends in mate on both phones', () => {
    const w = new World();
    w.play(...MATE);
    w.same();
    expect(w.guest.data.game!.end).toEqual({ result: '1-0', reason: 'mate' });
    expect(w.host.data.seen && w.guest.data.seen).toBe(true);
  });

  it('refuses a move out of turn', () => {
    const w = new World();
    expect(w.black.move('e7e5', w.now)).toBe(false);
  });

  it('gets through a bad line', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const w = new World({ base: 0, inc: 0 }, seed);
      w.loss = 0.35; w.dup = 0.3; w.delay = 2500;
      for (let step = 0; step < 120 && !w.host.data.game!.end; step++) {
        const [a, b] = w.rng() < 0.5 ? [w.host, w.guest] : [w.guest, w.host];
        const r = w.rng();
        const g = a.data.game!;
        if (r < 0.7) {
          const { chess } = replay(START_FEN, g.moves);
          const options = chess.moves({ verbose: true });
          if (options.length) a.move(uciOf(options[Math.floor(w.rng() * options.length)]!), w.now);
        } else if (r < 0.78) a.askTakeback(w.now);
        else if (r < 0.86) a.answerTakeback(w.rng() < 0.7, w.now);
        else if (r < 0.9) a.say(1, w.now);
        else if (r < 0.93) a.offerDraw(w.now);
        else b.answerDraw(false, w.now);
        w.run(100 + Math.floor(w.rng() * 2000));
      }
      w.loss = 0; w.dup = 0; w.delay = 0;
      w.run(30_000);
      w.same();
      expect(w.host.data.conflict, `seed ${seed}`).toBeNull();
      expect(w.guest.data.conflict, `seed ${seed}`).toBeNull();
    }
  }, 60_000);

  it('carries on after either phone reloads', () => {
    const w = new World();
    w.play('e2e4', 'e7e5', 'g1f3');
    w.reload('host');
    w.run(12_000);
    w.play('b8c6');
    w.reload('guest');
    w.run(3000);
    w.play('f1c4', 'g8f6');
    w.same();
    expect(w.host.data.game!.moves).toHaveLength(6);
  });

  it('notices a line that only works one way, and mends it', () => {
    for (const deaf of ['host', 'guest'] as const) {
      const w = new World({ base: 0 });
      w.play('e2e4');
      w.deaf = deaf;
      if (deaf === 'host') {
        // The one who is not being heard finds out, though the other's messages keep arriving.
        w.run(13_000);
        expect(w.guest.up(w.now)).toBe(false);
      }
      w.run(20_000);
      expect(w.host.up(w.now), deaf).toBe(false);
      expect(w.guest.up(w.now), deaf).toBe(false);
      w.deaf = null;
      w.run(20_000);
      expect(w.host.up(w.now) && w.guest.up(w.now)).toBe(true);
    }
  });

  it('delivers a last move made just before the line dropped', () => {
    const w = new World();
    w.play('e2e4');
    w.cut = true;
    w.black.move('e7e5', w.now);
    w.run(30_000);
    expect(w.host.data.game!.moves).toEqual(['e2e4']);
    w.cut = false;
    w.run(12_000);
    w.same();
    expect(w.host.data.game!.moves).toHaveLength(2);
  });

  it('asks when the two copies disagree', () => {
    const w = new World({ base: 0 });
    w.play('e2e4', 'e7e5');
    w.cut = true;
    w.guest.data.game!.moves = ['e2e4', 'c7c5'];
    w.cut = false;
    w.run(4000);
    expect(w.host.data.conflict).not.toBeNull();
    expect(w.white.move('g1f3', w.now)).toBe(false);
    w.host.adopt(w.now);
    w.run(4000);
    w.same();
    expect(w.host.data.conflict ?? w.guest.data.conflict).toBeNull();
  });
});

describe('clocks', () => {
  it('runs after both first moves, and only for the side to move', () => {
    const w = new World({ base: 60, inc: 0 });
    w.run(10_000);
    expect(w.host.left('white')).toBe(60_000);
    w.play('e2e4', 'e7e5');
    w.run(10_000);
    expect(w.white.left('white')).toBeLessThan(51_000);
    expect(w.black.left('white')).toBeLessThan(52_000);
    expect(w.black.left('black')).toBe(60_000);
  });

  it('falls on the owner and both agree', () => {
    const w = new World({ base: 20, inc: 0 });
    w.play('e2e4', 'e7e5');
    w.run(25_000);
    w.same();
    expect(w.guest.data.game!.end).toEqual({ result: '0-1', reason: 'flag' });
    expect(w.guest.left('white')).toBe(0);
  });

  it('keeps running on a locked phone, counted down on the other one, and they agree after', () => {
    const w = new World({ base: 600, inc: 0 });
    w.play('e2e4', 'e7e5');
    expect(w.white).toBe(w.host);
    w.sleep('host', 60_000);
    expect(w.guest.left('white')).toBeLessThan(540_000);
    w.run(3000);
    expect(w.host.left('white')).toBeLessThan(537_000);
    expect(Math.abs(w.host.left('white') - w.guest.left('white'))).toBeLessThan(500);
    expect(w.guest.left('black')).toBe(600_000);
  });

  it('loses on time on waking if it ran out while locked', () => {
    const w = new World({ base: 60, inc: 0 });
    w.play('e2e4', 'e7e5');
    w.sleep('host', 90_000);
    // The one waiting sees nothing left, but leaves the flag to the phone that knows.
    expect(w.guest.left('white')).toBe(0);
    expect(w.guest.data.game!.end).toBeNull();
    w.run(5000);
    w.same();
    expect(w.host.data.game!.end).toEqual({ result: '0-1', reason: 'flag' });
  });

  it('loses on time after being swiped away and opened again', () => {
    const w = new World({ base: 60, inc: 0 });
    w.play('e2e4', 'e7e5');
    w.asleep.add('host');
    w.run(90_000);
    w.asleep.delete('host');
    w.reload('host');
    w.run(5000);
    w.same();
    expect(w.guest.data.game!.end).toEqual({ result: '0-1', reason: 'flag' });
  });

  it('charges a move made with no signal only up to when it was made', () => {
    const w = new World({ base: 600, inc: 0 });
    w.play('e2e4', 'e7e5');
    w.cut = true;
    w.run(20_000);
    expect(w.white.move('g1f3', w.now)).toBe(true);
    w.run(100_000);
    // Black has not had the move, so black's clock has not started.
    expect(w.black.left('black')).toBe(600_000);
    w.cut = false;
    w.run(15_000);
    w.same();
    for (const s of [w.host, w.guest]) {
      expect(s.left('white')).toBeGreaterThan(578_000);
      expect(s.left('white')).toBeLessThan(581_000);
    }
    expect(w.black.left('black')).toBeLessThan(600_000);
    expect(w.black.left('black')).toBeGreaterThan(584_000);
  });

  it('keeps the times as they stood when the game ends', () => {
    const w = new World({ base: 600, inc: 0 });
    w.play('e2e4', 'e7e5');
    w.run(20_000);
    w.black.resign(w.now);
    w.run(1000);
    w.same();
    for (const s of [w.host, w.guest]) expect(s.left('white')).toBeLessThan(581_000);
  });
});

describe('resign, draw and takeback', () => {
  it('resigns, even while the line is down', () => {
    const w = new World();
    w.play('e2e4');
    w.cut = true;
    w.run(8000);
    w.guest.resign(w.now);
    w.cut = false;
    w.run(12_000);
    w.same();
    expect(w.host.data.game!.end).toEqual({ result: '1-0', reason: 'resign' });
  });

  it('agrees a draw, or declines it', () => {
    const w = new World();
    w.play('e2e4', 'e7e5');
    w.host.offerDraw(w.now);
    w.run(500);
    expect(w.guest.drawOffered()).toBe(true);
    w.guest.answerDraw(false, w.now);
    w.run(500);
    expect(w.host.drawPending()).toBe(false);
    w.play('g1f3', 'b8c6');
    w.host.offerDraw(w.now);
    w.run(500);
    w.guest.answerDraw(true, w.now);
    w.run(500);
    w.same();
    expect(w.host.data.game!.end).toEqual({ result: '1/2-1/2', reason: 'agreed' });
  });

  it('accepts a draw that was offered before the offerer moved on', () => {
    const w = new World({ base: 0 });
    w.play('e2e4', 'e7e5');
    w.white.offerDraw(w.now);
    w.run(500);
    w.delay = 1000;
    w.white.move('g1f3', w.now);
    w.black.answerDraw(true, w.now);
    w.run(8000);
    w.same();
    expect(w.host.data.game!.end?.reason).toBe('agreed');
  });

  it('takes back to the asker', () => {
    expect([takebackTarget(3, 'white'), takebackTarget(3, 'black'), takebackTarget(1, 'black')]).toEqual([2, 1, -1]);
    const w = new World();
    w.play('e2e4', 'e7e5', 'g1f3');
    w.black.askTakeback(w.now);
    w.run(500);
    expect(w.white.takebackOffered()).toBe(true);
    w.white.answerTakeback(true, w.now);
    w.run(1000);
    w.same();
    expect(w.host.data.game!.moves).toEqual(['e2e4']);
    w.play('c7c5');
    w.same();
  });

  it('takes back when the asker moved just as it was accepted', () => {
    const w = new World({ base: 0 });
    w.play('e2e4', 'e7e5');
    // Black's move has been answered: white to move, and black asks to take back e5.
    w.black.askTakeback(w.now);
    w.run(500);
    w.delay = 800;
    w.white.answerTakeback(true, w.now);
    w.black.move('e7e6', w.now);
    w.white.move('g1f3', w.now);
    w.run(10_000);
    w.same();
  });

  it('does not offer takebacks when the game was made without them', () => {
    const w = new World({ takebacks: false });
    w.play('e2e4', 'e7e5');
    expect(w.host.canAskTakeback()).toBe(false);
  });

  it('settles on one result when both act at once', () => {
    for (const act of [
      (w: World) => { w.host.resign(w.now); w.guest.resign(w.now); },
      (w: World) => { w.white.offerDraw(w.now); w.run(500); w.black.answerDraw(true, w.now); w.white.resign(w.now); },
      (w: World) => { w.delay = 500; w.white.move('h5f7', w.now); w.black.resign(w.now); },
    ]) {
      const w = new World({ base: 0 });
      w.play(...MATE.slice(0, 6));
      act(w);
      w.run(8000);
      w.same();
      expect(w.host.data.game!.end).not.toBeNull();
    }
  });
});

describe('a friend who does not come back', () => {
  it('lets the one still there claim after five minutes, and the other accepts it later', () => {
    const w = new World({ base: 0 });
    w.play('e2e4', 'e7e5');
    w.host.away();
    w.cut = true;
    w.asleep.add('guest');
    w.run(CLAIM - 10_000);
    expect(w.host.claimable(w.now)).toBe(false);
    w.run(20_000);
    expect(w.host.claimable(w.now)).toBe(true);
    w.host.claim(w.now);
    w.cut = false;
    w.asleep.delete('guest');
    w.run(15_000);
    w.same();
    expect(w.guest.data.game!.end).toEqual({ result: '1-0', reason: 'claim' });
  });

  it('saves as unfinished instead', () => {
    const w = new World({ base: 0 });
    w.play('e2e4', 'e7e5');
    w.cut = true;
    w.run(CLAIM + 10_000);
    w.host.saveUnfinished(w.now);
    w.cut = false;
    w.run(15_000);
    w.same();
    expect(w.guest.data.game!.end).toEqual({ result: '*', reason: 'unfinished' });
  });

  it('does not count time before a reload as waiting', () => {
    const w = new World({ base: 0 });
    w.play('e2e4', 'e7e5');
    w.cut = true;
    w.asleep.add('host');
    w.run(CLAIM * 2);
    w.asleep.delete('host');
    w.reload('host');
    w.run(2000);
    expect(w.host.claimable(w.now)).toBe(false);
  });
});

describe('rematch', () => {
  it('swaps colours and starts clean, over a bad line', () => {
    const w = new World();
    w.play(...MATE);
    w.loss = 0.4; w.delay = 1500;
    w.guest.rematch(w.now);
    w.run(8000);
    expect(w.host.rematchOffered()).toBe(true);
    w.host.rematch(w.now);
    w.run(20_000);
    w.loss = 0; w.delay = 0;
    w.run(5000);
    w.same();
    expect(w.host.data.game).toMatchObject({ n: 2, moves: [], end: null });
    expect([myColor(w.host.data), myColor(w.guest.data)]).toEqual(['black', 'white']);
    w.play('d2d4', 'd7d5');
    w.same();
  });
});

describe('saving', () => {
  it('saves once per phone, leaves the bot game and Elo alone, and scores head to head', async () => {
    const store = new Store(memoryBackend());
    await store.commit((tx) => tx.current({
      id: 'bot-game', startedAt: 1, userColor: 'white', botElo: 800, coach: false, rated: true, startFen: START_FEN, moves: ['e2e4'],
    }));
    const elo = JSON.stringify(store.data.profile.elo);
    const w = new World();
    expect(saveFriendGame(store, w.host.data)).toBeNull();
    w.play(...MATE);
    await saveFriendGame(store, w.host.data);
    expect(saveFriendGame(store, w.host.data)).toBeNull();
    const games = Object.values(store.data.games);
    expect(games).toHaveLength(1);
    expect(games[0]).toMatchObject({ source: 'friend', white: 'You', black: 'Ben', result: '1-0', rated: false, control: '180+2' });
    expect(store.data.current?.id).toBe('bot-game');
    expect(JSON.stringify(store.data.profile.elo)).toBe(elo);
    expect(store.data.log).toHaveLength(0);
    expect(headToHead(games)).toEqual([{ name: 'Ben', won: 1, lost: 0, drawn: 0 }]);
    expect(friendRecord(w.guest.data)).toMatchObject({ white: 'Ann', black: 'You', userColor: 'black' });
  });
});

describe('bad moments', () => {
  it('reads a pasted invitation', () => {
    expect(readCode('https://example.test/app/#/friend/abc234')).toBe('ABC234');
    expect(readCode('Tap http://x.test/#/friend/ABC234 then type your name')).toBe('ABC234');
    expect(readCode('https://example.test/#/friend/')).toBeNull();
  });

  it('gives each session its own name at the broker, kept over a reload', () => {
    const a = newSession('host', 'ABC234', { name: 'Ann', blitz: 1, rapid: 1 });
    expect(a.line).toMatch(/^[A-Z0-9]{16}$/);
    expect(loadSession(JSON.stringify(a))!.line).toBe(a.line);
  });

  it('starts one rematch when both ask at once', () => {
    const w = new World();
    w.play(...MATE);
    w.delay = 700;
    w.host.rematch(w.now);
    w.guest.rematch(w.now);
    w.run(10_000);
    w.same();
    expect(w.host.data.game).toMatchObject({ n: 2, moves: [], end: null });
    expect([myColor(w.host.data), myColor(w.guest.data)]).toEqual(['black', 'white']);
  });

  it('does not count our own time without a network as waiting for them', () => {
    const w = new World({ base: 0 });
    w.play('e2e4', 'e7e5');
    w.cut = true;
    w.run(CLAIM + 10_000);
    w.host.returned(w.now);
    expect(w.host.claimable(w.now)).toBe(false);
    w.run(CLAIM);
    expect(w.host.claimable(w.now)).toBe(true);
  });
});
