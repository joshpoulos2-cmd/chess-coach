export type Sound = 'move' | 'capture' | 'check' | 'castle' | 'promote' | 'end' | 'success' | 'fail' | 'tick';

/** The sound a move in standard notation makes. */
export const moveSound = (san: string): Sound => (/[+#]$/.test(san) ? 'check' : san.startsWith('O-O') ? 'castle'
  : san.includes('=') ? 'promote' : san.includes('x') ? 'capture' : 'move');
const BUZZ: Partial<Record<Sound, number | number[]>> = { success: 20, fail: [30, 40, 30], end: 20, move: 8, capture: 14, castle: 8, promote: 14, check: 25 };

let ctx: AudioContext | null = null;
let enabled = true;
let haptics = true;

export function configureFeedback(sound: boolean, vibrate: boolean) {
  enabled = sound;
  haptics = vibrate;
}

/** iOS only starts audio inside a tap. */
export function unlockAudio() {
  ctx ??= new AudioContext();
  if (ctx.state !== 'running') void ctx.resume();
}

function tone(freq: number, at: number, len: number, gain: number, type: OscillatorType = 'sine', end = freq) {
  const c = ctx!;
  const t = c.currentTime + at;
  const osc = c.createOscillator();
  const amp = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(end, t + len);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + len);
  osc.connect(amp).connect(c.destination);
  osc.start(t);
  osc.stop(t + len);
}

export function play(s: Sound) {
  // Browsers that do not allow it (iPhone) simply have no vibrate.
  if (haptics && BUZZ[s]) navigator.vibrate?.(BUZZ[s]);
  if (!enabled || !ctx || ctx.state !== 'running') return;
  if (s === 'tick') { tone(1200, 0, 0.05, 0.2, 'square'); tone(1200, 0.12, 0.05, 0.2, 'square'); }
  if (s === 'move') tone(320, 0, 0.07, 0.25, 'triangle', 160);
  if (s === 'capture') { tone(240, 0, 0.09, 0.3, 'square', 80); tone(700, 0, 0.04, 0.12, 'triangle', 300); }
  if (s === 'check') { tone(520, 0, 0.08, 0.22, 'square', 400); tone(780, 0.07, 0.1, 0.16, 'triangle'); }
  if (s === 'castle') { tone(300, 0, 0.07, 0.25, 'triangle', 150); tone(300, 0.11, 0.07, 0.25, 'triangle', 150); }
  if (s === 'promote') { tone(440, 0, 0.09, 0.18, 'triangle'); tone(660, 0.07, 0.09, 0.18, 'triangle'); tone(880, 0.14, 0.16, 0.16, 'triangle'); }
  if (s === 'end') { tone(520, 0, 0.16, 0.15); tone(390, 0.12, 0.3, 0.15); }
  if (s === 'success') { tone(660, 0, 0.14, 0.14); tone(990, 0.09, 0.22, 0.14); }
  if (s === 'fail') { tone(220, 0, 0.18, 0.18, 'triangle', 150); tone(165, 0.12, 0.22, 0.16, 'triangle', 120); }
}
