/**
 * The second wire under the friend protocol: encrypted messages through free public MQTT brokers, for two
 * phones that cannot reach each other directly. It offers numbered lines, as the direct wire does.
 *
 * The brokers, read on 25 December 2026. Both take light personal use with no account:
 *   test.mosquitto.org: "free to use it for any application", but not to abuse or rely on it.
 *   broker.hivemq.com: HiveMQ's acceptable use policy allows free services for personal, non-commercial use.
 * broker.emqx.io is left out: it offers its public broker for learning and testing only.
 * test.mosquitto.org's secure WebSocket port was not answering that day; it says itself that it comes and goes.
 *
 * The host listens on every broker and answers where it is called. The guest calls on all of them and uses
 * the first that answers. Each message carries [from, to, count, text]. "to" is a name the other side made
 * up for this run, so a recording of an earlier one is refused, and the count refuses a repeat.
 */
import { makeKeys, seal, unseal, type Keys } from './friendSeal';
import { connectPacket, disconnectPacket, Kind, packetReader, pingPacket, publishPacket, readPublish, subscribePacket, type Packet } from './mqtt';

export const BROKERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
/** Relay lines are numbered from here, well clear of the direct ones. */
export const RELAY_LINE = 1_000_000;

const KEEP_ALIVE = 60;
const PING = 25_000;
/** A broker that has not let us in by then, or has said nothing for that long, is dialled again. */
const OPENING = 10_000;
const DEAD = 70_000;
const RETRY = 3_000;
const RETRY_MOST = 30_000;
/** How often an unanswered guest calls, and how often once that has gone on a while. */
const KNOCK = 3_000;
const KNOCK_LATER = 10_000;
const PATIENCE = 30_000;

export interface Socket {
  binaryType: string;
  onopen: (() => void) | null;
  onmessage: ((e: { data: unknown }) => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  send(data: Uint8Array): void;
  close(): void;
}

export interface RelayEvents {
  /** Guest only: the host answered, so this line can be talked on. */
  line(id: number): void;
  data(id: number, text: string): void;
  lost(id: number): void;
  /** A broker has just let us in. */
  ready(): void;
}

export interface RelayOptions { brokers?: string[]; open?: (url: string) => Socket; rounds?: number }

interface Broker {
  url: string;
  ws: Socket | null;
  ready: boolean;
  since: number;
  heard: number;
  pinged: number;
  again: number;
  wait: number;
}
interface Line { id: number; broker: number; keys: Keys; me: string; them: string; count: number }

type Envelope = [from: string, to: string, count: number, text?: string];
const envelope = (v: unknown): v is Envelope => Array.isArray(v) && typeof v[0] === 'string' && typeof v[1] === 'string'
  && Number.isInteger(v[2]) && (v[3] === undefined || typeof v[3] === 'string');

const name = () => [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(36)).join('').slice(0, 16);

export class Relay {
  private brokers: Broker[];
  private keys: Keys[] = [];
  private making: Promise<void> | null = null;
  private running = false;
  private lines = new Map<number, Line>();
  /** Host: lines that were closed, never to be heard again. */
  private shut = new Set<string>();
  /** Host: when each caller was last told who we are, so that a recording played over and over gets little. */
  private told = new Map<string, number>();
  private nextId = RELAY_LINE;
  /** Our name: the host keeps one for its life, the guest makes one for each line. */
  private me = name();
  private sent = 0;
  /** Host names this guest name has already had a line with. */
  private met = new Set<string>();
  private knocked = 0;
  private seeking = 0;
  private inbound = Promise.resolve();
  private outbound = Promise.resolve();
  private now = 0;

  constructor(
    private role: 'host' | 'guest',
    private code: string,
    private secret: string | undefined,
    private events: RelayEvents,
    private options: RelayOptions = {},
  ) {
    this.brokers = (options.brokers ?? BROKERS).map((url) => (
      { url, ws: null, ready: false, since: 0, heard: 0, pinged: 0, again: 0, wait: RETRY }));
  }

