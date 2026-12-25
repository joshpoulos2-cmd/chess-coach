import { describe, expect, it } from 'vitest';
import { cleanSecret, FriendSession, newSession, readCode, readSecret, SLOW, type SessionData } from '../src/core/friend';
import { Relay, RELAY_LINE, type Socket } from '../src/core/friendRelay';
import { makeKeys, seal, unseal } from '../src/core/friendSeal';
import { connectPacket, packetReader, publishPacket, readPublish, subscribePacket, type Packet } from '../src/core/mqtt';

const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

describe('the MQTT bytes', () => {
  it('writes the packets as the standard sets them out', () => {
    expect([...connectPacket('ab', 60)]).toEqual([0x10, 14, 0, 4, ...ascii('MQTT'), 4, 2, 0, 60, 0, 2, ...ascii('ab')]);
    expect([...subscribePacket(1, ['a/b'])]).toEqual([0x82, 8, 0, 1, 0, 3, ...ascii('a/b'), 0]);
    expect([...publishPacket('t', Uint8Array.of(9))]).toEqual([0x30, 4, 0, 1, ascii('t')[0], 9]);
  });
  it('reads long messages that arrive in pieces, or several at once', () => {
    const payload = new Uint8Array(20_000).map((_, i) => i);
    const one = publishPacket('topic', payload);
    const got: Packet[] = [];
    const read = packetReader((p) => got.push(p));
    const stream = Uint8Array.from([...one, 0xd0, 0, ...one]);
    for (let i = 0; i < stream.length; i += 777) expect(read(stream.slice(i, i + 777))).toBe(true);
    expect(got.map((p) => p.kind)).toEqual([3, 13, 3]);
    expect(readPublish(got[2]!)).toEqual({ topic: 'topic', payload });
  });
  it('gives up on a stream that makes no sense, and drops a cut off message', () => {
    expect(packetReader(() => {})(Uint8Array.of(0x30, 255, 255, 255, 255, 1))).toBe(false);
    expect(packetReader(() => {})(Uint8Array.of(0x30, 0xff, 0xff, 0x7f))).toBe(false);
    expect(readPublish({ kind: 3, flags: 0, body: Uint8Array.of(0, 9, 1) })).toBeNull();
  });
});

describe('the sealing', () => {
  it('opens only with the same code, secret and topic', async () => {
    const keys = await makeKeys('ABC234', undefined, 10);
    const box = await seal(keys, keys.toHost, ['a', 'b', 1, 'Ann e2e4']);
    expect(await unseal(keys, keys.toHost, box)).toEqual(['a', 'b', 1, 'Ann e2e4']);
    expect(await unseal(keys, keys.toGuest, box)).toBeNull();
    expect(await unseal(await makeKeys('ABC235', undefined, 10), keys.toHost, box)).toBeNull();
    expect(await unseal(await makeKeys('ABC234', 'SECRETSECRET2345', 10), keys.toHost, box)).toBeNull();
    box[box.length - 1]! ^= 1;
    expect(await unseal(keys, keys.toHost, box)).toBeNull();
    expect(await unseal(keys, keys.toHost, Uint8Array.of(1, 2, 3))).toBeNull();
  });
  it('shows neither names nor the code, and never repeats itself', async () => {
    const keys = await makeKeys('ABC234', undefined, 10);
    const a = await seal(keys, keys.toHost, 'Ann ABC234'), b = await seal(keys, keys.toHost, 'Ann ABC234');
    expect(a).not.toEqual(b);
    expect(String.fromCharCode(...a) + keys.toHost).not.toMatch(/Ann|ABC234/);
  });
  it('reads the secret from a whole invitation only', () => {
    const link = 'https://x.test/app/#/friend/ABC234/SECRETSECRET2345';
    expect([readCode(link), readSecret(link)]).toEqual(['ABC234', 'SECRETSECRET2345']);
    expect(readSecret('ABC234')).toBeUndefined();
    expect(readSecret('https://x.test/#/friend/ABC234')).toBeUndefined();
    expect(cleanSecret('short')).toBeUndefined();
    expect(newSession('host', 'ABC234', { name: 'A', blitz: 1, rapid: 1 }).secret).toSatisfy((s: string) => cleanSecret(s) === s);
  });
});

