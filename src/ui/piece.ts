import { store } from '../app';
import type { Settings } from '../core/types';

type PieceSet = Settings['pieces'];

/** Image for a piece code such as "wN", in the chosen set or the one asked for. */
export const pieceUrl = (code: string, set: PieceSet = store.data.profile.settings.pieces) =>
  `${import.meta.env.BASE_URL}pieces/${set}/${code}.${set === 'wood' ? 'webp' : 'svg'}`;

// Held so the decoded images stay in memory and no piece appears late.
const held: HTMLImageElement[] = [];

/** Fetches a set (and the wood board) before the first board needs it. */
export function preloadLook(set: PieceSet) {
  if (typeof Image === 'undefined') return;
  const urls = [...'wb'].flatMap((c) => [...'PNBRQK'].map((t) => pieceUrl(c + t, set)));
  held.splice(0, held.length, ...[...urls, `${import.meta.env.BASE_URL}wood/board.webp`].map((src) => {
    const img = new Image();
    img.src = src;
    void img.decode?.().catch(() => {});
    return img;
  }));
}
