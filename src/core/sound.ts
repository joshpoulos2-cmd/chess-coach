export type Sound = 'move' | 'capture' | 'check' | 'castle' | 'promote' | 'end' | 'success' | 'fail' | 'tick' | 'flourish';

/** The sound a move in standard notation makes. */
export const moveSound = (san: string): Sound => (/[+#]$/.test(san) ? 'check' : san.startsWith('O-O') ? 'castle'
  : san.includes('=') ? 'promote' : san.includes('x') ? 'capture' : 'move');
const BUZZ: Partial<Record<Sound, number | number[]>> = { success: 20, fail: [30, 40, 30], end: 20, move: 8, capture: 14, castle: 8, promote: 14, check: 25, flourish: 20 };

let ctx: AudioContext | null = null;
let out: AudioNode | null = null;
let enabled = true;
let haptics = true;

export function configureFeedback(sound: boolean, vibrate: boolean) {
  enabled = sound;
  haptics = vibrate;
}

/** Whether this context has ever run, and when it was last asked to and had not. */
let ran = false;
let asked = 0;

/** iOS only starts audio inside a tap. */
export function unlockAudio() {
  // After a call or a lock iOS can leave a context "interrupted" for good: if a tap did not bring it back, make another.
  if (ctx && (ctx.state === 'closed' || (ran && asked && ctx.state !== 'running' && Date.now() - asked > 500))) {
    if (ctx.state !== 'closed') void ctx.close().catch(() => {});
    ctx = null;
    ran = false;
  }
  if (!ctx) {
    ctx = new AudioContext();
    // Takes the last hard edge off everything.
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 4200;
    soft.Q.value = 0.4;
    soft.connect(ctx.destination);
    out = soft;
    asked = 0;
  }
  if (ctx.state === 'running') { ran = true; asked = 0; return; }
  asked ||= Date.now();
  void ctx.resume().catch(() => {});
}

/**
 * WebKit counts touchend and click as a tap, but not a finger's pointerdown
 * (webkit.org/blog/13862). Also rests the audio while the app is away, so that it comes back working.
 */
export function listenForUnlock(): () => void {
  const taps = ['touchend', 'click', 'keydown'] as const;
  for (const t of taps) addEventListener(t, unlockAudio, true);
  const away = () => {
    if (!ctx) return;
    void (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
  };
  document.addEventListener('visibilitychange', away);
  return () => {
    for (const t of taps) removeEventListener(t, unlockAudio, true);
    document.removeEventListener('visibilitychange', away);
  };
}

/**
 * Every sound is something small being struck. `ring` is how the body answers: pitch in Hz, strength,
 * and how fast it dies in seconds. `felt` is the soft brush of contact. `at` is when, in seconds.
 */
interface Hit { at: number; gain: number; felt: number; dull: number; ring: [number, number, number][] }

/** A felt-bottomed piece set down on a wooden board: low body, a woody middle, nothing shrill. */
const wood = (at: number, gain: number, pitch = 1, felt = 0.5): Hit => ({
  at, gain, felt, dull: 1500,
  ring: [[168, 0.75, 0.05], [342, 1, 0.042], [566, 0.6, 0.03], [905, 0.26, 0.018], [1430, 0.1, 0.009]].map(([f, g, d]) => [f! * pitch, g!, d!]),
});
/** A note on a wooden bar, played with a soft mallet. */
const bar = (at: number, note: number, gain: number, len = 0.16): Hit => ({
  at, gain, felt: 0.12, dull: 1200, ring: [[note, 1, len], [note * 2, 0.16, len * 0.45], [note * 3.93, 0.09, len * 0.16]],
});

const HITS: Record<Sound, Hit[]> = {
  move: [wood(0, 0.5)],
  // The taken piece knocks against yours just before it lands.
  capture: [wood(0, 0.26, 1.42, 0.3), wood(0.038, 0.54, 0.9, 0.7)],
  castle: [wood(0, 0.46, 1.04), wood(0.125, 0.5, 0.94)],
  check: [wood(0, 0.52), bar(0.05, 659, 0.17)],
  promote: [wood(0, 0.48), bar(0.07, 523, 0.17), bar(0.16, 784, 0.18, 0.24)],
  end: [bar(0, 523, 0.2, 0.26), bar(0.16, 392, 0.22, 0.42)],
  success: [bar(0, 587, 0.2, 0.18), bar(0.1, 880, 0.2, 0.3)],
  fail: [bar(0, 262, 0.26, 0.16), bar(0.13, 220, 0.26, 0.24)],
  tick: [wood(0, 0.26, 1.7, 0.2), wood(0.14, 0.2, 1.5, 0.2)],
  // Three quick knocks, each higher than the last, for a big burst.
  flourish: [wood(0, 0.3, 1, 0.35), wood(0.09, 0.34, 1.26, 0.3), wood(0.18, 0.4, 1.55, 0.3)],
};

/** The samples of a sound. `take` varies it slightly, as no two moves by hand sound the same. */
export function render(s: Sound, take: number, rate: number): Float32Array {
  let seed = (take + 1) * 7919 + s.length * 104729;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const hits = HITS[s];
  const length = Math.max(...hits.map((h) => h.at + 0.03 + 7 * Math.max(...h.ring.map((r) => r[2]))));
  const data = new Float32Array(Math.ceil(length * rate));
  for (const h of hits) {
    const struck = h.ring.length > 3; // wood on wood varies more than a tuned bar
    const pitch = struck ? 1 + (random() - 0.5) * 0.07 : 1, gain = h.gain * (1 + (random() - 0.5) * (struck ? 0.2 : 0.06));
    const from = Math.floor(h.at * rate), attack = 0.0022;
    const smooth = 1 - Math.exp((-2 * Math.PI * h.dull) / rate);
    const total = h.ring.reduce((a, r) => a + r[1], 0);
    const lean = h.ring.map(() => 0.85 + random() * 0.3);
    let n1 = 0, n2 = 0;
    for (let i = from; i < data.length; i++) {
      const t = (i - from) / rate;
      // Eased in over a couple of milliseconds, so there is a touch and not a click.
      const rise = t < attack ? 0.5 - 0.5 * Math.cos((Math.PI * t) / attack) : 1;
      let v = 0;
      h.ring.forEach(([f, g, d], k) => { v += g * lean[k]! * Math.exp(-t / d) * Math.sin(2 * Math.PI * f * pitch * t); });
      n1 += (random() * 2 - 1 - n1) * smooth;
      n2 += (n1 - n2) * smooth;
      data[i]! += gain * rise * (v / total * 1.7 + h.felt * n2 * 1.6 * Math.exp(-t / 0.011));
    }
  }
  // Fade the last of it, so nothing is cut off.
  const fade = Math.floor(0.02 * rate);
  for (let i = 0; i < fade; i++) data[data.length - 1 - i]! *= i / fade;
  return data;
}

const TAKES = 5;
const ready = new Map<string, AudioBuffer>();
let last = -1;

function buffer(c: AudioContext, s: Sound, take: number) {
  const key = `${s}${take}`;
  let b = ready.get(key);
  if (!b) {
    const data = render(s, take, c.sampleRate);
    b = c.createBuffer(1, data.length, c.sampleRate);
    b.getChannelData(0).set(data);
    ready.set(key, b);
  }
  return b;
}

export function play(s: Sound) {
  // Browsers that do not allow it (iPhone) simply have no vibrate.
  if (haptics && BUZZ[s]) navigator.vibrate?.(BUZZ[s]);
  if (!enabled || !ctx || !out) return;
  if (ctx.state === 'running') return start(ctx, out, s);
  // The tap that wakes the audio is often the move itself: play it if the wake is quick enough to belong to it.
  const c = ctx, to = out, at = Date.now();
  void c.resume().then(() => { if (c.state === 'running' && Date.now() - at < 300) start(c, to, s); }, () => {});
}

function start(c: AudioContext, to: AudioNode, s: Sound) {
  // Never the same take twice running.
  const take = (last + 1 + Math.floor(Math.random() * (TAKES - 1))) % TAKES;
  last = take;
  const node = c.createBufferSource();
  node.buffer = buffer(c, s, take);
  node.connect(to);
  node.start();
}