/** A broker in memory that speaks just enough MQTT. */
class Broker {
  down = false;
  log: { topic: string; payload: Uint8Array }[] = [];
  private subs = new Map<Socket, string[]>();
  open = (): Socket => {
    const ws: Socket = {
      binaryType: '', onopen: null, onmessage: null, onclose: null, onerror: null,
      send: (bytes) => { if (!this.down) read(bytes.slice()); },
      close: () => { this.subs.delete(ws); },
    };
    const give = (...b: number[]) => ws.onmessage?.({ data: Uint8Array.from(b).buffer });
    const read = packetReader((p) => {
      if (p.kind === 1) give(0x20, 2, 0, 0);
      else if (p.kind === 8) {
        const topics: string[] = [];
        for (let at = 2; at < p.body.length;) {
          const n = (p.body[at]! << 8) | p.body[at + 1]!;
          topics.push(new TextDecoder().decode(p.body.subarray(at + 2, at + 2 + n)));
          at += n + 3;
        }
        this.subs.set(ws, topics);
        give(0x90, 3, 0, 1, 0);
      } else if (p.kind === 3) {
        const m = readPublish(p)!;
        this.log.push(m);
        this.publish(m.topic, m.payload);
      }
    });
    queueMicrotask(() => { if (!this.down) ws.onopen?.(); });
    return ws;
  };
  publish(topic: string, payload: Uint8Array) {
    for (const [ws, topics] of this.subs)
      if (topics.includes(topic)) ws.onmessage?.({ data: publishPacket(topic, payload).buffer });
  }
  kill() {
    this.down = true;
    for (const ws of [...this.subs.keys()]) ws.onclose?.();
    this.subs.clear();
  }
}

const person = (name: string) => ({ name, blitz: 800, rapid: 800 });

interface Side { session: FriendSession; relay: Relay }

/** Two phones, the brokers between them and, when `direct` is set, a direct line too. */
class World {
  now = 1_700_000_000_000;
  brokers = [new Broker(), new Broker()];
  direct = false;
  private queue: (() => void)[] = [];
  host!: Side;
  guest!: Side;
  sent = 0;

  constructor(public typed = false) {
    const h = newSession('host', 'ABC234', person('Ann'), { base: 180, inc: 2, takebacks: true, hostColor: 'white' });
    this.host = this.make(h);
    this.guest = this.make(newSession('guest', 'ABC234', person('Ben'), null, typed ? undefined : h.secret));
  }

  make(data: SessionData): Side {
    const to = data.role === 'host' ? 'guest' : 'host';
    const session: FriendSession = new FriendSession(data, {
      send: (id, text) => {
        this.sent++;
        if (id >= RELAY_LINE) relay.send(id, text);
        else this.queue.push(() => { if (this.direct) this[to].session.receive(id, text, this.now); });
      },
      close: (id) => { if (id >= RELAY_LINE) relay.close(id); },
      slow: (id) => id >= RELAY_LINE,
    }, () => {}, this.now);
    const relay: Relay = new Relay(data.role, data.code, data.secret, {
      line: (id) => session.open(id, this.now),
      data: (id, text) => session.receive(id, text, this.now),
      lost: (id) => session.closed(id),
      ready: () => session.nudge(this.now),
    }, { brokers: ['a', 'b'], rounds: 10, open: (url) => this.brokers[url === 'a' ? 0 : 1]!.open() });
    return { session, relay };
  }

  async settle() {
    for (let i = 0; i < 4; i++) {
      for (const s of [this.host, this.guest]) await s.relay.idle();
      await new Promise((r) => setTimeout(r, 0));
      for (const f of this.queue.splice(0)) f();
    }
  }

  async run(ms: number, step = 500) {
    for (let t = 0; t < ms; t += step) {
      this.now += step;
      for (const s of [this.host, this.guest]) {
        s.relay.tick(this.now);
        s.session.tick(this.now);
      }
      // What the link does with a quiet relay line.
      const g = this.guest.session;
      if (g.line !== null && g.line >= RELAY_LINE && !g.up(this.now) && this.now - g.data.heardAt > SLOW.down + 2000) this.guest.relay.close(g.line);
      await this.settle();
    }
  }

  async relayUp() {
    for (const s of [this.host, this.guest]) s.relay.start(this.now);
    await this.settle();
    await this.run(2000);
  }

  get up() { return this.host.session.up(this.now) && this.guest.session.up(this.now); }

