import { useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { CARD_KINDS, cardKind, cardView, dayName, dueNow, hardest, upcoming, type CardKind } from '../core/cards';
import { recordPractice, recordReview } from '../core/record';
import { dayKey } from '../core/stats';
import type { Card } from '../core/types';
import { Board } from '../ui/Board';
import { CardDrill } from '../ui/CardDrill';
import { BoardScreen, Button, Feedback, List, Page, Row, Segmented } from '../ui/common';
import '../styles/habits.css';

type Tab = 'due' | 'upcoming' | 'hardest' | 'kind';

/** Kept while the app is open, so that going to a card and back returns to the same list. */
let view: { tab: Tab; kind: CardKind | null; shown: number } = { tab: 'due', kind: null, shown: 50 };
/** The last card removed, until another is removed or the removal is undone. */
let removed: Card | null = null;

function when(c: Card, now: number): string {
  if (c.fsrs.due <= now) return 'Due now';
  const day = dayName(dayKey(c.fsrs.due), now);
  return `Due ${day === 'Later today' ? 'later today' : day === 'Tomorrow' ? 'tomorrow' : day}`;
}
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function CardRow({ card, note }: { card: Card; note: string }) {
  const v = cardView(card.data);
  return <Row title={v.title} sub={`${v.sub}. ${note}`} onClick={() => go(`/cards/${encodeURIComponent(card.id)}`)} />;
}

export function Cards() {
  const { cards } = useStore().data;
  const [state, set] = useState(view);
  const [undo, setUndo] = useState(removed);
  const show = (next: Partial<typeof view>) => { view = { ...state, ...next }; set(view); };
  const all = Object.values(cards);
  const now = Date.now();
  const due = dueNow(all, now);
  const restore = () => {
    const card = removed;
    removed = null;
    setUndo(null);
    if (card && !store.data.cards[card.id]) void store.commit((tx) => tx.card(card));
  };

  const limited = (list: Card[], note: (c: Card) => string) => (
    <>
      <List>{list.slice(0, state.shown).map((c) => <CardRow key={c.id} card={c} note={note(c)} />)}</List>
      {list.length > state.shown && <Button block onClick={() => show({ shown: state.shown + 50 })}>{`Show more (${list.length - state.shown} left)`}</Button>}
    </>
  );

  let body;
  if (!all.length) {
    body = <p class="muted">No cards yet. Missed puzzles, game mistakes and opening moves you learn become cards, and come back when you are about to forget them.</p>;
  } else if (state.tab === 'due') {
    body = due.length ? <>
      <Button variant="primary" block onClick={() => go('/review')}>{`Review ${due.length} now`}</Button>
      {limited(due, (c) => (dayKey(c.fsrs.due) === dayKey(now) ? 'Due today' : `Waiting since ${dayName(dayKey(c.fsrs.due), now)}`))}
    </> : <p class="muted">Nothing is due. Look under Upcoming to practise early.</p>;
  } else if (state.tab === 'upcoming') {
    const days = upcoming(all, now);
    let left = state.shown;
    body = days.length ? <>
      {days.map(([key, list]) => {
        if (left <= 0) return null;
        const part = list.slice(0, left);
        left -= part.length;
        return (
          <section class="section" key={key}>
            <h3>{dayName(key, now)}: {plural(list.length, 'card')}</h3>
            <List>{part.map((c) => <CardRow key={c.id} card={c} note={cardKind(c.data)} />)}</List>
          </section>
        );
      })}
      {all.length - due.length > state.shown && <Button block onClick={() => show({ shown: state.shown + 50 })}>Show more</Button>}
    </> : <p class="muted">Every card is due now.</p>;
  } else if (state.tab === 'hardest') {
    body = <>
      <p class="muted small">The ones you have forgotten most often, then the ones the scheduler rates hardest.</p>
      {limited(hardest(all), (c) => (c.fsrs.lapses ? `Forgotten ${plural(c.fsrs.lapses, 'time')}` : when(c, now)))}
    </>;
  } else if (state.kind) {
    const list = all.filter((c) => cardKind(c.data) === state.kind).sort((a, b) => a.fsrs.due - b.fsrs.due);
    body = <>
      <Button block icon="back" onClick={() => show({ kind: null, shown: 50 })}>All kinds</Button>
      <h3>{state.kind}: {list.length}</h3>
      {limited(list, (c) => when(c, now))}
    </>;
  } else {
    body = <List>
      {CARD_KINDS.map((k) => {
        const n = all.filter((c) => cardKind(c.data) === k).length;
        return n ? <Row key={k} title={k} trail={String(n)} onClick={() => show({ kind: k, shown: 50 })} /> : null;
      })}
    </List>;
  }

  return (
    <Page title="My cards" back={() => back('/you')}>
      <p class="muted">{plural(all.length, 'card')}, {due.length} due now.</p>
      <Segmented label="Show" value={state.tab} onChange={(tab) => show({ tab, kind: null, shown: 50 })}
        options={[['due', 'Due'], ['upcoming', 'Upcoming'], ['hardest', 'Hardest'], ['kind', 'By kind']]} />
      {undo && (
        <div class="banner" role="status">
          <p>Card removed.</p>
          <Button onClick={restore}>Undo</Button>
        </div>
      )}
      {body}
    </Page>
  );
}

export function CardDetail({ id }: { id: string }) {
  const card = useStore().data.cards[id];
  /** The card as it was when practice began. */
  const [practice, setPractice] = useState<{ card: Card; scored: boolean; run: number } | null>(null);
  const [runs, setRuns] = useState(0);
  if (!card) { go('/cards', true); return null; }
  const v = cardView(card.data);
  const now = Date.now();
  const due = card.fsrs.due <= now;

  if (practice) {
    const stop = () => setPractice(null);
    return (
      <CardDrill key={practice.run} card={practice.card} scored={practice.scored} sub={practice.scored ? 'Review' : 'Early practice'}
        onBack={stop} onNext={stop} nextLabel="Done"
        onResult={(r) => void (practice.scored ? recordReview(store, practice.card, r) : recordPractice(store))} />
    );
  }

  const start = () => {
    setRuns(runs + 1);
    setPractice({ card, scored: due, run: runs });
  };
  const remove = () => {
    removed = card;
    void store.commit((tx) => tx.uncard(card.id));
    back('/cards');
  };
  const seen = card.fsrs.last_review;
  return (
    <BoardScreen
      title={v.title} sub={v.sub} onBack={() => back('/cards')}
      board={v.fen ? <Board fen={v.fen} orientation={v.side} lastMove={null} movable={false} /> : <div class="board" />}
      panel={
        <Feedback title={when(card, now)}>
          {cardKind(card.data)}. Added {new Date(card.created).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
          {seen ? `, last seen ${new Date(seen).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : ''}.
          {card.fsrs.lapses ? ` Forgotten ${plural(card.fsrs.lapses, 'time')}.` : ''}
          {due ? '' : ' Practising early does not change when it comes back.'}
        </Feedback>
      }
      actions={<>
        <Button onClick={remove}>Remove</Button>
        <Button variant="primary" onClick={start}>{due ? 'Review now' : 'Practise early'}</Button>
      </>}
    />
  );
}
