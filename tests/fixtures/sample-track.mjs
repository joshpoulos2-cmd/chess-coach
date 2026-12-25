// A small track for tests. The real ones are in content/tracks.
const fork = 'r3k3/8/8/1N6/8/8/6PP/4K3 w - - 0 1';
const queenFork = 'r3k3/8/8/8/8/8/8/3QK3 w - - 0 1';
const pin = '4k3/4q3/8/8/8/8/5KPP/R7 w - - 0 1';

export default {
  id: 'tactics', name: 'Tactics', blurb: 'Win material by force.',
  sections: [
    {
      id: 'tactics-first', title: 'First tactics', level: 2,
      units: [
        {
          id: 'tactics-fork', title: 'The knight fork', can: 'attack two pieces at once with a knight',
          bites: [
            { k: 'show', fen: fork, text: 'From c7 the knight would attack the king and the rook together. This is called a fork.', arrows: ['b5c7'], marks: ['a8', 'e8'] },
            { k: 'line', fen: fork, ask: 'Fork the king and rook, then take the rook.', moves: [
              { u: 'b5c7', why: 'Check, and the rook on a8 is attacked too.' },
              { r: 'e8d7', say: 'The king must move, so the rook is left behind.' },
              { u: 'c7a8', why: 'The knight takes the rook.' },
            ] },
            { k: 'line', fen: '4k3/6pp/8/8/1n6/8/8/R3K3 b - - 0 1', ask: 'Black to move. Find the same fork.', moves: [
              { u: 'b4c2', why: 'The knight checks the king and attacks the rook.' },
              { r: 'e1d2' },
              { u: 'c2a1', why: 'A whole rook for nothing.' },
            ] },
            { k: 'move', fen: queenFork, ask: 'Attack the king and the rook with one queen move.', best: ['d1a4'], hint: 'Find a square that sees both a8 and e8.', why: 'From a4 the queen checks along the diagonal and attacks a8 up the file.' },
            { k: 'choice', fen: queenFork, ask: 'Which move attacks the king and the rook together?', options: ['Qh5+', 'Qa4+', 'Qd5'], answer: 1, why: 'Qa4+ gives check and also attacks the rook on a8.' },
            { k: 'tap', fen: fork, ask: 'Tap the square where the knight forks king and rook.', squares: ['c7'], why: 'From c7 the knight reaches both a8 and e8.' },
            { k: 'play', fen: '4k3/8/8/8/8/8/8/4K2R w - - 0 1', goal: 'win', maxMoves: 30, ask: 'You are a rook up. Give checkmate.' },
          ],
        },
        {
          id: 'tactics-pin', title: 'Pin the queen', can: 'pin a queen against its king', lesson: 'pins',
          bites: [
            { k: 'show', fen: pin, text: 'The queen and king share the e file. A rook on e1 would pin the queen.', arrows: ['a1e1'] },
            { k: 'line', fen: pin, ask: 'Pin the queen and win it.', moves: [
              { u: 'a1e1', why: 'The queen is pinned: it cannot leave the e file.' },
              { r: 'e7e1', say: 'Taking the rook is the best Black has.' },
              { u: 'f2e1', why: 'The king takes the queen. You gave a rook and won a queen.' },
            ] },
            { k: 'line', fen: 'r7/5kpp/8/8/8/8/4Q3/4K3 b - - 0 1', ask: 'Black to move. Win the queen.', moves: [
              { u: 'a8e8', why: 'The queen is stuck in front of its king.' },
              { r: 'e2e8' },
              { u: 'f7e8', why: 'Queen for rook.' },
            ] },
            { k: 'move', fen: pin, ask: 'Find the pin.', best: ['a1e1'], hint: 'Look at the e file.', why: 'The queen cannot leave the line to the king.' },
            { k: 'tap', fen: pin, ask: 'Tap the piece that can be pinned.', squares: ['e7'], why: 'The queen stands in front of its king.' },
            { k: 'choice', fen: pin, ask: 'Why does the pin work here?', options: ['The king is behind the queen', 'The rook is worth more', 'The queen has no legal move at all'], answer: 0, why: 'A piece in front of its king may not step off the line.' },
            { k: 'move', fen: 'r7/5kpp/8/8/8/8/4Q3/4K3 b - - 0 1', ask: 'Pin the white queen.', best: ['a8e8'], hint: 'The white king is on e1.', why: 'The rook pins the queen to the king.' },
          ],
        },
      ],
    },
    {
      id: 'tactics-next', title: 'Harder tactics', level: 3,
      units: [
        {
          id: 'tactics-again', title: 'Fork and pin together', can: 'choose between a fork and a pin',
          bites: [
            { k: 'line', fen: fork, ask: 'Win the rook.', moves: [{ u: 'b5c7', why: 'The fork.' }, { r: 'e8f7' }, { u: 'c7a8', why: 'The rook falls.' }] },
            { k: 'line', fen: pin, ask: 'Win the queen.', moves: [{ u: 'a1e1', why: 'The pin.' }, { r: 'e7e1' }, { u: 'f2e1', why: 'The queen falls.' }] },
            { k: 'move', fen: fork, ask: 'Fork them.', best: ['b5c7'], hint: 'Check first.', why: 'King and rook at once.' },
            { k: 'move', fen: pin, ask: 'Pin it.', best: ['a1e1'], hint: 'The e file.', why: 'The queen is stuck.' },
            { k: 'move', fen: queenFork, ask: 'Fork with the queen.', best: ['d1a4'], hint: 'Two lines from one square.', why: 'Check and attack.' },
            { k: 'tap', fen: queenFork, ask: 'Tap the loose rook.', squares: ['a8'], why: 'Nothing defends it.' },
            { k: 'choice', fen: queenFork, ask: 'What makes the fork work?', options: ['The rook is loose and the king can be checked', 'White has no king', 'Black moves first'], answer: 0, why: 'Check has to be answered first, so the rook is lost.' },
          ],
        },
      ],
    },
  ],
};
