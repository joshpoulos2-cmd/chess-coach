import { Chess, type PieceSymbol } from 'chess.js';
import { useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { BOT_LEVELS, nearestLevel } from '../core/bot';
import { replay, START_FEN } from '../core/chess';
import { CLASS_NAME } from '../core/classify';
import { addMove, checkPosition, fresh, lineOf, pgnOf, readPosition, type Tree } from '../core/position';
import { abandonGame, lossOnAbandon, newId } from '../core/record';
import { handOver } from '../core/studyStore';
import type { Color } from '../core/types';
import { AidsSheet } from '../ui/AidsSheet';
import { ClassIcon } from '../ui/badges';
import { Board } from '../ui/Board';
import { BoardScreen, Button, Feedback, Page, Segmented, Sheet } from '../ui/common';
import { EvalBar, evalText } from '../ui/EvalBar';
import { Explorer } from '../ui/Explorer';
import { MoveStrip } from '../ui/MoveStrip';
import { Overlay } from '../ui/Overlay';
import { pieceUrl } from '../ui/piece';
import { captures, PlayerRow } from '../ui/PlayerRow';
import { marks, useGrade, useLive } from '../ui/useLive';
import { useLabTools } from '../ui/labTools';
import { DrawButton, DrawLayer, useDraw, DrawBar } from '../ui/Draw';

/** A route's position, or the starting one if it makes no sense. */
function load(args: string[]): Tree {
  try {
    if (args[0] === 'fen' && args[1]) {
      const start = new Chess(args[1]).fen();
      const moves = args[2]?.split(',') ?? [];
      return fresh(start, moves.slice(0, replay(start, moves).sans.length), 0);
    }
    if (args[0] === 'game') {
      const g = store.data.games[args[1] ?? ''];
      if (g) return fresh(g.startFen, g.moves, Math.min(g.moves.length, Number(args[2] ?? g.moves.length)));
    }
  } catch { /* fall through */ }
  return fresh(START_FEN);
}

const PIECE_NAMES: Record<PieceSymbol, string> = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
/** "white pawn" or "empty", for a square of the editor. */
const pieceWords = (code?: string) => (code ? `${code[0] === 'w' ? 'white' : 'black'} ${PIECE_NAMES[code[1]!.toLowerCase() as PieceSymbol]}` : 'empty');

function Editor({ fen, onDone, onCancel }: { fen: string; onDone: (fen: string) => void; onCancel: () => void }) {
  const [pieces, setPieces] = useState(() => new Map(new Chess(fen, { skipValidation: true }).board().flat()
    .flatMap((p) => (p ? [[p.square as string, p.color + p.type.toUpperCase()] as const] : []))));
  const [brush, setBrush] = useState('');
  const [turn, setTurn] = useState(fen.split(' ')[1] as 'w' | 'b');
  const [problem, setProblem] = useState('');
  const draw = useDraw('setup');
  const squares = [8, 7, 6, 5, 4, 3, 2, 1].flatMap((r) => [...'abcdefgh'].map((f) => f + r));
  const tap = (sq: string) => {
    const next = new Map(pieces);
    if (!brush || next.get(sq) === brush) next.delete(sq);
    else next.set(sq, brush);
    setPieces(next);
    setProblem('');
  };
  const done = () => {
    const rows = [8, 7, 6, 5, 4, 3, 2, 1].map((r) => [...'abcdefgh'].map((f) => {
      const p = pieces.get(f + r);
      return p ? (p[0] === 'w' ? p[1]! : p[1]!.toLowerCase()) : '1';
    }).join('').replace(/1+/g, (m) => String(m.length))).join('/');
    // Castling is offered wherever king and rook still stand at home.
    const has = (sq: string, p: string) => pieces.get(sq) === p;
    const castle = [has('e1', 'wK') && has('h1', 'wR') ? 'K' : '', has('e1', 'wK') && has('a1', 'wR') ? 'Q' : '',
      has('e8', 'bK') && has('h8', 'bR') ? 'k' : '', has('e8', 'bK') && has('a8', 'bR') ? 'q' : ''].join('') || '-';
    const out = `${rows} ${turn} ${castle} - 0 1`;
    const bad = checkPosition(out);
    if (bad) setProblem(bad);
    else onDone(out);
  };
  return (
    <Page title="Board editor" back={onCancel} right={<DrawButton draw={draw} />}>
      <div class="editor-wrap"><div class="editor">
        {squares.map((sq) => (
          <button type="button" key={sq} aria-label={`${sq}, ${pieceWords(pieces.get(sq))}`} onClick={() => tap(sq)}
            class={(sq.charCodeAt(0) + Number(sq[1])) % 2 ? 'light' : 'dark'}>
            {pieces.has(sq) && <img src={pieceUrl(pieces.get(sq)!)} alt="" />}
          </button>
        ))}
      </div><DrawLayer draw={draw} orientation="white" /></div>
      {draw.on && <DrawBar draw={draw} />}
      <div class="palette">
        {(['w', 'b'] as const).flatMap((c) => (Object.keys(PIECE_NAMES) as PieceSymbol[]).map((t) => {
          const code = c + t.toUpperCase();
          return (
            <button type="button" key={code} class={brush === code ? 'on' : ''} aria-pressed={brush === code}
              aria-label={`${c === 'w' ? 'White' : 'Black'} ${PIECE_NAMES[t]}`} onClick={() => setBrush(code)}>
              <img src={pieceUrl(code)} alt="" />
            </button>
          );
        }))}
      </div>
      <div class="chips">
        <button type="button" class={`chip${brush ? '' : ' good'}`} onClick={() => setBrush('')}>Erase</button>
        <button type="button" class="chip" onClick={() => setPieces(new Map())}>Clear board</button>
      </div>
      <Segmented label="Side to move" value={turn} onChange={setTurn} options={[['w', 'White to move'], ['b', 'Black to move']]} />
      {problem && <div class="banner error" role="alert"><p>{problem}</p></div>}
      <Button variant="primary" block onClick={done}>Use this position</Button>
    </Page>
  );
}

export function BoardLab({ args }: { args: string[] }) {
  const p = useStore().data.profile;
  const aids = p.settings.studyAids;
  const [tree, setTree] = useState(() => load(args));
  const [flipped, setFlipped] = useState(false);
  const [sheet, setSheet] = useState<'aids' | 'menu' | 'load' | 'play' | 'abandon' | null>(null);
  const [editing, setEditing] = useState(args[0] === 'edit');
  const [explore, setExplore] = useState(false);
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const [bot, setBot] = useState(() => nearestLevel(p.elo.play));

  const line = lineOf(tree);
  const { fens, sans } = replay(tree.start, line);
  const at = Math.min(tree.cursor, sans.length);
  const fen = fens[at]!;
  const last = at > 0 ? line[at - 1]! : null;
  const turn: Color = fen.split(' ')[1] === 'w' ? 'white' : 'black';
  const orientation: Color = flipped ? 'black' : 'white';
  const top: Color = flipped ? 'white' : 'black';
  const tools = useLabTools(fen, orientation);
  const live = useLive(editing ? null : fen, tools.lines ? { ...aids, bar: true } : aids);
  const grade = useGrade(aids.feedback && last ? fens[at - 1]! : null, aids.feedback ? last : null);
  const here = new Chess(fen);
  const over = here.isGameOver();
  const material = captures(tree.start, line.slice(0, at));

  const move = (uci: string) => { setMessage(''); setTree(addMove(tree, uci)); };
  const step = (n: number) => setTree({ ...tree, cursor: Math.max(0, Math.min(sans.length, n)) });
  const replace = (start: string, moves: string[] = []) => { setTree(fresh(start, moves)); setMessage(''); setSheet(null); setEditing(false); };
  const copy = async (what: string, value: string) => {
    setSheet(null);
    try { await navigator.clipboard.writeText(value); setMessage(`${what} copied.`); }
    catch { setMessage(value); }
  };
  const share = async () => {
    setSheet(null);
    const value = line.length ? pgnOf(tree.start, line) : fen;
    if (!navigator.share) return copy('Position', value);
    await navigator.share({ text: value }).catch(() => {});
  };
  const playFrom = (abandon = false) => {
    const current = store.data.current;
    if (!abandon && current && lossOnAbandon(current)) return setSheet('abandon');
    if (abandon) void abandonGame(store);
    void store.commit((tx) => tx.current({
      id: newId(), startedAt: Date.now(), userColor: turn, botElo: bot, coach: false, rated: false, startFen: fen, moves: [],
    }));
    go('/game');
  };

  if (editing) return <Editor fen={fen} onCancel={() => (args[0] === 'edit' && !line.length && tree.start === START_FEN ? back('/more') : setEditing(false))} onDone={(f) => replace(f)} />;

  const row = (side: Color) => (
    <PlayerRow name={side === 'white' ? 'White' : 'Black'} color={side} taken={material.taken[side]} lead={material.lead[side]} />
  );
  const result = here.isCheckmate() ? 'Checkmate' : here.isStalemate() ? 'Stalemate' : over ? 'Draw' : '';
  return (
    <>
      <BoardScreen
        title="Analysis" sub={result || `${turn === 'white' ? 'White' : 'Black'} to move${aids.bar && live.a ? `, ${evalText(live.a)}` : ''}`}
        onBack={() => back('/play')}
        right={<><Button variant={explore ? 'primary' : 'ghost'} icon="learn" label="Explorer" onClick={() => { tools.close(); setExplore(!explore); }} />{tools.buttons(() => setExplore(false))}</>}
        above={<><EvalBar value={live.a} orientation={orientation} on={aids.bar} />{row(top)}</>}
        board={<Board fen={tools.player.fen ?? fen} orientation={orientation} movable={over || tools.player.line ? false : 'both'} onMove={move}
          lastMove={tools.player.line ? tools.player.lastMove : last ? [last.slice(0, 2), last.slice(2, 4)] : null}>
          {!tools.player.line && <Overlay orientation={orientation} {...marks(fen, turn, aids, live.a, live.threat)}
            badge={grade && last ? { square: last.slice(2, 4), cls: grade } : null} />}
          {tools.layer}
        </Board>}
        below={explore ? null : row(top === 'white' ? 'black' : 'white')}
        panel={explore ? <Explorer startFen={tree.start} moves={line.slice(0, at)} onPlay={move}
          onGame={(moves, ply) => setTree(fresh(START_FEN, moves, ply))} /> : tools.panel(live.a) ?? <>
          {tree.side && (
            <div class="chips">
              <button type="button" class={`chip${tree.inSide ? '' : ' good'}`} onClick={() => setTree({ ...tree, inSide: false, cursor: tree.side!.at })}>Main line</button>
              <button type="button" class={`chip${tree.inSide ? ' good' : ''}`} onClick={() => setTree({ ...tree, inSide: true, cursor: tree.side!.at + 1 })}>Variation</button>
            </div>
          )}
          {sans.length > 0 && <MoveStrip startFen={tree.start} sans={sans} at={at} from={tree.inSide ? tree.side!.at : 0} onPick={step} />}
          {grade && sans[at - 1]
            ? <div class="feedback info"><strong><ClassIcon cls={grade} />{sans[at - 1]}: {CLASS_NAME[grade]}</strong></div>
            : <Feedback title={message || (sans.length ? '' : 'Move either side')}>{sans.length ? '' : 'Or load a position from the menu.'}</Feedback>}
        </>}
        actions={<>
          <Button icon="aids" label="Aids" onClick={() => setSheet('aids')} />
          <Button icon="back" label="Undo" disabled={at === 0} onClick={() => step(at - 1)} />
          <Button icon="next" label="Redo" disabled={at >= sans.length} onClick={() => step(at + 1)} />
          <Button icon="flip" label="Flip board" onClick={() => setFlipped(!flipped)} />
          <Button icon="menu" label="Board menu" onClick={() => setSheet('menu')} />
        </>}
      />
      {sheet === 'aids' && (
        <AidsSheet aids={aids} onClose={() => setSheet(null)} onChange={(next) => void store.commit((tx) => { tx.profile.settings.studyAids = next; })} />
      )}
      {sheet === 'menu' && (
        <Sheet title="Board" onClose={() => setSheet(null)}>
          <Button disabled={over} onClick={() => setSheet('play')}>Play from here</Button>
          <Button onClick={() => { setText(''); setMessage(''); setSheet('load'); }}>Load FEN or PGN</Button>
          <Button onClick={() => { setSheet(null); setEditing(true); }}>Set up a position</Button>
          <Button onClick={() => void copy('FEN', fen)}>Copy FEN</Button>
          <Button onClick={() => void copy('PGN', pgnOf(tree.start, line))}>Copy PGN</Button>
          <Button onClick={() => void share()}>Share</Button>
          <Button onClick={() => { handOver(tree.start, tree.main, orientation, tree.side); go('/studies/add'); }}>Save to a study</Button>
          <Button onClick={() => replace(START_FEN)}>New board</Button>
        </Sheet>
      )}
      {sheet === 'load' && (
        <Sheet title="Load FEN or PGN" onClose={() => setSheet(null)}>
          <textarea rows={6} value={text} aria-label="FEN or PGN" placeholder="Paste here" autocapitalize="off" spellcheck={false}
            onInput={(e) => setText(e.currentTarget.value)} />
          {message && <div class="banner error" role="alert"><p>{message}</p></div>}
          <Button variant="primary" disabled={!text.trim()} onClick={() => {
            try { const r = readPosition(text); replace(r.start, r.moves); } catch (e) { setMessage((e as Error).message); }
          }}>Load</Button>
        </Sheet>
      )}
      {sheet === 'play' && (
        <Sheet title="Play from here" onClose={() => setSheet(null)}>
          <p class="muted">You take {turn}. Unrated.</p>
          <label class="setting">
            <h3>Opponent: {bot}</h3>
            <input type="range" min={BOT_LEVELS[0]} max={BOT_LEVELS.at(-1)} step={100} value={bot} onInput={(e) => setBot(Number(e.currentTarget.value))} />
          </label>
          <Button variant="primary" onClick={() => playFrom()}>Start</Button>
        </Sheet>
      )}
      {sheet === 'abandon' && (
        <Sheet title="Abandon the current game?" onClose={() => setSheet(null)}>
          <p class="muted">It is rated and under way, so it counts as a loss.</p>
          <Button variant="danger" onClick={() => playFrom(true)}>Take the loss and start</Button>
          <Button onClick={() => setSheet(null)}>Keep the game</Button>
        </Sheet>
      )}
    </>
  );
}
