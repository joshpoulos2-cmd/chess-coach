/** One chapter on the board: step through its tree, add variations, write notes and draw. */
import { useEffect, useRef, useState } from 'preact/hooks';
import { back, go, store, useStore } from '../app';
import { analyseLink } from '../core/position';
import {
  addMove, clampPath, cleanText, countNodes, fenAt, MAX, movesTo, nodeAt, promote, removeAt, setComment, toggleShape, trainLines,
  type Branch, type Brush, type Chapter, type Path, type Study,
} from '../core/study';
import { chapterPgn } from '../core/studyPgn';
import { saveChapter } from '../core/studyStore';
import { play } from '../core/sound';
import type { Color } from '../core/types';
import { Board } from '../ui/Board';
import { BoardScreen, Button, Segmented, Sheet } from '../ui/common';
import { PgnShare } from '../ui/PgnShare';

/** Where you were in each chapter, kept while the app is open. */
const places: Record<string, Path> = {};

const GLYPHS = ['', '!', '?', '!!', '??', '!?', '?!'];
const BRUSHES: [Brush, string][] = [['green', 'Green'], ['red', 'Red'], ['blue', 'Blue'], ['yellow', 'Yellow']];

function Tree({ chapter, path, onPick }: { chapter: Chapter; path: Path; onPick: (p: Path) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const here = path.join();
  useEffect(() => { box.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); }, [here, chapter]);
  const field = chapter.start.split(' ');
  const first = (Number(field[5] ?? 1) - 1) * 2 + (field[1] === 'b' ? 1 : 0);

  const move = (b: Branch, at: Path, numbered: boolean) => {
    const node = b as Chapter['root']['children'][number];
    const half = first + at.length - 1;
    return (
      <>
        {(half % 2 === 0 || numbered) && <span>{Math.floor(half / 2) + 1}{half % 2 === 0 ? '.' : '...'}</span>}
        <button type="button" class={at.join() === here ? 'on' : ''} onClick={() => onPick(at)}>
          {node.san}{node.nags?.map((n) => GLYPHS[n] ?? '').join('')}
          {(node.comment || node.shapes) && <i class="noted" aria-label="has a note" />}
        </button>
      </>
    );
  };
  const line = (from: Branch, at: Path, numbered: boolean) => {
    const out = [];
    let b = from;
    let p = at;
    while (b.children.length) {
      const [main, ...others] = b.children;
      const mainPath = [...p, 0];
      out.push(move(main!, mainPath, numbered));
      numbered = others.length > 0;
      others.forEach((alt, k) => {
        const altPath = [...p, k + 1];
        out.push(<div class="branch" key={altPath.join()}>{move(alt, altPath, true)}{line(alt, altPath, false)}</div>);
      });
      b = main!;
      p = mainPath;
    }
    return out;
  };
  return <div class="moves study-moves" ref={box}>{line(chapter.root, [], true)}</div>;
}

/** An invisible board of buttons, for drawing. */
function Squares({ orientation, from, onTap }: { orientation: Color; from: string; onTap: (square: string) => void }) {
  const ranks = orientation === 'white' ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const files = orientation === 'white' ? 'abcdefgh' : 'hgfedcba';
  return (
    <div class="squares">
      {ranks.flatMap((r) => [...files].map((f) => (
        <button type="button" key={f + r} aria-label={f + r} class={from === f + r ? 'on' : ''} onClick={() => onTap(f + r)} />
      )))}
    </div>
  );
}

