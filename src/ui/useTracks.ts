import { useEffect, useState } from 'preact/hooks';
import { loadedTracks, loadTracks, type Track } from '../core/tracks';

/** null while the track files are on their way. */
export function useTracks(): Track[] | null {
  const [tracks, set] = useState<Track[] | null>(() => (loadedTracks().length ? loadedTracks() : null));
  useEffect(() => { void loadTracks().then(set); }, []);
  return tracks;
}