  get on() { return this.running; }
  connected() { return this.brokers.some((b) => b.ready); }

  start(now = Date.now()) {
    if (this.running) return;
    this.running = true;
    this.seeking = 0;
    this.knocked = 0;
    for (const b of this.brokers) { b.again = 0; b.wait = RETRY; }
    const { code, secret, options } = this;
    // A host does not know whether its friend will type the code or follow the link, so it listens for both.
    const wanted = this.role === 'host' ? [undefined, ...(secret ? [secret] : [])] : [secret];
    this.making ??= Promise.all(wanted.map((s) => makeKeys(code, s, options.rounds))).then((k) => { this.keys = k; });
    this.tick(now);
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    for (const id of [...this.lines.keys()]) this.drop(id);
    const open = this.brokers.map((b) => { const ws = b.ws; const ready = b.ready; b.ws = null; b.ready = false; return { ws, ready }; });
    // After whatever is still being sealed, such as the word that we are going.
    this.outbound = this.outbound.then(() => {
      for (const { ws, ready } of open) {
        if (ws && ready) this.write(ws, disconnectPacket());
        ws?.close();
      }
    });
  }

  /** New sockets under the same lines, for a phone that has slept or changed network. */
  reconnect(now = Date.now()) {
    this.brokers.forEach((b, i) => { this.hangUp(i, now); b.again = 0; b.wait = RETRY; });
    this.tick(now);
  }

  tick(now = Date.now()) {
    this.now = now;
    if (!this.running || !this.keys.length) return;
    this.brokers.forEach((b, i) => {
      if (!b.ws) { if (now >= b.again) this.dial(i, now); return; }
      if (!b.ready) { if (now - b.since > OPENING) this.hangUp(i, now); return; }
      if (now - b.heard > DEAD) return this.hangUp(i, now);
      if (now - b.pinged > PING) { b.pinged = now; this.write(b.ws, pingPacket()); }
    });
    if (this.role === 'guest' && !this.lines.size && this.connected()) {
      this.seeking ||= now;
      if (now - this.knocked >= (now - this.seeking > PATIENCE ? KNOCK_LATER : KNOCK)) this.knock(now);
    }
  }

  send(id: number, text: string) {
    const line = this.lines.get(id);
    if (line) this.publish(line.broker, line.keys, [line.me, line.them, ++this.sent, text]);
  }

  /** Forget a line. A guest will then look for the host again; a host will not take it back. */
  close(id: number) {
    const line = this.lines.get(id);
    if (line && this.role === 'host') this.shut.add(`${line.broker}:${line.them}`);
    this.drop(id);
  }

  /** The guest has found a better wire: forget any line here, so that the next call is a fresh one. */
  release() { for (const id of [...this.lines.keys()]) this.drop(id); }

  /** Settles once everything taken in and sent out so far has been dealt with. For tests. */
  async idle() {
    await this.making;
    for (let a, b; a !== this.inbound || b !== this.outbound;) { a = this.inbound; b = this.outbound; await a; await b; }
  }

  private drop(id: number) {
    if (!this.lines.delete(id)) return;
    if (this.role === 'guest') {
      this.me = name();
      this.met.clear();
      this.seeking = 0;
    }
    this.events.lost(id);
  }

  private dial(i: number, now: number) {
    const b = this.brokers[i]!;
    b.since = now;
    let ws: Socket;
    try {
      ws = this.options.open?.(b.url) ?? (new WebSocket(b.url, 'mqtt') as unknown as Socket);
    } catch { b.again = now + RETRY_MOST; return; }
    b.ws = ws;
    ws.binaryType = 'arraybuffer';
    const read = packetReader((p) => { if (b.ws === ws) this.take(i, p); });
    ws.onopen = () => { if (b.ws === ws) this.write(ws, connectPacket(`cc${name()}`, KEEP_ALIVE)); };
    ws.onmessage = (e) => {
      if (b.ws === ws && (!(e.data instanceof ArrayBuffer) || !read(new Uint8Array(e.data)))) this.hangUp(i, this.now);
    };
    ws.onclose = () => { if (b.ws === ws) this.hangUp(i, this.now); };
    ws.onerror = () => { /* a close follows */ };
  }

