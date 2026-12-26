import { expect, it } from 'vitest';
import { TRIM } from '../src/core/bot';
import { BOTS } from '../src/core/bots';

it('corrects only bots that exist, by less than the gap between two levels', () => {
  for (const [id, off] of Object.entries(TRIM)) {
    const bot = BOTS.find((b) => b.id === id);
    expect(bot, id).toBeDefined();
    expect(bot!.elo).toBeLessThan(1400);
    expect(off).toBeGreaterThan(0);
    expect(off).toBeLessThan(150);
  }
});
