/**
 * The wire under the friend protocol: PeerJS, loaded only when it is needed. Its free public service
 * introduces the two phones; the game then travels over a WebRTC data channel between them.
 * There is no working relay, so some pairs of networks cannot be joined.
 */
import type { DataConnection, Peer, PeerOptions } from 'peerjs';
import { DOWN, makeCode, peerId, type FriendSession } from './friend';

/**
 * broker: the introducing service cannot be reached. no-game: nobody holds this code.
 * not-there: the code is held but their phone does not answer. network: it answered, but no line could be made.
 */
export type Problem = null | 'broker' | 'no-game' | 'not-there' | 'network';
export interface Link { retry(): void; close(): void }

const TIMEOUT = 15_000;
/** How often a host that has heard nothing renews its place at the broker: a new network leaves the old one dead. */
const RENEW = 30_000;
/** Connections a host listens to at once: the friend, a returning friend, and a stray or two. */
const MOST = 4;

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
    });
    conn.on('data', (raw) => session.receive(id, raw));
    conn.on('close', () => { if (conns.has(id)) drop(id); });
    conn.on('error', () => { /* a failed line shows up as silence, and is dialled again */ });
    conn.on('iceStateChanged', (state) => {
      if (state !== 'failed' || !conns.has(id)) return;
      // Both phones say why, not only the one that dialled.
      if (making.has(id) && !session.up()) say('network');
      after = Date.now() + 3000;
      drop(id);
    });
    return id;
  };

  session.io = {
    send(id, text) {
      const c = conns.get(id);
      if (c?.open) c.send(text);
    },
    // Not at once: a refusal has to arrive first.
    close(id) { setTimeout(() => drop(id), 700); },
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
        say('no-game');
        after = Date.now() + 3000;
      } else if (e.type === 'unavailable-id') {
        // Our own earlier connection may still hold the code for a moment after a reload.
        destroy();
        after = Date.now() + 3000;
      } else if (e.type !== 'webrtc') {
        if (!p.open) say('broker');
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

  /** Keeps whatever should exist in existence. */
  const check = () => {
    if (closed || !PeerClass || document.visibilityState !== 'visible') return;
    const now = Date.now();
    if (openingSince && now - openingSince > TIMEOUT) {
      say('broker');
      openingSince = 0;
      destroy();
      after = now + 3000;
      return;
    }
    // A line that has gone quiet is given up and made afresh.
    // Or one that only works towards us: they stopped confirming what we send.
    if (dial?.open && !session.data.refused && (session.unheard(now)
      || (!session.up(now) && now - Math.max(dial.at, session.data.heardAt) > DOWN + 2000))) {
      drop(dial.id);
      renew(now);
    }
    if (dial && !dial.open && now - dial.at > TIMEOUT) {
      // An answer from them means their phone is there, and the network would not join the two.
      const answered = !!conns.get(dial.id)?.peerConnection?.remoteDescription;
      say(answered ? 'network' : 'not-there');
      drop(dial.id);
      after = now + 3000;
      renew(now);
    }
    if (host) {
      for (const [id, at] of making) if (now - at > TIMEOUT) {
        if (!session.up(now)) say('network');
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
    if (PeerClass && !session.up()) create();
  };
  const visibility = () => {
    const visible = document.visibilityState === 'visible';
    session.setVisible(visible);
    if (!visible) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 10_000) fresh();
    else { after = 0; check(); }
  };
  // Let go of the code at once, so that a reload can take it again.
  const leaving = () => { session.away(); destroy(); };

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
      after = 0;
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
      setTimeout(destroy, 300);
    },
  };
}
