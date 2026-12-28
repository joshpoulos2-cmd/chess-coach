import type { ComponentChildren } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../../app';
import { CLASS_NAME, CLASS_ORDER, phaseOf, PHASES } from '../../core/classify';
import { gameRatings } from '../../core/howPlayed';
import { isMine } from '../../core/mistakes';
import { openingNote, pathOpenings } from '../../core/path';
import { decided } from '../../core/review';
import { phaseGrade, reviewLine } from '../../core/reviewSays';
import { gameStory } from '../../core/story';
import { timeFacts, timeSpent } from '../../core/timeUse';
import type { Color, Game, GameReview, MoveClass } from '../../core/types';
import { ClassIcon, GRADE_COLOR } from '../badges';
import { Button, Sheet } from '../common';
import { GameRatingSheet } from '../GameRatingSheet';
import { Switch } from '../GameOptions';
import { Bubble, Portrait } from '../GameFrame';
import { Icon } from '../icons';
import { yourMistakes } from '../Mistakes';
import { Story } from '../Story';
import { TimeBars, TimeSummary } from '../TimeUse';
import { gradeDots, Graph } from './Graph';

/** The grades in the table from the start; the rest open under an arrow. */
const FIRST: MoveClass[] = ['brilliant', 'great', 'best', 'mistake', 'miss', 'blunder'];
const REST = CLASS_ORDER.filter((c) => !FIRST.includes(c));

