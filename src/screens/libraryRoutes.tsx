import { Course } from './Courses';
import { Glossary } from './Glossary';
import { PatternPage, Patterns, PatternTrainer } from './Patterns';
import { Search } from './Search';

/** Routes for courses, search, checkmate patterns and the glossary. */
export function libraryScreen([a, b]: string[]) {
  switch (a) {
    case 'course': return <Course key={b} id={b ?? ''} />;
    case 'search': return <Search />;
    case 'patterns': return b === 'train' ? <PatternTrainer /> : <Patterns />;
    case 'pattern': return <PatternPage key={b} id={b ?? ''} />;
    case 'glossary': return <Glossary key={b} name={b} />;
    default: return null;
  }
}
