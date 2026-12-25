import { Course } from './Courses';
import { Glossary } from './Glossary';
import { MyMistakes, SolveMistakes } from './MyMistakes';
import { MyTree, TreeWalk } from './MyTree';
import { PatternPage, Patterns, PatternTrainer } from './Patterns';
import { Search } from './Search';

/** Routes for courses, search, checkmate patterns, the glossary and the tools built from your games. */
export function libraryScreen([a, b, c]: string[]) {
  switch (a) {
    case 'mymistakes': return b === 'solve' ? <SolveMistakes /> : <MyMistakes />;
    case 'tree': return b === 'white' || b === 'black' ? <TreeWalk colour={b} moves={c ?? ''} /> : <MyTree />;
    case 'course': return <Course key={b} id={b ?? ''} />;
    case 'search': return <Search />;
    case 'patterns': return b === 'train' ? <PatternTrainer /> : <Patterns />;
    case 'pattern': return <PatternPage key={b} id={b ?? ''} />;
    case 'glossary': return <Glossary key={b} name={b} />;
    default: return null;
  }
}
