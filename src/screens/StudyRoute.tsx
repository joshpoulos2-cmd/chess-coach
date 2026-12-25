import { useStore } from '../app';
import { Studies } from './Studies';
import { StudyChapter } from './StudyChapter';
import { StudyTrain } from './StudyTrain';

/** #/studies, #/studies/<study>, #/studies/<study>/<chapter>, .../train */
export function StudyRoute({ study, chapter, mode }: { study?: string; chapter?: string; mode?: string }) {
  const found = useStore().data.studies?.[study ?? ''];
  const c = found?.chapters.find((x) => x.id === chapter);
  if (!found || !c) return <Studies id={study} />;
  return mode === 'train' ? <StudyTrain key={c.id} study={found} chapter={c} /> : <StudyChapter key={c.id} study={found} chapter={c} />;
}
