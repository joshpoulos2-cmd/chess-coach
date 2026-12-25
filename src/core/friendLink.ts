/**
 * The wires under the friend protocol. First a direct one: PeerJS, loaded only when it is needed, whose free
 * public service introduces the two phones for a WebRTC data channel between them. Some pairs of networks
 * cannot be joined like that, so when there is no direct line the game goes by a public relay
 * (friendRelay.ts), and comes back to the direct one when that can be made.
 */
import type { DataConnection, Peer, PeerOptions } from 'peerjs';
import { DOWN, makeCode, peerId, SLOW, type FriendSession } from './friend';
import { Relay, RELAY_LINE } from './friendRelay';

/**
 * broker: the introducing service cannot be reached. no-game: nobody holds this code.
 * not-there: the code is held but their phone does not answer. network: it answered, but neither a direct
 * line nor the relay has got through.
 */
export type Problem = null | 'broker' | 'no-game' | 'not-there' | 'network';
export interface Link { retry(): void; close(): void }

const TIMEOUT = 15_000;
/** How often a host that has heard nothing renews its place at the broker: a new network leaves the old one dead. */
const RENEW = 30_000;
/** Connections a host listens to at once: the friend, a returning friend, and a stray or two. */
const MOST = 4;
/** How long the direct line has to itself before the relay is tried as well. */
const FALLBACK = 4_000;
/** How long after a direct line fails before we say so, if the relay has not got through either. */
const GRACE = 15_000;
/** The direct line is tried less often while the relay is carrying the game. */
const SELDOM = 45_000;
/** A direct line has to hold this long before the relay is let go. */
const SETTLED = 10_000;

