const PIECE: Record<string, string> = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight' };
const square = (s: string) => `${s[0] === 'a' ? 'A' : s[0]} ${s[1]}`;
const suffix = (s?: string) => (s === '+' ? ' check' : s === '#' ? ' mate' : '');

/** Chess notation written out, so the voice does not spell it oddly. */
export function spoken(text: string): string {
  return text
    // A move that opens a sentence gets a pause before the words, as in "O-O, takes your king out".
    .replace(/(^|\. )((?:O-O(?:-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?)[+#]?) (?=(?:takes|puts|wins|gives|attacks|forks|pins|skewers|brings|defends|opens|gets|threatens|allows|leaves|lets|is|passes|misses|loosens|pushes|uncovers|checks|removes|makes|trades|was)\b)/g, '$1$2, ')
    .replace(/\bO-O-O\b([+#])?/g, (_, c) => `castles long${suffix(c)}`)
    .replace(/\bO-O\b([+#])?/g, (_, c) => `castles short${suffix(c)}`)
    .replace(/\b([KQRBN])([a-h]?[1-8]?)(x?)([a-h][1-8])([+#])?/g,
      (_, p, from, x, to, c) => `${PIECE[p]}${from ? ` ${from}` : ''}${x ? ' takes' : ''} ${square(to)}${suffix(c)}`)
    .replace(/\b(?:([a-h])x)?([a-h][18])=([QRBN])([+#])?/g,
      (_, f, to, p, c) => `${f ? `${f} takes ` : ''}${square(to)} makes a ${PIECE[p]}${suffix(c)}`)
    .replace(/\b([a-h])x([a-h][1-8])([+#])?/g, (_, f, to, c) => `${f} takes ${square(to)}${suffix(c)}`)
    // Any square left over, as in "on e4" or "e4 puts", is read letter then number.
    .replace(/\b([a-h])([1-8])\b/g, (_, f, r) => square(f + r))
    .replace(/\.\.\./g, ', ');
}

export const canSpeak = () => typeof speechSynthesis !== 'undefined';

export function hush() {
  if (canSpeak()) speechSynthesis.cancel();
}

/** Uses a voice built into the device, so it works offline. */
export function speak(text: string) {
  if (!canSpeak()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(spoken(text));
  const local = speechSynthesis.getVoices().filter((v) => v.localService && v.lang.startsWith('en'));
  const voice = local.find((v) => v.lang === 'en-GB') ?? local[0];
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? 'en-GB';
  speechSynthesis.speak(u);
}

// iPhone only allows speech once something has been said during a tap.
if (typeof window !== 'undefined' && canSpeak()) {
  addEventListener('pointerdown', () => speechSynthesis.speak(new SpeechSynthesisUtterance('')), { once: true, capture: true });
}