export function Summary({ game, review, fens, deep, onOpen, onStart, onPractise }: {
  game: Game; review: GameReview; fens: string[]; /** The deep review's box. */ deep: ComponentChildren;
  onOpen: (ply: number) => void; onStart: () => void; onPractise: () => void;
}) {
  const profile = useStore().data.profile;
  const own = isMine(game);
  const sides: Color[] = game.userColor === 'white' ? ['white', 'black'] : ['black', 'white'];
  const [more, setMore] = useState(false);
  const [sheet, setSheet] = useState<'settings' | 'rating' | null>(null);
  const story = useMemo(() => gameStory(game, review, fens), [game.id, review]);
  const ratings = useMemo(() => gameRatings(game, review, profile), [game.id, game.mine, review]);
  const spent = useMemo(() => timeSpent(game), [game]);
  const facts = useMemo(() => (spent ? timeFacts(game, review, spent) : null), [game, review]);
  const black = game.startFen.split(' ')[1] === 'b';
  const mine = (game.userColor === 'black') === black ? 0 : 1;
  const note = openingNote(game, pathOpenings(profile));
  const mistakes = own ? yourMistakes(game, review, fens).length : 0;

  const movesOf = (color: Color, phase?: string) => review.moves.filter((_, i) =>
    fens[i]!.split(' ')[1] === color[0] && (!phase || phaseOf(fens[i]!) === phase));
  const inPhase = (phase: string) => review.moves.flatMap((_, i) => (phaseOf(fens[i]!) === phase ? [i] : []));
  const face = (c: Color) => (own && c === game.userColor ? 'you' : game.bot ?? (game.source === 'bot' ? 'coach' : game[c]));
  const box = (c: Color, value: string) => <b class={`rv-box ${c}`}>{value}</b>;

  const row = (cls: MoveClass) => (
    <tr key={cls} style={{ '--grade': GRADE_COLOR[cls] }}>
      <th scope="row" class="rv-grade">{CLASS_NAME[cls]}</th>
      {sides.map((c, i) => {
        const n = movesOf(c).filter((m) => m.cls === cls).length;
        const cell = <td key={c} class={n ? 'rv-grade' : 'rv-zero'}>{n}</td>;
        return i ? cell : [cell, <td key="icon"><ClassIcon cls={cls} size={20} /></td>];
      })}
    </tr>
  );

  return (
    <main class="rv-summary">
      <header class="gf-head">
        <Button variant="ghost" icon="back" label="Back" onClick={() => back('/you')} />
        <div class="gf-title"><h1>Game review</h1></div>
        <Button variant="ghost" icon="settings" label="Review settings" onClick={() => setSheet('settings')} />
        <Button variant="ghost" icon="search" label="Analysis board" onClick={() => go(`/board/game/${encodeURIComponent(game.id)}/0`)} />
      </header>
      <div class="rv-scroll">
        <Bubble who="coach">{reviewLine(game, review, fens, story)}</Bubble>
        <div class="rv-graph-big"><Graph evals={review.evals} dots={gradeDots(review.moves, fens, own ? game.userColor[0]! : null)} onPick={onOpen} /></div>
        <table class="rv-table">
          <thead>
            <tr>
              <td />
              {sides.map((c, i) => {
                const head = <th key={c} scope="col"><Portrait id={face(c)} /><span>{game[c]}</span></th>;
                return i ? head : [head, <td key="icon" />];
              })}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Accuracy</th>
              <td>{box(sides[0]!, `${review.accuracy[sides[0]!]}`)}</td><td /><td>{box(sides[1]!, `${review.accuracy[sides[1]!]}`)}</td>
            </tr>
            {FIRST.map(row)}
            {more && REST.map(row)}
            <tr>
              <td colSpan={4}>
                <button type="button" class="rv-more" aria-expanded={more} aria-label={more ? 'Fewer grades' : 'More grades'} onClick={() => setMore(!more)}>
                  <Icon name="next" size={20} />
                </button>
              </td>
            </tr>
            <tr class="rv-rating" onClick={() => setSheet('rating')}>
              <th scope="row"><button type="button">Game rating<Icon name="info" size={16} /></button></th>
              <td>{box(sides[0]!, String(ratings[sides[0]!] ?? '–'))}</td><td /><td>{box(sides[1]!, String(ratings[sides[1]!] ?? '–'))}</td>
            </tr>
            {PHASES.map((phase) => (
              <tr key={phase}>
                <th scope="row">{phase[0]!.toUpperCase() + phase.slice(1)}</th>
                {sides.map((c, i) => {
                  const grade = phaseGrade(movesOf(c, phase).map((m) => m.accuracy), decided(review.evals, inPhase(phase)));
                  const cell = <td key={c}>{grade ? <ClassIcon cls={grade} size={22} /> : <span class="rv-zero">–</span>}</td>;
                  return i ? cell : [cell, <td key="icon" />];
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <Story story={story} onPick={onOpen} />
        {(game.opening || note) && <p class="muted small">{note ?? game.opening}</p>}
        {spent && <TimeBars spent={spent} review={review} mine={mine} at={0} onPick={onOpen} />}
        {facts && <TimeSummary facts={facts} spent={spent!} review={review} startFen={game.startFen} onPick={onOpen} />}
        {deep}
      </div>
      <footer class="rv-dock">
        {mistakes > 0 && <Button onClick={onPractise}>Practise your mistakes</Button>}
        <Button variant="primary" onClick={onStart}>Start review</Button>
      </footer>
      {sheet === 'rating' && <GameRatingSheet game={game} none={own && ratings[game.userColor] === null} onClose={() => setSheet(null)} />}
      {sheet === 'settings' && (
        <Sheet title="Review settings" onClose={() => setSheet(null)}>
          <div class="opt-group">
            <ReviewSwitches />
            <Switch label="Sound" on={profile.settings.sound} onChange={(v) => void store.commit((tx) => { tx.profile.settings.sound = v; })} />
          </div>
          <Button onClick={() => setSheet(null)}>Done</Button>
        </Sheet>
      )}
    </main>
  );
}

/** What the review's board shows, kept for every game. */
export function ReviewSwitches() {
  const aids = useStore().data.profile.settings.studyAids;
  const set = (patch: Partial<typeof aids>) => void store.commit((tx) => { tx.profile.settings.studyAids = { ...tx.profile.settings.studyAids, ...patch }; });
  return (
    <>
      <Switch label="Evaluation bar" on={aids.bar} onChange={(bar) => set({ bar })} />
      <Switch label="Move badges" on={aids.feedback} onChange={(feedback) => set({ feedback })} />
    </>
  );
}
