/** One layout for going through a game: what the coach says, the board, the moves and four buttons. */
import { Chess } from 'chess.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { go, useStore } from '../../app';
import { sanOf, tryMove, uciOf } from '../../core/chess';
import { CLASS_NAME, isSlip } from '../../core/classify';
import { does, swapSides, toldBefore } from '../../core/coach';
import { getEngine } from '../../core/engine';
import { isMine } from '../../core/mistakes';
import { analyseLink } from '../../core/position';
import { acceptedMoves } from '../../core/review';
import { moveTitle } from '../../core/reviewSays';
import { moveSound, play } from '../../core/sound';
import { stepSound } from '../../core/stepSound';
import { duration, shortTime, timeSpent } from '../../core/timeUse';
import type { Evaluation, Game, GameReview, MoveClass } from '../../core/types';
import { ClassIcon } from '../badges';
import { Board } from '../Board';
import { Button, Sheet } from '../common';
import { DrawBar, DrawLayer, useDraw } from '../Draw';
import { EngineLines } from '../EngineLines';
import { EvalBar, evalText } from '../EvalBar';
import { Explorer } from '../Explorer';
import { Switch } from '../GameOptions';
import { Bubble, GameFrame, useOpening } from '../GameFrame';
import { Icon, type IconName } from '../icons';
import { PlayerBox, usePlayer } from '../LinePlayer';
import { MoveNav } from '../MoveNav';
import { Overlay } from '../Overlay';
import { Spoken } from '../Speak';
import { marks, useLive } from '../useLive';
import { gradeDots, Graph } from './Graph';
import { ReviewSwitches } from './Summary';
import { useFollow } from './useFollow';

const toneOf = (c: MoveClass) => (c === 'mistake' || c === 'miss' || c === 'blunder' ? 'bad' : c === 'inaccuracy' ? 'warn' : 'good');

/** The marks chess books put after a move, so that a grade is not told by colour alone. */
const STRIP_MARK: Partial<Record<MoveClass, string>> = { brilliant: '!!', great: '!', inaccuracy: '?!', mistake: '?', miss: ' ✕', blunder: '??' };

/** The evaluation beside what is said: pale when White is better, dark when Black is. */
const Chip = ({ value }: { value: Evaluation }) =>
  <em class={`rv-eval ${value.cp >= 0 ? 'white' : 'black'}`}>{evalText(value)}</em>;

