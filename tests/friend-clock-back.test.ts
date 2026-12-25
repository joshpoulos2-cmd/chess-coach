import { describe, expect, it } from 'vitest';
import { FriendSession, newSession, type SessionData } from '../src/core/friend';

const person = { name: 'A', blitz: 800, rapid: 800 };
const io = { send: () => {}, close: () => {} };

describe('a phone clock set back during a friend game', () => {
  it('does not hand back the time already spent, and counting carries on', () => {
    const d: SessionData = {
      ...newSession('host', 'ABCDEF', person, { base: 300, inc: 0, takebacks: true, hostColor: 'white' }),
      them: person, sid: 's', token: 't',
      game: { n: 1, rev: 0, moves: ['e2e4', 'e7e5'], clock: { base: 300_000, inc: 0, white: 300_000, black: 300_000, from: 0 }, end: null },
      used: 0, usedPly: 2, since: 1_000_000,
    };
    const s = new FriendSession(d, io, () => {}, 1_000_000);
    s.tick(1_010_000);
    expect(s.left('white')).toBe(290_000);
    s.tick(940_000); // set back by a minute or so
    expect(s.left('white')).toBe(290_000);
    s.tick(945_000);
    expect(s.left('white')).toBe(285_000);
  });
});