export function openLink(session: FriendSession, report: (p: Problem) => void): Link {
  const host = session.data.role === 'host';
  const target = peerId(session.data.code);
  const conns = new Map<number, DataConnection>();
  let PeerClass: typeof Peer | null = null;
  let peer: Peer | null = null;
  let closed = false;
  let nextId = 0;
  /** The guest's one attempt or connection. */
  let dial: { id: number; at: number; open: boolean } | null = null;
  let openingSince = 0;
  /** Earliest time for the next try. */
  let after = 0;
  /** Lines still being made, and when each was begun. */
  const making = new Map<number, number>();
  let renewed = 0;
  let problem: Problem = null;
  const say = (p: Problem) => { problem = p; report(p); };
  /** When the direct line last failed to be made. */
  let failedAt = 0;
  /** Since when there has been no direct line, and since when there has been one. */
  let lostAt = 0;
  let upSince = 0;
  let relayAt = 0;
  const onRelay = (id = session.line) => id !== null && id >= RELAY_LINE;
  const pause = (now: number) => now + (onRelay() && session.up(now) ? SELDOM : 3000);

  const relay = new Relay(session.data.role, session.data.code, session.data.secret, {
    line: (id) => {
      // A direct line that has just opened is better.
      if (dial?.open) return relay.close(id);
      relayAt = Date.now();
      session.open(id);
    },
    data: (id, text) => session.receive(id, text),
    lost: (id) => session.closed(id),
    ready: () => session.nudge(),
  });

  const drop = (id: number) => {
    const c = conns.get(id);
    conns.delete(id);
    making.delete(id);
    session.closed(id);
    if (dial?.id === id) dial = null;
    c?.close();
  };

  const watch = (conn: DataConnection) => {
    const id = ++nextId;
    conns.set(id, conn);
    making.set(id, Date.now());
    conn.on('open', () => {
      if (!conns.has(id)) return;
      making.delete(id);
      if (dial?.id === id) { dial.open = true; dial.at = Date.now(); }
      say(null);
      session.open(id);
      if (!host) relay.release();
    });
    conn.on('data', (raw) => session.receive(id, raw));
    conn.on('close', () => { if (conns.has(id)) drop(id); });
    conn.on('error', () => { /* a failed line shows up as silence, and is dialled again */ });
    conn.on('iceStateChanged', (state) => {
      if (state !== 'failed' || !conns.has(id)) return;
      // Both phones say why, not only the one that dialled.
      if (making.has(id) && !session.up()) failedAt ||= Date.now();
      after = pause(Date.now());
      drop(id);
    });
    return id;
  };

  session.io = {
    send(id, text) {
      if (onRelay(id)) return relay.send(id, text);
      const c = conns.get(id);
      if (c?.open) c.send(text);
    },
    // Not at once: a refusal has to arrive first.
    close(id) { setTimeout(() => (onRelay(id) ? relay.close(id) : drop(id)), 700); },
    slow: onRelay,
  };

  const destroy = () => {
    for (const id of [...conns.keys()]) drop(id);
    dial = null;
    peer?.destroy();
    peer = null;
  };

  const create = () => {
    if (closed || !PeerClass) return;
    destroy();
    openingSince = renewed = Date.now();
    // PeerJS's own STUN and relay list is used. Its relay hosts did not resolve in December 2026.
    const options: PeerOptions = { debug: 0, token: (session.data.line ??= makeCode() + makeCode()) };
    const p = host ? new PeerClass(target, options) : new PeerClass(options);
    peer = p;
    p.on('open', () => {
      if (p !== peer) return;
      openingSince = 0;
      // A reason the line failed stays up until a line is made.
      if (problem === 'broker') say(null);
      after = 0;
    });
    p.on('connection', (conn) => {
      if (p !== peer || !host) return conn.close();
      // The oldest stray makes room. The line in use is never the one to go.
      if (conns.size >= MOST) drop([...conns.keys()].find((id) => id !== session.line)!);
      watch(conn);
    });
    p.on('disconnected', () => { after = Math.max(after, Date.now() + 2000); });
    p.on('error', (e) => {
      if (p !== peer) return;
      if (e.type === 'peer-unavailable') {
        if (dial && !dial.open) drop(dial.id);
        if (!session.up()) say('no-game');
        after = pause(Date.now());
      } else if (e.type === 'unavailable-id') {
        // Our own earlier connection may still hold the code for a moment after a reload.
        destroy();
        after = Date.now() + 3000;
      } else if (e.type !== 'webrtc') {
        if (!p.open && !session.up()) say('broker');
        if (p.destroyed) peer = null;
        after = Date.now() + 3000;
      }
    });
  };

  const connect = () => {
    const conn = peer!.connect(target, { serialization: 'raw', reliable: true });
    const id = watch(conn);
    dial = { id, at: Date.now(), open: false };
  };

  /** A fresh socket to the broker under the same name. Lines already made are left alone. */
  const renew = (now: number) => {
    if (!peer?.open) return;
    renewed = openingSince = now;
    peer.disconnect();
    peer.reconnect();
  };

  /** Starts the relay when there is no direct line, and lets it go when there is a good one. */
  const fallback = (now: number) => {
    const up = session.up(now);
    if (up) {
      failedAt = 0;
      if (problem) say(null);
    }
    if (up && !onRelay()) {
      lostAt = 0;
      upSince ||= now;
      if (now - upSince > SETTLED) relay.stop();
    } else {
      upSince = 0;
      lostAt ||= now;
      if (session.data.refused) relay.stop();
      else if (failedAt || now - lostAt > FALLBACK) relay.start(now);
    }
    relay.tick(now);
    // A relay line that has gone quiet is given up, and looked for afresh.
    if (!host && onRelay() && (session.unheard(now)
      || (!up && now - Math.max(relayAt, session.data.heardAt) > SLOW.down + 2000))) relay.close(session.line!);
    if (failedAt && !up && now - failedAt > GRACE && problem !== 'network') say('network');
  };

  /** Keeps whatever should exist in existence. */
  const check = () => {
    if (closed || document.visibilityState !== 'visible') return;
    const now = Date.now();
    fallback(now);
    if (!PeerClass) return;
    if (openingSince && now - openingSince > TIMEOUT) {
      if (!session.up(now)) say('broker');
      openingSince = 0;
      destroy();
      after = now + 3000;
      return;
    }
    // A line that has gone quiet is given up and made afresh.
    // Or one that only works towards us: they stopped confirming what we send.
    // As is one the relay has had to take over from.
    if (dial?.open && !session.data.refused && (session.line !== dial.id || session.unheard(now)
      || (!session.up(now) && now - Math.max(dial.at, session.data.heardAt) > DOWN + 2000))) {
      drop(dial.id);
      after = pause(now);
      renew(now);
    }
    if (dial && !dial.open && now - dial.at > TIMEOUT) {
      // An answer from them means their phone is there, and the network would not join the two.
      const answered = !!conns.get(dial.id)?.peerConnection?.remoteDescription;
      if (answered) failedAt ||= now;
      else if (!session.up(now)) say('not-there');
      drop(dial.id);
      after = pause(now);
      renew(now);
    }
    if (host) {
      for (const [id, at] of making) if (now - at > TIMEOUT) {
        if (!session.up(now)) failedAt ||= now;
        drop(id);
      }
      if (!session.up(now) && !making.size && now - renewed > RENEW) renew(now);
    }
    if (now < after) return;
    if (!peer || peer.destroyed) return create();
    if (peer.disconnected) {
      if (!openingSince) { openingSince = now; after = now + 3000; peer.reconnect(); }
      return;
    }
    if (!host && peer.open && !dial && !session.data.refused) connect();
  };

  let hiddenAt = 0;
  /** A phone that slept, or changed network, may hold a socket that looks open and is dead. Start afresh. */
  const fresh = () => {
    after = 0;
    session.returned();
    relay.reconnect();
    if (PeerClass && (onRelay() || !session.up())) create();
  };
  const visibility = () => {
    const visible = document.visibilityState === 'visible';
    session.setVisible(visible);
    if (!visible) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 10_000) fresh();
    else { after = 0; check(); }
  };
  // Let go of the code at once, so that a reload can take it again.
  const leaving = () => { session.away(); destroy(); relay.stop(); };

  const timer = setInterval(() => { session.tick(); check(); }, 100);
  document.addEventListener('visibilitychange', visibility);
  addEventListener('pagehide', leaving);
  addEventListener('online', fresh);
  session.setVisible(document.visibilityState === 'visible');

  const load = () => import('peerjs').then(
    (m) => { if (!closed) { PeerClass = m.Peer; create(); } },
    () => { if (!closed) say('broker'); },
  );
  void load();

  return {
    retry() {
      say(null);
      after = failedAt = 0;
      relay.reconnect();
      if (!PeerClass) void load();
      else create();
    },
    close() {
      session.away();
      closed = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', visibility);
      removeEventListener('pagehide', leaving);
      removeEventListener('online', fresh);
      // Give the last message a moment to leave.
      setTimeout(() => { destroy(); relay.stop(); }, 300);
    },
  };
}
