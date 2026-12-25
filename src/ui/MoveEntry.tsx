/**
 * Making a move with VoiceOver or a keyboard. It is out of sight until the keyboard reaches it,
 * cannot be touched, and hands the move to the board, which plays it as a tap would.
 */
import type { PieceSymbol } from 'chess.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { NAME } from '../core/chess';
import { choices, destinations, movers, typedMove, type Choice } from '../core/moveEntry';
import { announce } from './announce';
import '../styles/move-entry.css';

interface Props {
  fen: string;
  /** The side whose pieces may be moved; null when no move is wanted now. */
  color: 'w' | 'b' | null;
  /** Squares a piece could be queued to while it is the other side's turn. */
  reach: (from: string) => string[];
  onPlay: (from: string, to: string, promotion?: PieceSymbol) => void;
}

/** A board is often rebuilt after a move: keyboard focus carries over to the new one. */
let carried: { field: string; t: number } | null = null;

export function MoveEntry({ fen, color, reach, onPlay }: Props) {
  const box = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(() => !!carried && Date.now() - carried.t < 500 && carried.field !== 'open');
  const [held, setHeld] = useState(open);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [promotion, setPromotion] = useState<PieceSymbol>('q');
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const want = useRef('');

  const field = (name: string) => box.current?.querySelector<HTMLElement>(`[data-field="${name}"]`);
  useEffect(() => {
    const was = carried;
    carried = null;
    if (was && Date.now() - was.t < 500 && document.activeElement === document.body) field(was.field)?.focus();
  }, []);
  // Before the board is torn down, note where the keyboard was.
  useLayoutEffect(() => () => {
    const at = document.activeElement as HTMLElement | null;
    if (at && box.current?.contains(at)) carried = { field: at.dataset.field ?? 'open', t: Date.now() };
  }, []);
  useLayoutEffect(() => {
    if (want.current) { field(want.current)?.focus(); want.current = ''; }
  });
  useEffect(() => { setFrom(''); setTo(''); setPromotion('q'); setNote(''); }, [fen]);

  if (!color && !held) return null;

  const turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const queued = !!color && turn !== color;
  // Worked out only while the choices are on show.
  const all: Choice[] = open && color ? choices(fen, color, reach) : [];
  const places = from ? destinations(all, from) : [];
  const place = places.find((p) => p.to === to);

  const say = (words: string) => { setNote(words); announce(words); };
  const play = (m: { from: string; to: string; piece: PieceSymbol; promotion?: PieceSymbol }) => {
    setFrom(''); setTo(''); setText(''); setNote('');
    if (queued) say(`Premove set: ${NAME[m.piece]} ${m.from} to ${m.to}.`);
    onPlay(m.from, m.to, m.promotion);
  };
  const submit = (e: Event) => {
    e.preventDefault();
    if (!color) return say('There is no move to make now.');
    if (text.trim()) {
      const got = typedMove(text, all);
      if ('problem' in got) {
        // Selected, so that typing again replaces it.
        (field('typed') as HTMLInputElement | null)?.select();
        return say(got.problem === 'which' ? `More than one piece can do ${text.trim()}. Add the square it starts on.`
          : `${text.trim()} is not a move here.`);
      }
      want.current = 'typed';
      return play(got.move);
    }
    const piece = all.find((c) => c.from === from);
    if (!piece || !place) return say('Choose a piece and a square first, or type a move.');
    want.current = 'from';
    play({ from, to, piece: piece.piece, promotion: place.promotes ? promotion : undefined });
  };
  const close = () => { setOpen(false); want.current = 'open'; };

  return (
    <form class="move-entry" ref={box} aria-label="Make a move" onSubmit={submit}
      onFocusIn={() => setHeld(true)}
      onFocusOut={(e) => { if (e.relatedTarget && !box.current!.contains(e.relatedTarget as Node)) { setHeld(false); setOpen(false); } }}
      onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); close(); } }}>
      <button type="button" data-field="open" aria-expanded={open} aria-label={open ? 'Close the move choices' : undefined}
        onClick={() => { if (open) close(); else { setOpen(true); want.current = 'from'; } }}>
        {open ? '×' : 'Make a move'}
      </button>
      {open && <>
        <span class="move-entry-lists">
          <select data-field="from" aria-label="Piece" value={from} onChange={(e) => { setFrom(e.currentTarget.value); setTo(''); setText(''); }}>
            <option value="">{color ? 'Which piece' : 'No move now'}</option>
            {movers(all).map((m) => <option key={m.from} value={m.from}>{m.label}</option>)}
          </select>
          <select data-field="to" aria-label="Destination" value={to} onChange={(e) => { setTo(e.currentTarget.value); setText(''); }}>
            <option value="">{from ? 'To where' : 'Piece first'}</option>
            {places.map((p) => <option key={p.to} value={p.to}>{p.label}</option>)}
          </select>
          {place?.promotes && (
            <select data-field="promotion" aria-label="Promote to" value={promotion} onChange={(e) => setPromotion(e.currentTarget.value as PieceSymbol)}>
              {(['q', 'n', 'r', 'b'] as const).map((p) => <option key={p} value={p}>{NAME[p]}</option>)}
            </select>
          )}
        </span>
        <input data-field="typed" aria-label="Or type a move, such as Nf3 or e2e4" placeholder="Type" value={text}
          autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck={false} enterKeyHint="go"
          onInput={(e) => setText(e.currentTarget.value)} />
        <button type="submit" data-field="move">{queued ? 'Premove' : 'Move'}</button>
        {note && <span class="move-entry-note">{note}</span>}
      </>}
    </form>
  );
}
