import { useEffect, useState } from 'preact/hooks';
import { go, useStore } from '../app';
import { loadIndex } from '../core/puzzleData';
import { pathLevel } from '../core/puzzlePath';
import { lessonFirst } from '../core/puzzleNext';
import { dueCards } from '../core/srs';
import { dayKey, themeLabel } from '../core/stats';
import type { Profile } from '../core/types';
import { List, Loading, Progress, Row, Sheet } from '../ui/common';
import { Icon, type IconName } from '../ui/icons';
import { Place } from '../ui/Place';
import { PuzzleTrail, roundOf, themeAt, Tile } from '../ui/PuzzleTrail';
import { ListIcon, PuzzleBadge, ThemeIcon } from '../ui/themeIcons';
import { Sure } from '../ui/Sure';
import { THEMED_NOTE } from '../core/rating';
import '../styles/puzzletab.css';

const ABOUT: Record<string, string> = {
  mateIn1: 'One move ends the game. Look at every check.',
  mateIn2: 'A move, any reply, then mate.',
  mateIn3: 'Three moves to mate, against every defence.',
  hangingPiece: 'A piece is left where it can be won.',
  fork: 'One piece attacks two things at once.',
  pin: 'A piece cannot move without exposing something behind it.',
  backRankMate: 'A king shut in on its own first row gets mated there.',
  skewer: 'Attack a big piece and win what stands behind it.',
  discoveredAttack: 'One piece steps aside and another attacks through the gap.',
  trappedPiece: 'A piece has no safe square left.',
  capturingDefender: 'Take away the guard, then take what it guarded.',
  deflection: 'Force a defender away from its job.',
  attraction: 'Draw a piece onto a square where it can be hit.',
  kingsideAttack: 'Break in where the king has castled short.',
  exposedKing: 'A king with little cover can be chased.',
  doubleCheck: 'Two pieces give check together, so the king must move.',
  promotion: 'Get a pawn to the last row.',
  advancedPawn: 'A pawn far up the board decides things.',
  pawnEndgame: 'Kings and pawns only. Every tempo counts.',
  sacrifice: 'Give up material to get something better.',
  intermezzo: 'Before the expected move, play a stronger threat first.',
  defensiveMove: 'Find the move that holds everything together.',
  rookEndgame: 'Rooks and pawns. Activity matters most.',
  smotheredMate: 'A knight mates a king boxed in by its own pieces.',
  quietMove: 'No check and no capture, yet it decides.',
  clearance: 'Empty a square or a line for another piece.',
  interference: 'Put a piece between a defender and what it guards.',
  xRayAttack: 'A piece acts through another piece.',
  queenEndgame: 'Queens and pawns. Watch for checks.',
  zugzwang: 'Any move the opponent makes harms them.',
};

const GROUPS: [string, string[]][] = [
  ['Checkmates', ['mateIn1', 'mateIn2', 'mateIn3', 'backRankMate', 'smotheredMate']],
  ['Winning material', ['hangingPiece', 'fork', 'pin', 'skewer', 'discoveredAttack', 'doubleCheck', 'trappedPiece']],
  ['Set-ups', ['capturingDefender', 'deflection', 'attraction', 'interference', 'clearance', 'xRayAttack', 'intermezzo']],
  ['Attack and defence', ['kingsideAttack', 'exposedKing', 'sacrifice', 'quietMove', 'defensiveMove']],
  ['Pawns and endings', ['promotion', 'advancedPawn', 'pawnEndgame', 'rookEndgame', 'queenEndgame', 'bishopEndgame', 'knightEndgame', 'zugzwang', 'endgame']],
  ['Stage of the game', ['opening', 'middlegame']],
];

/** What a tile opens: the pattern, where you are with it, and the two ways in. */
function LevelSheet({ n, profile: p, onClose }: { n: number; profile: Profile; onClose: () => void }) {
  const at = pathLevel(p);
  const theme = themeAt(n);
  const stat = p.themes[theme];
  return (
    <Sheet title={themeLabel(theme)} onClose={onClose}>
      <div class="pzs-head">
        <Tile theme={theme} state={n < at.level ? 'done' : n === at.level ? 'now' : 'later'} size={88} />
        <div>
          <p class="pzs-level">Level {n}{roundOf(n) > 1 && `, round ${roundOf(n)}`}</p>
          <p>{ABOUT[theme]}</p>
        </div>
      </div>
      {n === at.level && (
        <div class="pzs-prog">
          <Progress value={at.into / at.need} />
          <p class="muted small">{at.into} of {at.need} points to level {n + 1}</p>
        </div>
      )}
      <p class="muted small">
        {n < at.level ? 'You have passed this level. ' : n > at.level ? `This level comes after level ${n - 1}. You can practise it now. ` : ''}
        {stat?.n ? `Your Elo here is ${stat.elo}, with ${stat.ok} of ${stat.n} right first time.` : 'You have not tried this pattern yet.'}
      </p>
      <p class="muted small">{THEMED_NOTE}</p>
      <div class="pzs-actions">
        <button type="button" class="pz-btn plain" onClick={() => go(`/puzzles/theme/${theme}`)}>Learn it</button>
        <button type="button" class="pz-btn" onClick={() => go(`/puzzles/train/${theme}`)}>Practise</button>
      </div>
    </Sheet>
  );
}

