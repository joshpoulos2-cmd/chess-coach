/**
 * The little of MQTT 3.1.1 the friend relay needs: connect, subscribe, publish at quality 0, ping and
 * goodbye. Bytes only, so it can be tested without a network.
 */

export const enum Kind { connack = 2, publish = 3, suback = 9, pingresp = 13 }

const enc = new TextEncoder();
const dec = new TextDecoder();

/** No packet of ours or for us comes near this. A bigger one means the stream is junk. */
export const MAX_PACKET = 64_000;

function join(...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
function packet(first: number, ...parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const body = join(...parts);
  let left = body.length;
  const head = [first];
  do {
    head.push((left % 128) | (left > 127 ? 128 : 0));
    left = Math.floor(left / 128);
  } while (left);
  return join(Uint8Array.from(head), body);
}

const u16 = (n: number) => Uint8Array.of(n >> 8, n & 255);
const text = (s: string) => { const b = enc.encode(s); return join(u16(b.length), b); };

/** A clean session with no name or password. keepAlive in seconds. */
export const connectPacket = (clientId: string, keepAlive: number) =>
  packet(0x10, text('MQTT'), Uint8Array.of(4, 2), u16(keepAlive), text(clientId));
export const subscribePacket = (id: number, topics: string[]) =>
  packet(0x82, u16(id), ...topics.map((t) => join(text(t), Uint8Array.of(0))));
export const publishPacket = (topic: string, payload: Uint8Array) => packet(0x30, text(topic), payload);
export const pingPacket = () => Uint8Array.of(0xc0, 0);
export const disconnectPacket = () => Uint8Array.of(0xe0, 0);

export interface Packet { kind: number; flags: number; body: Uint8Array }

/** Feed it the stream in any pieces. False once the stream makes no sense: the line should be closed. */
export function packetReader(found: (p: Packet) => void): (chunk: Uint8Array) => boolean {
  let held: Uint8Array = new Uint8Array(0);
  return (chunk) => {
    held = join(held, chunk);
    for (;;) {
      let length = 0, at = 1, more = true;
      for (let shift = 1; more; shift *= 128, at++) {
        if (at > 4) return false;
        if (at >= held.length) return true;
        length += (held[at]! & 127) * shift;
        more = held[at]! > 127;
      }
      if (length > MAX_PACKET) return false;
      if (held.length < at + length) return true;
      const next = { kind: held[0]! >> 4, flags: held[0]! & 15, body: held.slice(at, at + length) };
      // Taken off first: whatever is done with it may feed this reader again.
      held = held.slice(at + length);
      found(next);
    }
  };
}

export function readPublish(p: Packet): { topic: string; payload: Uint8Array } | null {
  const b = p.body;
  if (b.length < 2) return null;
  const end = 2 + ((b[0]! << 8) | b[1]!);
  // Above quality 0 there is a packet number between the topic and the message.
  const start = end + (p.flags & 6 ? 2 : 0);
  if (start > b.length) return null;
  return { topic: dec.decode(b.subarray(2, end)), payload: b.slice(start) };
}