export function StudyChapter({ study, chapter }: { study: Study; chapter: Chapter }) {
  useStore();
  const [path, setPath] = useState<Path>(() => places[chapter.id] ?? []);
  const [flipped, setFlipped] = useState(false);
  const [draw, setDraw] = useState<{ brush: Brush; from: string } | null>(null);
  const [sheet, setSheet] = useState<'menu' | 'note' | 'rename' | 'delete' | 'share' | null>(null);
  const [text, setText] = useState('');
  const at = clampPath(chapter, path);
  places[chapter.id] = at;
  const node = nodeAt(chapter, at);
  const fen = fenAt(chapter, at);
  const played = movesTo(chapter, at);
  const last = played.at(-1);
  const orientation: Color = flipped ? (chapter.side === 'white' ? 'black' : 'white') : chapter.side;
  const save = (next: Chapter) => void saveChapter(store, study.id, next);

  const onMove = (uci: string) => {
    const r = addMove(chapter, at, uci);
    if (!r) return;
    play(movesTo(r.chapter, r.path).at(-1)!.san.includes('x') ? 'capture' : 'move');
    if (r.chapter !== chapter) save(r.chapter);
    setPath(r.path);
  };
  const tap = (square: string) => {
    if (!draw) return;
    if (!draw.from) return setDraw({ ...draw, from: square });
    save(toggleShape(chapter, at, { from: draw.from, ...(draw.from === square ? {} : { to: square }), color: draw.brush }));
    setDraw({ ...draw, from: '' });
  };
  const doomed = last ? countNodes(node) : 0;

  return (
    <>
      <BoardScreen
        title={chapter.name} sub={study.name} onBack={() => back(`/studies/${study.id}`)}
        board={<Board fen={fen} orientation={orientation} movable={draw ? false : 'both'} onMove={onMove}
          lastMove={last ? [last.uci.slice(0, 2), last.uci.slice(2, 4)] : null} arrows={node.shapes ?? []}>
          {draw && <Squares orientation={orientation} from={draw.from} onTap={tap} />}
        </Board>}
        panel={draw
          ? <>
            <p class="muted">Tap two squares for an arrow, or one square twice for a circle. Draw it again to remove it.</p>
            <div class="brushes">
              {BRUSHES.map(([b, name]) => (
                <button type="button" key={b} class={`pick${draw.brush === b ? ' on' : ''}`} aria-pressed={draw.brush === b}
                  onClick={() => setDraw({ brush: b, from: '' })}>{name}</button>
              ))}
            </div>
          </>
          : <>
            {node.comment && <p class="study-note">{node.comment}</p>}
            {node.children.length > 1 && (
              <div class="chips">
                {node.children.map((c, i) => <button type="button" class="pick" key={c.uci} onClick={() => setPath([...at, i])}>{c.san}</button>)}
              </div>
            )}
            {chapter.root.children.length
              ? <Tree chapter={chapter} path={at} onPick={setPath} />
              : <p class="muted">Move the pieces to build your line. Go back and play another move to add a variation.</p>}
          </>}
        actions={draw
          ? <Button variant="primary" onClick={() => setDraw(null)}>Done drawing</Button>
          : <>
            <Button icon="back" label="Previous move" disabled={!at.length} onClick={() => setPath(at.slice(0, -1))} />
            <Button icon="next" label="Next move" disabled={!node.children.length} onClick={() => setPath([...at, 0])} />
            <Button onClick={() => { setText(node.comment ?? ''); setSheet('note'); }}>Note</Button>
            <Button onClick={() => setDraw({ brush: 'green', from: '' })}>Draw</Button>
            <Button icon="menu" label="Chapter menu" onClick={() => setSheet('menu')} />
          </>}
      />
      {sheet === 'note' && (
        <Sheet title={last ? `Note on ${last.san}` : 'Note on the start'} onClose={() => setSheet(null)}>
          <textarea rows={5} maxLength={MAX.comment} value={text} aria-label="Note" onInput={(e) => setText(e.currentTarget.value)} />
          <Button variant="primary" onClick={() => { save(setComment(chapter, at, text)); setSheet(null); }}>Save</Button>
        </Sheet>
      )}
      {sheet === 'menu' && (
        <Sheet title="Chapter" onClose={() => setSheet(null)}>
          <Button variant="primary" disabled={!trainLines(chapter).length} onClick={() => go(`/studies/${study.id}/${chapter.id}/train`)}>Train this</Button>
          <div class="setting">
            <h3>You play</h3>
            <Segmented label="You play" value={chapter.side} onChange={(side) => { setFlipped(false); save({ ...chapter, side }); }}
              options={[['white', 'White'], ['black', 'Black']]} />
          </div>
          {at.some((i) => i > 0) && <Button onClick={() => { const r = promote(chapter, at); save(r.chapter); setPath(r.path); setSheet(null); }}>Make this the main line</Button>}
          <Button disabled={!last} onClick={() => setSheet('delete')}>{last ? `Delete ${last.san} and after` : 'Delete a move'}</Button>
          <Button onClick={() => { setFlipped(!flipped); setSheet(null); }}>Flip board</Button>
          <Button onClick={() => go(analyseLink(chapter.start, played.map((m) => m.uci)))}>Open on the analysis board</Button>
          <Button onClick={() => setSheet('share')}>Export PGN</Button>
          <Button onClick={() => { setText(chapter.name); setSheet('rename'); }}>Rename chapter</Button>
        </Sheet>
      )}
      {sheet === 'rename' && (
        <Sheet title="Rename chapter" onClose={() => setSheet(null)}>
          <input type="text" maxLength={MAX.name} value={text} aria-label="Name" onInput={(e) => setText(e.currentTarget.value)} />
          <Button variant="primary" disabled={!cleanText(text)} onClick={() => { save({ ...chapter, name: cleanText(text, MAX.name) }); setSheet(null); }}>Save</Button>
        </Sheet>
      )}
      {sheet === 'delete' && last && (
        <Sheet title={`Delete ${last.san}?`} onClose={() => setSheet(null)}>
          <p class="muted">{doomed ? `The ${doomed} ${doomed === 1 ? 'move' : 'moves'} after it ${doomed === 1 ? 'goes' : 'go'} too.` : 'This removes the move.'}</p>
          <Button variant="danger" onClick={() => { save(removeAt(chapter, at)); setPath(at.slice(0, -1)); setSheet(null); }}>Delete</Button>
          <Button onClick={() => setSheet(null)}>Keep it</Button>
        </Sheet>
      )}
      {sheet === 'share' && <PgnShare name={chapter.name} pgn={() => chapterPgn(study.name, chapter)} onClose={() => setSheet(null)} />}
    </>
  );
}