/** Everything that is not on the trail. */
function MoreSheet({ profile: p, onClose }: { profile: Profile; onClose: () => void }) {
  const [themes, setThemes] = useState<string[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState('');
  useEffect(() => { loadIndex().then((i) => setThemes(i.available), (e: Error) => setError(e.message)); }, []);
  const q = query.trim().toLowerCase();
  const groups = GROUPS.map(([name, list]) => [name, list.filter((t) => themes?.includes(t) && themeLabel(t).toLowerCase().includes(q))] as const)
    .filter(([, list]) => list.length);

  return (
    <Sheet title="More puzzles" onClose={onClose}>
      <section class="pzs-group">
        <h3>Practise a pattern</h3>
        <p class="muted small">{THEMED_NOTE}</p>
        <input type="search" placeholder="Search patterns" aria-label="Search patterns" value={query} onInput={(e) => setQuery(e.currentTarget.value)} />
        {error && <div class="banner"><p>{error}</p></div>}
        {!themes && !error && <Loading />}
        {themes && !groups.length && <p class="muted">No pattern matches that.</p>}
        {groups.length > 0 && (
          <List>
            {groups.flatMap(([name, list]) => {
              const shown = !!q || open === name;
              return [
                <button type="button" class="row pzs-fold" key={name} aria-expanded={shown} onClick={() => setOpen(open === name ? '' : name)}>
                  <span class="row-main"><span class="row-title">{name}</span></span>
                  <span class="row-trail">{list.length}</span>
                  <span class="row-chev"><Icon name="next" size={18} /></span>
                </button>,
                ...(shown ? list.map((t) => (
                  <Row key={t} title={themeLabel(t)} lead={<ThemeIcon theme={t} size={24} />} trail={p.themes[t]?.n ? `Elo ${p.themes[t]!.elo}` : 'New'}
                    onClick={() => go(`/puzzles/train/${t}`)} />
                )) : []),
              ];
            })}
          </List>
        )}
      </section>
      {!q && <>
        <section class="pzs-group">
          <h3>Your puzzles</h3>
          <List>
            <Row title="History and failed puzzles" lead={<Place name="history" />} onClick={() => go('/puzzles/history')} />
            <Row title="Custom sets" sub="Pick a pattern, then repeat the set for speed" lead={<Place name="sets" />} onClick={() => go('/puzzles/sets')} />
            <Row title="Puzzle stats" sub="Your rating and each pattern" lead={<Place name="stats" />} onClick={() => go('/puzzles/stats')} />
          </List>
        </section>
        <section class="pzs-group">
          <h3>Trainers</h3>
          <List>
            <Row title="Skill trainers" sub="Board vision, calculation and play-outs" lead={<Place name="trainers" />} onClick={() => go('/practice')} />
            <Row title="Coordinates" sub="Find the square in 30 seconds" lead={<Place name="coords" />} onClick={() => go('/puzzles/coords')} />
          </List>
        </section>
      </>}
    </Sheet>
  );
}

function Quick({ icon, label, note, path, badge }: { icon: IconName; label: string; note: string; path: string; badge?: number }) {
  return (
    <button type="button" class="pz-quick" onClick={() => go(path)}>
      <span class="pz-quick-icon"><Icon name={icon} size={22} /></span>
      <span class="pz-quick-label">{label}</span>
      <span class="pz-quick-note">{note}</span>
      {!!badge && <span class="pz-count" aria-hidden="true">{badge > 99 ? '99+' : badge}</span>}
    </button>
  );
}

export function Puzzles() {
  const { profile: p, cards } = useStore().data;
  const [picked, setPicked] = useState<number | null>(null);
  const [more, setMore] = useState(false);
  const at = pathLevel(p);
  const lesson = lessonFirst(p);
  const due = dueCards(cards).length;

  return (
    <main class="pz">
      <header class="pz-head">
        <h1><PuzzleBadge />Puzzles</h1>
      </header>
      <nav class="pz-quicks" aria-label="Puzzle modes">
        <Quick icon="bolt" label="Rush" note={`Best ${p.rushBest}`} path="/puzzles/rush" />
        <Quick icon="flame" label="Streak" note={`Best ${p.best?.streak ?? 0}`} path="/puzzles/streak" />
        <Quick icon="today" label="Daily" note={p.daily?.date === dayKey() && p.daily.done ? 'Done' : 'Today'} path="/puzzles/daily" />
        <Quick icon="refresh" label="Review" note={`${due} due`} path="/review" badge={due} />
      </nav>
      <PuzzleTrail level={at.level} onPick={setPicked} />
      <section class="pz-level" aria-label="Your level">
        <div class="pz-level-top">
          <h2>{themeLabel(at.theme)}</h2>
          <span class="pz-elo">Elo <b>{p.elo.puzzle}<Sure p={p} /></b></span>
        </div>
        <div class="pz-level-bar">
          <span>Level {at.level}{roundOf(at.level) > 1 && `, round ${roundOf(at.level)}`}</span>
          <Progress value={at.into / at.need} />
          <span>{at.into}/{at.need}</span>
        </div>
        <p class="pz-opens">{lesson ? `First, a short lesson: ${themeLabel(lesson)}.` : 'You get a mix of patterns.'}</p>
      </section>
      <div class="pz-actions">
        <button type="button" class="pz-btn plain pz-list" aria-label="More puzzles" onClick={() => setMore(true)}><ListIcon /></button>
        <button type="button" class="pz-btn" onClick={() => go('/puzzles/train')}>Solve puzzles</button>
      </div>
      {picked !== null && <LevelSheet n={picked} profile={p} onClose={() => setPicked(null)} />}
      {more && <MoreSheet profile={p} onClose={() => setMore(false)} />}
    </main>
  );
}
