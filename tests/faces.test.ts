import { describe, expect, it } from 'vitest';
import { BOTS } from '../src/core/bots';
import { UNHINGED } from '../src/content/unhinged';
import { faceOf } from '../src/ui/Face';
import { FACES } from '../src/ui/faces';

describe('faces', () => {
  it('every bot has one', () => {
    expect(BOTS.filter((b) => !faceOf(b.id)).map((b) => b.id)).toEqual([]);
    expect(Object.keys(FACES).filter((id) => !BOTS.some((b) => b.id === id))).toEqual([]);
  });

  it('every unhinged bot has a second mouth and eyebrows for losing', () => {
    for (const b of UNHINGED) {
      const look = faceOf(b.id)!;
      expect(look.lose, b.id).toBeDefined();
      expect(look.lose!.mouth, b.id).not.toBe(look.mouth);
      expect(look.lose!.brows, b.id).not.toBe(look.brows);
    }
  });

  it('the coach and the practice bot keep their pieces', () => {
    expect(faceOf('coach')).toBeUndefined();
    expect(faceOf('constructor')).toBeUndefined();
  });
});
