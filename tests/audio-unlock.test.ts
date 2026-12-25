import { afterAll, beforeAll, expect, it, vi } from 'vitest';

const made: Fake[] = [];
class Fake {
  state = 'suspended';
  /** An interrupted context that will not come back. */
  dead = false;
  sampleRate = 8000;
  destination = {};
  starts = 0;
  constructor() { made.push(this); }
  createBiquadFilter() { return { frequency: {}, Q: {}, connect() {} }; }
  createBuffer(_: number, n: number) { return { getChannelData: () => new Float32Array(n) }; }
  createBufferSource() { return { connect() {}, start: () => { this.starts++; } }; }
  async resume() { if (!this.dead) this.state = 'running'; }
  async suspend() { this.state = 'suspended'; }
  async close() { this.state = 'closed'; }
}

beforeAll(() => { vi.stubGlobal('AudioContext', Fake); vi.useFakeTimers(); });
afterAll(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

it('plays the sound of the tap that wakes the audio, and replaces a context that will not wake', async () => {
  const { unlockAudio, play } = await import('../src/core/sound');
  unlockAudio();
  play('move');
  await vi.advanceTimersByTimeAsync(0);
  expect(made[0]!.starts).toBe(1);
  unlockAudio(); // running: nothing to do
  Object.assign(made[0]!, { state: 'interrupted', dead: true });
  unlockAudio();
  expect(made).toHaveLength(1);
  vi.advanceTimersByTime(1000);
  unlockAudio();
  expect(made).toHaveLength(2);
  expect(made[1]!.state).toBe('running');
});