export function View({ game, review, fens, sans, at, setAt, keys, busy, onSummary }: {
  game: Game; review: GameReview; fens: string[]; sans: string[]; at: number; setAt: (ply: number) => void;
  /** Where "Next" stops. */ keys: number[]; /** The engine is wanted elsewhere. */ busy: boolean; onSummary: () => void;
}) {
  const [best, setBest] = useState(false);
  /** Trying a better move: what was played on the board, if anything, and whether it holds. */
  const [retry, setRetry] = useState<{ uci?: string; ok?: boolean; checking?: boolean } | null>(null);
  /** Added to when a try is refused, so that the piece slides back. */
  const [sync, setSync] = useState(0);
  const [tool, setTool] = useState<'lines' | 'explorer' | null>(null);
  const [sheet, setSheet] = useState(false);
  const attempt = useRef(new AbortController());
  const aids = useStore().data.profile.settings.studyAids;
  const opening = useOpening(fens);
  const [spent] = useState(() => timeSpent(game));

  const move = at > 0 ? review.moves[at - 1]! : null;
  const me = game.userColor[0];
  const own = isMine(game);
  const mineAt = (ply: number) => ply > 0 && fens[ply - 1]!.split(' ')[1] === me;
  const better = move && move.best && move.uci !== move.best ? move : null;
  const trying = retry && move;
  const viewingBest = !trying && best && !!better;
  const nextKey = keys.find((k) => k > at);
  /** A try is still being looked for, so the answers stay shut. */
  const looking = !!trying && !retry.ok;

  const stopRetry = () => { attempt.current.abort(); setRetry(null); };
  const reset = () => { stopRetry(); setBest(false); };
  const pick = (ply: number) => { reset(); setAt(Math.max(0, Math.min(sans.length, ply))); };
  useEffect(() => () => attempt.current.abort(), []);

  /** The position before the move, with what was tried or what was best played on it. */
  const after = (uci: string) => { const c = new Chess(fens[at - 1]!); const m = tryMove(c, uci); return m ? c.fen() : fens[at - 1]!; };
  const tried = trying && retry.uci && (retry.checking || retry.ok) ? after(retry.uci) : null;
  const shown = trying ? tried ?? fens[at - 1]! : viewingBest ? after(move!.best) : fens[at]!;
  const onBoard = viewingBest ? move!.best : trying ? (tried ? retry.uci! : null) : at > 0 ? game.moves[at - 1]! : null;

  // A line belongs to the move it was opened on; Best and Retry close it themselves.
  const player = usePlayer(String(at));
  const draw = useDraw(player.fen ?? shown);
  const follow = useFollow(game, review, fens, at, player);
  // The engine only runs for its lines. Stepping through uses what the review already found.
  const live = useLive(tool === 'lines' && !busy && !follow.busy && !player.line && !trying ? shown : null,
    { bar: true, suggest: aids.suggest, threats: aids.threats, feedback: false });
  const value = player.line ?? live.a ?? review.evals[trying || viewingBest ? at - 1 : at]!;

  const onTry = async (played: string) => {
    const before = fens[at - 1]!;
    const m = tryMove(new Chess(before), played);
    if (!m || !retry) return;
    play(moveSound(m.san));
    const uci = uciOf(m);
    const settle = (ok: boolean) => {
      setRetry({ uci, ok });
      if (!ok) setSync((n) => n + 1);
      play(ok ? 'success' : 'fail');
    };
    if (uci === move!.best) return settle(true);
    attempt.current = new AbortController();
    setRetry({ uci, checking: true });
    try {
      settle((await acceptedMoves(getEngine(), before, attempt.current.signal)).includes(uci));
    } catch { /* left the move */ }
  };

  const toggleBest = () => {
    const to = !viewingBest;
    stopRetry();
    player.close();
    setBest(to);
    play(moveSound(to ? move!.bestSan : sans[at - 1]!));
  };
  const next = () => {
    if (nextKey === undefined) return onSummary();
    const sound = stepSound(sans, at, nextKey);
    if (sound) play(sound);
    pick(nextKey);
  };

  /** The review's note speaks to the mover, so the opponent's slips are told from your side. */
  const note = () => {
    if (!move) return '';
    if (!isSlip(move.cls)) {
      // Reviews saved before praise needed a reason.
      const said = / is (the best move|nearly as good as anything)\.$/.test(move.note) ? does(fens[at - 1]!, move.uci, false, toldBefore(game.startFen, game.moves, at - 1)) : move.note;
      return own && !mineAt(at) ? swapSides(said) : said;
    }
    if (!own || mineAt(at)) return move.note;
    const reply = review.moves[at];
    if (!reply) return 'The game ended here.';
    return isSlip(reply.cls) ? `A chance for you. ${reply.bestSan} would have made use of it.` : `You answered with ${reply.san}.`;
  };
  const took = spent && at > 0 && spent[at - 1] !== null ? ` Took ${duration(spent[at - 1]!)}.` : '';
  const title = (cls: MoveClass, text: string) => <><ClassIcon cls={cls} /><span>{text}</span><Chip value={value} /></>;

  const bubble = !move
    ? <Bubble who="coach" title={<><span>The start</span><Chip value={value} /></>}>Step through with the arrows.</Bubble>
    : trying ? (
      <Bubble who="coach" tone={retry.ok === undefined ? undefined : retry.ok ? 'good' : 'bad'}
        title={retry.checking ? 'Checking' : retry.ok ? 'That works' : retry.ok === false ? 'Not that one' : 'Find a better move'}>
        {retry.ok ? `${move.bestSan} was the engine's first choice.` : retry.ok === false ? 'Have another go, or show the answer.' : `Play something better than ${sans[at - 1]}.`}
      </Bubble>
    ) : viewingBest ? (
      <Bubble who="coach" tone="good" title={title('best', `${move.bestSan} was the move`)}>Played from the position before {sans[at - 1]}.</Bubble>
    ) : (
      <Bubble who="coach" tone={toneOf(move.cls)} title={title(move.cls, moveTitle(sans[at - 1]!, move.cls))}>{note()}{took}</Bubble>
    );

  const closeTool = () => { setTool(null); player.close(); };
  const closeRow = <Button onClick={closeTool}>Close</Button>;
  const message = draw.on ? <DrawBar draw={draw} />
    : tool === 'explorer' ? <>
      <Explorer startFen={game.startFen} moves={game.moves.slice(0, viewingBest || trying ? at - 1 : at)}
        onPlay={(u) => {
          if (!viewingBest && !trying && u === game.moves[at]) return pick(at + 1);
          const c = new Chess(shown);
          tryMove(c, u);
          go(analyseLink(c.fen()));
        }} />
      {closeRow}
    </> : tool === 'lines' ? <><PlayerBox player={player} /><EngineLines fen={shown} a={live.a} player={player} />{closeRow}</>
      : player.line ? <PlayerBox player={player} />
        : <>{bubble}{follow.failed && <p class="muted small">The engine failed. Tap Show to try again.</p>}<Spoken text={move ? `${sans[at - 1]}. ${note()}` : ''} /></>;

  const arrow = better && !trying && !viewingBest && isSlip(better.cls) && !player.line
    ? [{ from: better.best.slice(0, 2), to: better.best.slice(2, 4) }] : [];
  const badge = !aids.feedback || !onBoard || player.line || trying ? null
    : { square: onBoard.slice(2, 4), cls: viewingBest ? ('best' as const) : move!.cls };
  const canRetry = !!better && isSlip(better.cls) && mineAt(at);

  const act = (icon: IconName, label: string, on: () => void, disabled: boolean, pressed?: boolean) => (
    <button type="button" class={`bar-btn${pressed ? ' accent' : ''}`} disabled={disabled} aria-pressed={pressed} onClick={on}>
      <Icon name={icon} size={22} /><span>{label}</span>
    </button>
  );

  return (
    <>
      <GameFrame compact talk
        title={opening.replace(/^[A-E]\d\d /, '') || 'Game review'} onBack={() => { reset(); onSummary(); }}
        right={<Button variant="ghost" icon="menu" label="Review tools" onClick={() => setSheet(true)} />}
        board={<>
          {aids.bar && <div class="gf-eval"><EvalBar value={value} orientation={game.userColor} on /></div>}
          <Board fen={player.fen ?? shown} orientation={game.userColor} sync={sync}
            lastMove={player.line ? player.lastMove : onBoard ? [onBoard.slice(0, 2), onBoard.slice(2, 4)] : null}
            arrows={arrow} movable={trying && !retry.ok && !retry.checking ? game.userColor : false} onMove={(u) => void onTry(u)}>
            <Overlay orientation={game.userColor} badge={badge}
              {...(tool === 'lines' && !player.line ? marks(shown, game.userColor, aids, live.a, live.threat) : {})} />
            <DrawLayer draw={draw} orientation={game.userColor} fen={player.fen ?? shown} />
          </Board>
        </>}
        message={message}
        nav={<>
          <MoveNav startFen={game.startFen} sans={sans} at={at} onPick={pick} note={(i) => (spent?.[i] == null ? null : shortTime(spent[i]!))}
            mark={(i) => { const c = review.moves[i]!.cls; return { cls: c, text: STRIP_MARK[c] ?? '', name: CLASS_NAME[c] }; }} />
          <div class="rv-graph">
            <Graph evals={review.evals} at={at} dots={gradeDots(review.moves, fens, own ? me! : null)}
              onPick={(ply) => { const sound = stepSound(sans, at, ply); if (sound) play(sound); pick(ply); }} />
          </div>
        </>}
        bar={<>
          {act('run', follow.busy ? 'Working' : 'Show', () => { reset(); void follow.show(); }, !follow.can || follow.busy || looking || busy)}
          {act('target', 'Best', toggleBest, !better || looking, viewingBest)}
          {looking
            ? act('eye', 'Show answer', () => { stopRetry(); setBest(true); play(moveSound(sanOf(fens[at - 1]!, move!.best))); }, false)
            : act('undo', 'Retry', () => { closeTool(); setBest(false); setRetry({}); }, !canRetry || !!trying)}
          <button type="button" class="rv-next" onClick={next}>
            <span>{nextKey === undefined ? 'Done' : 'Next'}</span><Icon name={nextKey === undefined ? 'check' : 'next'} size={20} />
          </button>
        </>}
      />
      {sheet && (
        <Sheet title="Tools" onClose={() => setSheet(false)}>
          <div class="opt-group">
            <Switch label="Engine lines" on={tool === 'lines'} onChange={(on) => { reset(); draw.set(false); player.close(); setTool(on ? 'lines' : null); setSheet(false); }} />
            <Switch label="Opening explorer" on={tool === 'explorer'} onChange={(on) => { reset(); draw.set(false); player.close(); setTool(on ? 'explorer' : null); setSheet(false); }} />
          </div>
          <Button icon="draw" onClick={() => { closeTool(); draw.set(true); setSheet(false); }}>Draw on the board</Button>
          <Button icon="search" onClick={() => go(`/board/game/${encodeURIComponent(game.id)}/${at}`)}>Analyse this position</Button>
          <div class="opt-group"><ReviewSwitches /></div>
        </Sheet>
      )}
    </>
  );
}