  private hangUp(i: number, now: number) {
    const b = this.brokers[i]!;
    const ws = b.ws;
    if (!ws) return;
    b.ws = null;
    b.ready = false;
    b.again = now + b.wait;
    b.wait = Math.min(RETRY_MOST, b.wait * 2);
    ws.close();
    // The guest can look for the host on the other broker at once. The host just waits to be called.
    if (this.role === 'guest') for (const line of [...this.lines.values()]) if (line.broker === i) this.drop(line.id);
  }

  private write(ws: Socket, bytes: Uint8Array) {
    try { ws.send(bytes); } catch { /* a dead socket is found by its silence */ }
  }

  private topicsIn() { return this.keys.map((k) => (this.role === 'host' ? k.toHost : k.toGuest)); }

  private take(i: number, p: Packet) {
    const b = this.brokers[i]!;
    b.heard = this.now;
    if (p.kind === Kind.connack) {
      if (p.body[1] !== 0) return this.hangUp(i, this.now);
      this.write(b.ws!, subscribePacket(1, this.topicsIn()));
    } else if (p.kind === Kind.suback) {
      if (p.body.subarray(2).some((code) => code > 2)) return this.hangUp(i, this.now);
      b.ready = true;
      b.wait = RETRY;
      b.pinged = this.now;
      this.knocked = 0;
      this.events.ready();
    } else if (p.kind === Kind.publish) {
      const got = readPublish(p);
      if (!got) return;
      const keys = this.keys[this.topicsIn().indexOf(got.topic)];
      if (!keys) return;
      // One at a time, in the order they came: opening them takes a moment.
      this.inbound = this.inbound.then(async () => {
        const e = await unseal(keys, got.topic, got.payload);
        if (this.running && envelope(e)) this.arrived(i, keys, e);
      }).catch((error: unknown) => console.error(error));
    }
  }

  private arrived(i: number, keys: Keys, [from, to, count, text]: Envelope) {
    let line = [...this.lines.values()].find((l) => l.broker === i && l.them === from);
    if (this.role === 'host') {
      if (this.shut.has(`${i}:${from}`)) return;
      if (to !== this.me) {
        // A new caller, or one still talking to who we were before a reload. Say who we are now.
        const at = this.told.get(`${i}:${from}`);
        if (at !== undefined && this.now - at < KNOCK / 2) return;
        this.told.set(`${i}:${from}`, this.now);
        this.publish(i, keys, [this.me, from, ++this.sent]);
        return;
      }
      if (text === undefined) return;
      if (!line) {
        line = { id: ++this.nextId, broker: i, keys, me: this.me, them: from, count: 0 };
        this.lines.set(line.id, line);
      }
    } else {
      if (to !== this.me) return;
      if (text === undefined) {
        if (this.met.has(from)) return;
        const old = [...this.lines.keys()][0];
        // A host with a new name has started again: so do we.
        if (old !== undefined) return this.drop(old);
        this.met.add(from);
        line = { id: ++this.nextId, broker: i, keys, me: this.me, them: from, count: 0 };
        this.lines.set(line.id, line);
        this.events.line(line.id);
        return;
      }
    }
    if (!line || count <= line.count) return;
    line.count = count;
    this.events.data(line.id, text!);
  }

  private knock(now: number) {
    this.knocked = now;
    this.brokers.forEach((b, i) => { if (b.ready) this.publish(i, this.keys[0]!, [this.me, '', ++this.sent]); });
  }

  private publish(i: number, keys: Keys, message: Envelope) {
    const b = this.brokers[i]!;
    const topic = this.role === 'host' ? keys.toGuest : keys.toHost;
    const ws = b.ws;
    if (!ws || !b.ready) return;
    this.outbound = this.outbound.then(async () => this.write(ws, publishPacket(topic, await seal(keys, topic, message))))
      .catch((error: unknown) => console.error(error));
  }
}
