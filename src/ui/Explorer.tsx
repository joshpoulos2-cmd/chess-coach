import openings from '#openings';
import { Chess } from 'chess.js';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { go, useStore } from '../app';
import { posKey, replay, START_FEN } from '../core/chess';
import { loadEco, openingName, type Eco } from '../core/eco';
import {
  fetchMasterGame, fetchMasters, openingBook, rows, shortCount, summary, total, whiteScore,
  type MasterGame, type Row, type Score,
} from '../core/explorer';
import { lichess, type Lookup, type Why } from '../core/lichess';
import { analyseLink } from '../core/position';
import { fetchTablebase, inTablebase, OUTCOME_WORD, verdict } from '../core/tablebase';
import './explorer.css';

interface Props {
  /** The position is the one after these moves. */
  startFen: string;
  moves: string[];
  /** A listed move was tapped. */
  onPlay?: (uci: string) => void;
  /** A master game was tapped: all its moves, and the number that reach this position. */
  onGame?: (moves: string[], at: number) => void;
}

const TROUBLE: Record<Why, string> = {
  offline: 'No connection.',
  limited: 'Lichess asked us to slow down. Try again in a minute.',
  failed: 'Lichess did not answer.',
};

/** Asks once the position has sat still for a moment, so stepping through moves stays quick. Null while waiting. */
function useLookup<T>(key: string, ask: (signal: AbortSignal) => Promise<Lookup<T>>): Lookup<T> | null {
  const [state, setState] = useState<{ key: string; res: Lookup<T> } | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    const timer = setTimeout(() => {
      ask(abort.signal).then((res) => { if (!abort.signal.aborted) setState({ key, res }); }).catch(() => {});
    }, 300);
    return () => { clearTimeout(timer); abort.abort(); };
  }, [key]);
  return state?.key === key ? state.res : null;
}

/** Opening explorer, or the tablebase once seven pieces or fewer are left. */
export function Explorer(props: Props) {
  const { fens } = replay(props.startFen, props.moves);
  const fen = fens[fens.length - 1]!;
  return (
    <div class="explorer">
      {inTablebase(fen) ? <Endings fen={fen} onPlay={props.onPlay} /> : <Masters {...props} fens={fens} />}
    </div>
  );
}

function Endings({ fen, onPlay }: { fen: string; onPlay?: (uci: string) => void }) {
  const over = new Chess(fen).isGameOver();
  const res = useLookup(fen, (signal) => fetchTablebase(lichess(), fen, signal));
  if (over) return <p class="explorer-note">The game is over in this position.</p>;
  if (!res) return <p class="explorer-note">Looking up the tablebase.</p>;
  if (!res.ok) return <p class="explorer-note">{TROUBLE[res.why]} The tablebase needs the network.</p>;
  return (
    <>
      <p class="explorer-say"><b>{verdict(res.data.outcome, fen.split(' ')[1] as 'w' | 'b')}</b></p>
      <ul class="explorer-rows">
        {res.data.moves.map((m) => (
          <li key={m.uci}>
            <button type="button" onClick={() => onPlay?.(m.uci)}>
              <span class="explorer-san">{m.san}</span>
              <span class={`explorer-out ${m.outcome}`}>{OUTCOME_WORD[m.outcome]}</span>
              {m.mate !== null && <span class="explorer-num">Mate in {m.mate}</span>}
            </button>
          </li>
        ))}
      </ul>
      <p class="explorer-note">The result of each move with perfect play from both sides.</p>
    </>
  );
}

function Bar({ score }: { score: Score }) {
  const n = total(score) || 1;
  const parts = ([['w', score.white], ['d', score.draws], ['b', score.black]] as const).map(([k, v]) => [k, Math.round((100 * v) / n)] as const);
  return (
    <span class="explorer-bar" role="img" aria-label={`White wins ${parts[0]![1]}%, draws ${parts[1]![1]}%, Black wins ${parts[2]![1]}%`}>
      {parts.map(([k, pct]) => <i key={k} class={k} style={{ flexGrow: pct }}>{pct >= 18 ? `${pct}%` : ''}</i>)}
    </span>
  );
}

