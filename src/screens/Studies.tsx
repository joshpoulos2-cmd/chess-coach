/** My studies: the list, one study's chapters, and ways to add to them. */
import { useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { loadEco, openingName } from '../core/eco';
import { replay } from '../core/chess';
import { newId } from '../core/record';
import { chapterFromMoves, cleanText, lineSize, MAX, newChapter, type Chapter, type Study } from '../core/study';
import { parsePgn, PGN_LIMIT, studyPgn } from '../core/studyPgn';
import { addChapters, deleteStudy, handover, saveStudy } from '../core/studyStore';
import type { Game } from '../core/types';
import { Button, List, Page, Row, Segmented, Sheet } from '../ui/common';
import { Place } from '../ui/Place';
import { PgnShare } from '../ui/PgnShare';

/** Something to say on the next study page, such as moves an import could not read. */
let notice = '';

const sideName = (s: Chapter['side']) => (s === 'white' ? 'White' : 'Black');
const summary = (c: Chapter) => {
  const { moves, sides } = lineSize(c.root);
  return `${moves} ${moves === 1 ? 'move' : 'moves'}${sides ? `, ${sides} ${sides === 1 ? 'side line' : 'side lines'}` : ''}, you play ${sideName(c.side)}`;
};

function NameSheet({ title, value, action, onDone, onClose }: {
  title: string; value: string; action: string; onDone: (name: string) => void; onClose: () => void;
}) {
  const [name, setName] = useState(value);
  return (
    <Sheet title={title} onClose={onClose}>
      <input type="text" aria-label="Name" maxLength={MAX.name} value={name} onInput={(e) => setName(e.currentTarget.value)} />
      <Button variant="primary" disabled={!cleanText(name)} onClick={() => onDone(cleanText(name, MAX.name))}>{action}</Button>
    </Sheet>
  );
}

async function fromGame(game: Game): Promise<Chapter> {
  const { fens } = replay(game.startFen, game.moves.slice(0, 30));
  const name = game.opening ?? openingName(await loadEco(), fens) ?? `${game.white} vs ${game.black}`;
  return chapterFromMoves(newId(), name, game.userColor, game.startFen, game.moves);
}

type Added = (chapters: Chapter[], study?: string) => void;

/** Paste a PGN, take one of your games, or start with an empty board. */
function AddSheet({ empty, onAdd, onClose }: { empty: boolean; onAdd: Added; onClose: () => void }) {
  const [way, setWay] = useState<'pick' | 'paste' | 'game' | 'empty'>(empty ? 'pick' : 'paste');
  const [text, setText] = useState('');
  const [side, setSide] = useState<Chapter['side']>('white');
  const [error, setError] = useState('');
  const games = Object.values(useStore().data.games).filter((g) => g.moves.length).sort((a, b) => b.t - a.t).slice(0, 30);
  const read = () => {
    try {
      const r = parsePgn(text, newId, side);
      notice = r.warnings.join(' ');
      onAdd(r.chapters, r.study);
    } catch (e) { setError((e as Error).message); }
  };
  const sides = (
    <div class="setting">
      <h3>You play</h3>
      <Segmented label="You play" value={side} onChange={setSide} options={[['white', 'White'], ['black', 'Black']]} />
    </div>
  );
  return (
    <Sheet title={way === 'paste' ? 'Paste a PGN' : way === 'game' ? 'From your games' : way === 'empty' ? 'Empty chapter' : 'Add a chapter'} onClose={onClose}>
      {way === 'pick' && <>
        <Button onClick={() => setWay('empty')}>Empty board</Button>
        <Button onClick={() => setWay('paste')}>Paste a PGN</Button>
        <Button disabled={!games.length} onClick={() => setWay('game')}>From one of your games</Button>
        <p class="muted small">You can also save a line from the analysis board, in its menu.</p>
      </>}
      {way === 'empty' && <>
        {sides}
        <Button variant="primary" onClick={() => onAdd([newChapter(newId(), 'New chapter', side)])}>Add</Button>
      </>}
      {way === 'paste' && <>
        <textarea rows={6} maxLength={PGN_LIMIT + 1} value={text} aria-label="PGN" placeholder="Paste here. Each game becomes a chapter."
          autocapitalize="off" spellcheck={false} onInput={(e) => { setText(e.currentTarget.value); setError(''); }} />
        {sides}
        {error && <div class="banner error" role="alert"><p>{error}</p></div>}
        <Button variant="primary" disabled={!text.trim()} onClick={read}>Import</Button>
      </>}
      {way === 'game' && (
        <List>
          {games.map((g) => (
            <Row key={g.id} title={`${g.white} vs ${g.black}`} onClick={() => void fromGame(g).then((c) => onAdd([c]))}
              sub={`${new Date(g.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}${g.opening ? `, ${g.opening}` : ''}`} />
          ))}
        </List>
      )}
    </Sheet>
  );
}

const byRecent = (all: Record<string, Study> | undefined) => Object.values(all ?? {}).sort((a, b) => b.updated - a.updated);

function StudyList() {
  const studies = byRecent(useStore().data.studies);
  const [sheet, setSheet] = useState<'new' | 'import' | null>(null);
  const create = (name: string, chapters: Chapter[]) => go(`/studies/${addChapters(store, { name }, chapters)}`);
  return (
    <Page title="My studies" back={() => back('/learn')}>
      {studies.length === 0 && <p class="muted">A study holds your own lines and notes, one chapter at a time. Train a chapter and its positions come back for review.</p>}
      {studies.length > 0 && (
        <List>
          {studies.map((s) => (
            <Row key={s.id} title={s.name} lead={<Place name="studies" />} onClick={() => go(`/studies/${s.id}`)}
              sub={`${s.chapters.length} ${s.chapters.length === 1 ? 'chapter' : 'chapters'}`} />
          ))}
        </List>
      )}
      <Button variant="primary" block onClick={() => setSheet('new')}>New study</Button>
      <Button block onClick={() => setSheet('import')}>Import a PGN</Button>
      {sheet === 'new' && <NameSheet title="New study" value="" action="Create" onClose={() => setSheet(null)} onDone={(name) => create(name, [])} />}
      {sheet === 'import' && <AddSheet empty={false} onClose={() => setSheet(null)} onAdd={(chapters, name) => create(name ?? 'Imported study', chapters)} />}
    </Page>
  );
}

/** Saves a line handed over by the analysis board. */
function SaveLine() {
  const studies = byRecent(useStore().data.studies);
  const chapter = handover.chapter;
  const [name, setName] = useState('');
  const [side, setSide] = useState<Chapter['side']>(chapter?.side ?? 'white');
  const [target, setTarget] = useState(studies[0]?.id ?? '');
  const [study, setStudy] = useState('');
  if (!chapter) { go('/studies', true); return null; }
  const save = () => {
    const named = { ...chapter, side, name: cleanText(name, MAX.name) || 'New chapter' };
    handover.chapter = null;
    const id = addChapters(store, target ? { id: target } : { name: study }, [named]);
    go(`/studies/${id}/${named.id}`, true);
  };
  const full = (store.data.studies?.[target]?.chapters.length ?? 0) >= MAX.chapters;
  return (
    <Page title="Save to a study" back={() => back('/board')}>
      <label class="setting">
        <h3>Study</h3>
        <select value={target} onChange={(e) => setTarget(e.currentTarget.value)}>
          {studies.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          <option value="">New study</option>
        </select>
      </label>
      {!target && <label class="setting"><h3>Study name</h3>
        <input type="text" maxLength={MAX.name} value={study} placeholder="My study" onInput={(e) => setStudy(e.currentTarget.value)} /></label>}
      <label class="setting"><h3>Chapter name</h3>
        <input type="text" maxLength={MAX.name} value={name} placeholder="New chapter" onInput={(e) => setName(e.currentTarget.value)} /></label>
      <div class="setting">
        <h3>You play</h3>
        <Segmented label="You play" value={side} onChange={setSide} options={[['white', 'White'], ['black', 'Black']]} />
      </div>
      {full && <p class="muted">That study is full. Pick another one.</p>}
      <Button variant="primary" block disabled={full} onClick={save}>Save</Button>
    </Page>
  );
}

function StudyPage({ study }: { study: Study }) {
  const [sheet, setSheet] = useState<'add' | 'rename' | 'delete' | 'share' | null>(null);
  const [arrange, setArrange] = useState(false);
  const [removing, setRemoving] = useState<Chapter | null>(null);
  const [message] = useState(() => { const m = notice; notice = ''; return m; });
  const [late, setLate] = useState('');
  const update = (chapters: Chapter[]) => void saveStudy(store, { ...study, chapters });
  const move = (i: number, by: number) => {
    const list = [...study.chapters];
    [list[i], list[i + by]] = [list[i + by]!, list[i]!];
    update(list);
  };
  const add: Added = (chapters) => {
    const room = MAX.chapters - study.chapters.length;
    update([...study.chapters, ...chapters.slice(0, room)]);
    setLate([notice, chapters.length > room ? `A study holds ${MAX.chapters} chapters. Some were left out.` : ''].join(' ').trim());
    notice = '';
    setSheet(null);
  };
  const said = late || message;
  return (
    <Page title={study.name} back={() => back('/studies')}>
      {said && <div class="banner" role="alert"><p>{said}</p></div>}
      {study.chapters.length === 0 && <p class="muted">No chapters yet.</p>}
      {study.chapters.length > 0 && (arrange
        ? <ul class="arrange">
          {study.chapters.map((c, i) => (
            <li key={c.id}>
              <span>{c.name}</span>
              <Button disabled={i === 0} onClick={() => move(i, -1)}>Up</Button>
              <Button disabled={i === study.chapters.length - 1} onClick={() => move(i, 1)}>Down</Button>
              <Button variant="danger" icon="close" label={`Delete ${c.name}`} onClick={() => setRemoving(c)} />
            </li>
          ))}
        </ul>
        : <List>
          {study.chapters.map((c) => <Row key={c.id} title={c.name} sub={summary(c)} onClick={() => go(`/studies/${study.id}/${c.id}`)} />)}
        </List>)}
      <Button variant="primary" block disabled={study.chapters.length >= MAX.chapters} onClick={() => setSheet('add')}>Add a chapter</Button>
      {study.chapters.length > 0 && <Button block onClick={() => setArrange(!arrange)}>{arrange ? 'Done arranging' : 'Reorder or delete chapters'}</Button>}
      {study.chapters.length > 0 && <Button block onClick={() => setSheet('share')}>Export PGN</Button>}
      <Button block onClick={() => setSheet('rename')}>Rename study</Button>
      <Button block variant="danger" onClick={() => setSheet('delete')}>Delete study</Button>
      {sheet === 'add' && <AddSheet empty onClose={() => setSheet(null)} onAdd={add} />}
      {sheet === 'share' && <PgnShare name={study.name} pgn={() => studyPgn(study)} onClose={() => setSheet(null)} />}
      {sheet === 'rename' && <NameSheet title="Rename study" value={study.name} action="Save" onClose={() => setSheet(null)}
        onDone={(name) => { void saveStudy(store, { ...study, name }); setSheet(null); }} />}
      {sheet === 'delete' && (
        <Sheet title={`Delete ${study.name}?`} onClose={() => setSheet(null)}>
          <p class="muted">Its chapters, notes and review positions go with it. This cannot be undone.</p>
          <Button variant="danger" onClick={() => { go('/studies', true); void deleteStudy(store, study.id); }}>Delete study</Button>
          <Button onClick={() => setSheet(null)}>Keep it</Button>
        </Sheet>
      )}
      {removing && (
        <Sheet title={`Delete ${removing.name}?`} onClose={() => setRemoving(null)}>
          <p class="muted">Its notes and review positions go with it. This cannot be undone.</p>
          <Button variant="danger" onClick={() => { update(study.chapters.filter((c) => c.id !== removing.id)); setRemoving(null); }}>Delete chapter</Button>
          <Button onClick={() => setRemoving(null)}>Keep it</Button>
        </Sheet>
      )}
    </Page>
  );
}

export function Studies({ id }: { id?: string }) {
  const studies = useStore().data.studies;
  if (id === 'add') return <SaveLine />;
  const study = id ? studies?.[id] : undefined;
  return study ? <StudyPage key={study.id} study={study} /> : <StudyList />;
}