  async play(...moves: string[]) {
    for (const u of moves) {
      const s = this.host.session.data.game!.moves.length % 2 === 0 ? this.host : this.guest;
      expect(s.session.move(u, this.now), u).toBe(true);
      await this.run(500);
      this.same();
    }
  }

  same() { expect(this.guest.session.data.game!.moves).toEqual(this.host.session.data.game!.moves); }
}

const MATE = ['e2e4', 'e7e5', 'd1h5', 'b8c6', 'f1c4', 'g8f6', 'h5f7'];

describe('a game over the relay', () => {
  it.each([false, true])('is played to mate (code typed: %s)', async (typed) => {
    const w = new World(typed);
    await w.relayUp();
    expect(w.up).toBe(true);
    await w.play(...MATE);
    expect(w.guest.session.data.game!.end).toEqual({ result: '1-0', reason: 'mate' });
  });

  it('sends far less while nothing happens, and stays up', async () => {
    const w = new World();
    await w.relayUp();
    w.sent = 0;
    for (let i = 0; i < 12; i++) { await w.run(5000); expect(w.up).toBe(true); }
    // A minute: about one in ten seconds each way, against forty each on a direct line.
    expect(w.sent).toBeLessThanOrEqual(16);
  });

  it('notices a phone that goes, and takes it back after a reload, either way round', async () => {
    const w = new World();
    await w.relayUp();
    await w.play('e2e4', 'e7e5');
    for (const side of ['guest', 'host'] as const) {
      const stored = JSON.stringify(w[side].session.data);
      w[side].relay.stop();
      await w.run(SLOW.down + 1000);
      const other = side === 'host' ? w.guest : w.host;
      expect(other.session.up(w.now)).toBe(false);
      w[side] = w.make(JSON.parse(stored) as SessionData);
      w[side].relay.start(w.now);
      await w.settle();
      await w.run(40_000);
      expect(w.up, side).toBe(true);
      await w.play(...(side === 'guest' ? ['g1f3', 'b8c6'] : ['f1c4', 'g8f6']));
    }
  });

  it('carries on through the other broker when one goes down', async () => {
    const w = new World();
    await w.relayUp();
    await w.play('e2e4');
    w.brokers[0]!.kill();
    await w.run(10_000);
    expect(w.up).toBe(true);
    await w.play('e7e5', 'g1f3');
  });

  it('is not disturbed by junk or by anything sent again, even after the host reloads', async () => {
    const w = new World(true);
    await w.relayUp();
    await w.play('e2e4', 'e7e5');
    const recorded = w.brokers.flatMap((b) => b.log.map((m) => ({ b, m })));
    const replay = async () => {
      const before = JSON.stringify([w.host.session.data.game, w.host.session.line, w.guest.session.line]);
      for (const { b, m } of recorded) {
        b.publish(m.topic, m.payload);
        b.publish(m.topic, Uint8Array.from({ length: 60 }, (_, i) => i));
        await w.settle();
      }
      expect(JSON.stringify([w.host.session.data.game, w.host.session.line, w.guest.session.line])).toBe(before);
      expect(w.up).toBe(true);
    };
    await replay();
    const stored = JSON.stringify(w.host.session.data);
    w.host.relay.stop();
    w.host = w.make(JSON.parse(stored) as SessionData);
    w.host.relay.start(w.now);
    await w.settle();
    await w.run(30_000);
    expect(w.up).toBe(true);
    await replay();
    await w.play('g1f3');
  });

  it('moves from a direct line to the relay and back without losing or repeating a move', async () => {
    const w = new World();
    w.direct = true;
    w.guest.session.open(1, w.now);
    await w.settle();
    await w.run(2000);
    await w.play('e2e4', 'e7e5');
    // The direct line dies with a move on it.
    w.direct = false;
    expect(w.host.session.move('g1f3', w.now)).toBe(true);
    await w.run(8000);
    expect(w.up).toBe(false);
    await w.relayUp();
    expect(w.up).toBe(true);
    w.same();
    expect(w.guest.session.line).toBeGreaterThanOrEqual(RELAY_LINE);
    await w.play('b8c6', 'f1c4');
    // And back again.
    w.direct = true;
    w.guest.session.open(2, w.now);
    w.guest.relay.release();
    w.guest.relay.stop();
    await w.settle();
    await w.run(2000);
    expect(w.guest.session.line).toBe(2);
    expect(w.host.session.line).toBe(2);
    await w.play('g8f6');
    expect(w.host.session.data.game!.moves).toEqual(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6']);
  });
});