function Masters({ moves, onPlay, onGame, fens }: Props & { fens: string[] }) {
  const repertoire = useStore().data.profile.repertoire;
  const fen = fens[fens.length - 1]!;
  const book = useMemo(() => openingBook(openings, repertoire), [repertoire.join()]);
  const [eco, setEco] = useState<Eco>({});
  useEffect(() => { void loadEco().then(setEco); }, []);
  const res = useLookup(posKey(fen), (signal) => fetchMasters(lichess(), fen, signal));
  const masters = res?.ok ? res.data : null;
  const list = useMemo(() => rows(fen, book, eco, masters), [fen, book, eco, masters]);
  const mover = fen.split(' ')[1] === 'w' ? 'white' : 'black';
  const mine = list.filter((r) => r.mark === 'yours').map((r) => r.san);
  const name = openingName(eco, fens);

  const [opening, setOpening] = useState('');
  const [problem, setProblem] = useState('');
  useEffect(() => { setProblem(''); setOpening(''); }, [fen]);
  const load = async (g: MasterGame) => {
    setOpening(g.id);
    setProblem('');
    const got = await fetchMasterGame(lichess(), g.id);
    setOpening('');
    if (!got.ok) return setProblem(`${TROUBLE[got.why]} That game could not be loaded.`);
    const at = replay(START_FEN, got.data).fens.findIndex((f) => posKey(f) === posKey(fen));
    if (onGame) onGame(got.data, Math.max(0, at));
    else go(analyseLink(START_FEN, got.data));
  };

  return (
    <>
      {name && <p class="explorer-name">{name}</p>}
      <p class="explorer-say">
        {masters ? summary(masters, mover)
          : !res ? 'Looking up master games.'
          : `${TROUBLE[(res as { why: Why }).why]} ${list.length ? 'These are moves this app knows from its own openings and opening names.' : 'This position is not in the app\'s openings.'}`}
        {mine.length > 0 && ` Your repertoire plays ${mine.join(' or ')}.`}
      </p>
      <ul class="explorer-rows">
        {list.map((r: Row) => (
          <li key={r.uci}>
            <button type="button" onClick={() => onPlay?.(r.uci)}>
              <span class="explorer-move">
                <span class="explorer-san">{r.san}</span>
                {r.mark && <span class={`explorer-mark ${r.mark}`}>{r.mark === 'yours' ? 'Yours' : 'Prepared'}</span>}
              </span>
              {r.score
                ? <><span class="explorer-num">{shortCount(total(r.score))}</span>
                  {total(r.score) < 20 ? <span class="explorer-desc">Too few to judge</span> : <Bar score={r.score} />}</>
                : <span class="explorer-desc">{masters ? 'Rare among masters' : r.name ?? 'In this app\'s openings'}</span>}
            </button>
          </li>
        ))}
      </ul>
      {masters && total(masters) > 0 && (
        <p class="explorer-note">
          {shortCount(total(masters))} games, White scores {whiteScore(masters)}%. A score counts a win as one and a draw as half.
          Each bar shows White wins, draws, then Black wins.
        </p>
      )}
      {masters && masters.games.length > 0 && (
        <>
          <h3>Master games</h3>
          {problem && <p class="explorer-note" role="alert">{problem}</p>}
          <ul class="explorer-rows">
            {masters.games.map((g) => (
              <li key={g.id}>
                <button type="button" class="explorer-game" disabled={!!opening} onClick={() => void load(g)}>
                  <span>{g.white} {g.whiteElo || ''} against {g.black} {g.blackElo || ''}</span>
                  <span class="explorer-num">{opening === g.id ? 'Loading' : `${g.result}, ${g.year}`}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
