/**
 * The wire under the friend protocol: PeerJS, loaded only when it is needed. Its free public service
 * introduces the two phones; the game then travels over a WebRTC data channel between them.
 * The default relay servers are used when no direct path exists.
 */
import type { DataConnection, Peer, PeerOptions } from 'peerjs';
import { DOWN, peerId, type FriendSession } from './friend';

/**
 * broker: the introducing service cannot be reached. no-game: nobody holds this code.
 * not-there: the code is held but their phone does not answer. network: it answered, but no line could be made.
 */
export type Problem = null | 'broker' | 'no-game' | 'not-there' | 'network';
export interface Link { retry(): void; close(): void }

const TIMEOUT = 15_000;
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

  const drop = (id: number) => {
    const c = conns.get(id);
    conns.delete(id);
    session.closed(id);
    if (dial?.id === id) dial = null;
    c?.close();
  };

  const watch = (conn: DataConnection) => {
    const id = ++nextId;
    conns.set(id, conn);
    conn.on('open', () => {
      if (!conns.has(id)) return;
      if (dial?.id === id) { dial.open = true; dial.at = Date.now(); }
      report(null);
      session.open(id);
    });
    conn.on('data', (raw) => session.receive(id, raw));
    conn.on('close', () => { if (conns.has(id)) drop(id); });
    conn.on('error', () => { /* a failed line shows up as silence, and is dialled again */ });
    conn.on('iceStateChanged', (state) => {
      if (state !== 'failed' || !conns.has(id)) return;
      if (dial?.id === id && !dial.open) report('network');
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
    openingSince = Date.now();
    const options: PeerOptions = { debug: 0 };
    const p = host ? new PeerClass(target, options) : new PeerClass(options);
    peer = p;
    p.on('open', () => {
      if (p !== peer) return;
      openingSince = 0;
      report(null);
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
        report('no-game');
        after = Date.now() + 3000;
      } else if (e.type === 'unavailable-id') {
        // Our own earlier connection may still hold the code for a moment after a reload.
        destroy();
        after = Date.now() + 3000;
      } else if (e.type !== 'webrtc') {
        if (!p.open) report('broker');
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

  /** Keeps whatever should exist in existence. */
  const check = () => {
    if (closed || !PeerClass || document.visibilityState !== 'visible') return;
    const now = Date.now();
    if (openingSince && now - openingSince > TIMEOUT) {
      report('broker');
      openingSince = 0;
      destroy();
      after = now + 3000;
      return;
    }
    // A line that has gone quiet is given up and made afresh.
    if (dial?.open && !session.up(now) && now - Math.max(dial.at, session.data.heardAt) > DOWN + 2000 && !session.data.refused) drop(dial.id);
    if (dial && !dial.open && now - dial.at > TIMEOUT) {
      // An answer from them means their phone is there, and the network would not join the two.
      const answered = !!conns.get(dial.id)?.peerConnection?.remoteDescription;
      report(answered ? 'network' : 'not-there');
      drop(dial.id);
      after = now + 3000;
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
    () => { if (!closed) report('broker'); },
  );
  void load();

  return {
    retry() {
      report(null);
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
