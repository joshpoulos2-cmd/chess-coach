import { store } from '../app';

/** Image for a piece code such as "wN", in the chosen set. */
export const pieceUrl = (code: string) => `${import.meta.env.BASE_URL}pieces/${store.data.profile.settings.pieces}/${code}.svg`;
