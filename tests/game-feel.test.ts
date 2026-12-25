import roster from '#bots';
import { describe, expect, it } from 'vitest';
import { CHAT, chatEvent, chatLine } from '../src/core/botChat';
import { START_FEN } from '../src/core/chess';
import { moveSound } from '../src/core/sound';

describe('move sounds', () => {
  it('tells the kinds of move apart', () => {
    expect(['e4', 'exd5', 'Qxf7#', 'Bb5+', 'O-O-O', 'e8=Q', 'exd8=Q+'].map(moveSound))
      .toEqual(['move', 'capture', 'check', 'check', 'castle', 'promote', 'check']);
  });
});

describe('opponent remarks', () => {
  it('says nothing before a capture', () => expect(chatEvent(START_FEN, ['e2e4', 'e7e5'], 'b')).toBeNull());

  it('treats a pawn trade and its recapture as ordinary', () => {
    const moves = ['e2e4', 'd7d5', 'e4d5', 'd8d5'];
    expect(chatEvent(START_FEN, moves.slice(0, 3), 'b')).toEqual({ kind: 'taken', ply: 3 });
    expect(chatEvent(START_FEN, moves, 'b')).toEqual({ kind: 'takes', ply: 4 });
  });

  it('notices a piece won for nothing, from either side', () => {
    // The knight is left on a square a pawn covers.
    const moves = ['g1f3', 'e7e5', 'f3g5', 'd8g5'];
    expect(chatEvent(START_FEN, moves, 'b')).toEqual({ kind: 'wins', ply: 4 });
    expect(chatEvent(START_FEN, moves, 'w')).toEqual({ kind: 'loses', ply: 4 });
  });

  it('skips moves that were on the board at the start', () => {
    expect(chatEvent(START_FEN, ['e2e4', 'd7d5', 'e4d5'], 'b', 3)).toBeNull();
  });

  it('has a line for every style on the roster and for the plain coach', () => {
    for (const bot of roster) expect(CHAT[bot.style].wins[0]).toBeTruthy();
    expect(chatLine(undefined, 'loses', 1)).toBeTruthy();
  });
});
