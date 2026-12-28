import type { Square } from 'chess.js';
import { Chess } from 'chess.js';
import { useState } from 'preact/hooks';
import { tryMove } from '../../core/chess';
import { moveTasks, ROUND, squareOptions, squares, type MoveTask } from '../../core/notation';
import { play } from '../../core/sound';
import { Board } from '../../ui/Board';
import { BoardScreen, Button, Feedback } from '../../ui/common';
import { leave, Series, type ItemProps } from '../../ui/Round';

interface SquareItem { square: Square; options: Square[] }

/** A bare board with one square marked, drawn without coordinates whatever your setting. */
function Marked({ square, side }: { square: string; side: 'white' | 'black' }) {
  const files = side === 'white' ? [...'abcdefgh'] : [...'hgfedcba'];
  const ranks = side === 'white' ? [...'87654321'] : [...'12345678'];
  return (
    <div class="coord-board" role="img" aria-label={`${side === 'white' ? 'White' : 'Black'} at the bottom, one square marked`}>
      {ranks.map((r, y) => files.map((f, x) => (
        <button type="button" key={f + r} tabIndex={-1} aria-hidden="true" data-square={f + r}
          class={`${(x + y) % 2 ? 'dark' : 'light'}${square === f + r ? ' marked' : ''}`} />
      )))}
    </div>
  );
}

function SquareQuestion({ item, level, title, sub, onScore, onNext, nextLabel }: ItemProps<SquareItem>) {
  const side = level % 2 ? 'white' : 'black';
  const [answer, setAnswer] = useState<string | null>(null);
  const [file, setFile] = useState('');
  const right = answer === item.square;
  const give = (s: string) => {
    if (answer) return;
    setAnswer(s);
    play(s === item.square ? 'tick' : 'fail');
    onScore(Number(s === item.square), 1);
  };
  return (
    <BoardScreen
      title={title} sub={sub} onBack={leave} board={<Marked square={item.square} side={side} />}
      panel={answer
        ? <Feedback tone={right ? 'good' : 'bad'} title={right ? `Yes, ${item.square}` : `It is ${item.square}, not ${answer}`}>
          Files run a to h from White's left. Ranks run 1 to 8 from White's side.
        </Feedback>
        : <>
          <p class="ask">{side === 'white' ? 'White' : 'Black'} is at the bottom. Which square is marked?</p>
          {level <= 2
            ? <div class="choices">{item.options.map((s) => <Button key={s} onClick={() => give(s)}>{s}</Button>)}</div>
            : <>
              <div class="keys" role="group" aria-label="File">
                {[...'abcdefgh'].map((f) => <button type="button" key={f} class={file === f ? 'on' : ''} aria-pressed={file === f} onClick={() => setFile(f)}>{f}</button>)}
              </div>
              <div class="keys" role="group" aria-label="Rank">
                {[...'12345678'].map((r) => <button type="button" key={r} disabled={!file} onClick={() => give(file + r)}>{r}</button>)}
              </div>
            </>}
        </>}
      actions={answer ? <Button variant="primary" onClick={onNext}>{nextLabel}</Button> : null}
    />
  );
}

export const NameSquareTrainer = () => (
  <Series id="naming" Item={SquareQuestion}
    load={async () => squares(ROUND).map((square) => ({ square, options: squareOptions(square) }))}
    about="Ten squares. The letter is the file, counted from White's left, and the number is the rank." />
);

const PIECE: Record<string, string> = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight' };
/** The written move in words. */
function spoken(san: string): string {
  if (san.startsWith('O-O-O')) return 'castles on the queen side';
  if (san.startsWith('O-O')) return 'castles on the king side';
  const to = /([a-h][1-8])(=[QRBN])?[+#]?$/.exec(san)!;
  return [
    PIECE[san[0]!] ?? 'pawn', san.includes('x') ? 'takes on' : 'to', to[1],
    to[2] ? `and becomes a ${PIECE[to[2][1]!]}` : '', san.endsWith('#') ? 'with mate' : san.endsWith('+') ? 'with check' : '',
  ].filter(Boolean).join(' ');
}

function MoveQuestion({ item, title, sub, onScore, onNext, nextLabel }: ItemProps<MoveTask>) {
  const [given, setGiven] = useState<string | null>(null);
  const after = new Chess(item.fen);
  const move = tryMove(after, item.uci)!;
  const color = move.color === 'w' ? 'white' : 'black';
  const right = given === item.san;
  const give = (san: string) => {
    if (given) return;
    setGiven(san);
    play(san === item.san ? 'tick' : 'fail');
    onScore(Number(san === item.san), 1);
  };
  const onMove = (uci: string) => {
    const m = tryMove(new Chess(item.fen), uci);
    if (m) give(m.san);
  };
  // To name a move you see it played; to play one you see the position before it.
  const seen = item.kind === 'name' || given !== null;
  return (
    <BoardScreen
      title={title} sub={sub} onBack={leave} turn={item.kind === 'play' && !given ? color : undefined}
      board={<Board fen={seen ? after.fen() : item.fen} orientation={item.orientation} lastMove={seen ? [move.from, move.to] : null}
        arrows={seen ? [{ from: move.from, to: move.to, color: 'blue' }] : []}
        movable={item.kind === 'play' && !given ? color : false} onMove={onMove} />}
      panel={given
        ? <Feedback tone={right ? 'good' : 'bad'} title={right ? `Yes, ${item.san}` : `It was ${item.san}, not ${given}`}>
          {item.san} means: {spoken(item.san)}.
        </Feedback>
        : item.kind === 'play'
          ? <Feedback title={`Play ${item.san}`} />
          : <>
            <p class="ask">{color === 'white' ? 'White' : 'Black'} just played. How is it written?</p>
            <div class="choices">{item.options.map((s) => <Button key={s} onClick={() => give(s)}>{s}</Button>)}</div>
          </>}
      actions={given ? <Button variant="primary" onClick={onNext}>{nextLabel}</Button> : null}
    />
  );
}

export const ReadMoveTrainer = () => (
  <Series id="read" Item={MoveQuestion} load={async (level) => moveTasks(level)}
    about="Ten moves. K is king, Q queen, R rook, B bishop, N knight, and a pawn has no letter. x means takes, + means check." />
);
