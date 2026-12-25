export type Sound = 'move' | 'capture' | 'success' | 'fail' | 'tick';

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
  if (haptics && (s === 'success' || s === 'fail')) navigator.vibrate?.(s === 'fail' ? [30, 40, 30] : 20);
  if (!enabled || !ctx || ctx.state !== 'running') return;
  if (s === 'tick') { tone(1200, 0, 0.05, 0.2, 'square'); tone(1200, 0.12, 0.05, 0.2, 'square'); }
  if (s === 'move') tone(320, 0, 0.07, 0.25, 'triangle', 160);
  if (s === 'capture') { tone(240, 0, 0.09, 0.3, 'square', 80); tone(700, 0, 0.04, 0.12, 'triangle', 300); }
  if (s === 'success') { tone(660, 0, 0.14, 0.14); tone(990, 0.09, 0.22, 0.14); }
  if (s === 'fail') { tone(220, 0, 0.18, 0.18, 'triangle', 150); tone(165, 0.12, 0.22, 0.16, 'triangle', 120); }
}
