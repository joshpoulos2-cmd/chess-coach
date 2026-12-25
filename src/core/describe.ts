/** A position in words, for VoiceOver. */
const NAMES: [string, string][] = [['k', 'king'], ['q', 'queen'], ['r', 'rook'], ['b', 'bishop'], ['n', 'knight'], ['p', 'pawn']];

const list = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]!);

export function describeBoard(fen: string, lastMove?: [string, string] | null, arrows: { from: string; to?: string }[] = []): string {
  const [rows, turn] = fen.split(' ') as [string, string | undefined];
  const at: Record<string, string[]> = {};
  rows.split('/').forEach((row, y) => {
    let x = 0;
    for (const c of row) {
      if (c >= '1' && c <= '8') x += Number(c);
      else (at[c] ??= []).push(`${'abcdefgh'[x++]}${8 - y}`);
    }
  });
  const side = (white: boolean) => NAMES.flatMap(([letter, name]) => {
    const squares = at[white ? letter.toUpperCase() : letter]?.sort();
    return squares ? [`${name}${squares.length > 1 ? 's' : ''} ${list(squares)}`] : [];
  }).join('; ');
  const white = side(true), black = side(false);
  if (!white && !black) return 'Empty board.';
  return [
    'Chess board.',
    turn === 'b' ? 'Black to move.' : turn === 'w' ? 'White to move.' : '',
    white && `White: ${white}.`,
    black && `Black: ${black}.`,
    lastMove ? `Last move: ${lastMove[0]} to ${lastMove[1]}.` : '',
    ...arrows.map((a) => (a.to ? `Arrow from ${a.from} to ${a.to}.` : `${a.from} is circled.`)),
  ].filter(Boolean).join(' ');
}
