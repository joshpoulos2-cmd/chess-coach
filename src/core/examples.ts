import type { Puzzle } from './types';

/** The worked example of each theme lesson, chosen by hand from public/data. Never used as a test. */
const e = (id: string, fen: string, moves: string, rating: number, themes: string): Puzzle =>
  ({ id, fen, moves: moves.split(' '), rating, themes: themes.split(' ') });

export const EXAMPLES: Record<string, Puzzle> = {
  mateIn1: e('STACr', '8/8/3np1kP/2P2q2/8/p7/6QK/8 b - - 1 73', 'g6f6 g2g7', 919, 'endgame mateIn1'),
  mateIn2: e('2U9Yz', '3r2k1/p1R2pp1/1p5p/3q4/5Q2/P7/1P6/1K6 b - - 5 36', 'd5d6 f4f7 g8h8 f7g7', 876, 'endgame mateIn2'),
  mateIn3: e('Q6l4b', '8/R4Bpk/2p4p/5P2/8/n2r4/6KP/3b4 b - - 0 34', 'a3b5 f7g6 h7h8 a7a8 d3d8 a8d8', 952, 'endgame mateIn3'),
  backRankMate: e('LlkjG', '7Q/pp1k1pp1/1b1P4/8/5q2/2R5/PP4PP/2r4K w - - 3 33', 'c3c1 f4c1', 734, 'backRankMate endgame mateIn1'),
  smotheredMate: e('Z2qw2', 'r4rQk/6pp/1p5N/2b5/8/8/5PPP/3R2K1 b - - 8 30', 'f8g8 h6f7', 895, 'endgame mateIn1 smotheredMate'),
  fork: e('s1Chd', '3k4/R2n4/8/1r6/4NK2/8/8/8 b - - 15 54', 'd8c8 e4d6 c8d8 d6b5', 946, 'endgame fork'),
  pin: e('wince', '8/5kp1/2B1r3/p1K5/P7/1PP5/8/8 b - - 0 44', 'g7g5 c6d5 f7e7 d5e6', 877, 'endgame pin'),
  skewer: e('5dvpM', '8/2k4q/3r4/2Q5/8/8/8/4K3 b - - 1 66', 'c7d7 c5a7 d7c6 a7h7', 932, 'endgame skewer'),
  hangingPiece: e('NPrPU', '8/6k1/8/p7/1p6/1P2Rqp1/P2K4/8 b - - 1 61', 'g7g6 e3f3 g3g2 f3g3', 965, 'endgame hangingPiece'),
  discoveredAttack: e('XygPZ', '2q5/6pk/7p/1b3R2/4B1PP/p6K/8/8 b - - 1 41', 'c8c3 f5f3 h7h8 f3c3', 930, 'discoveredAttack endgame'),
  doubleCheck: e('bp8Kc', '8/4k3/p2P3p/5p2/3NpP1P/4n1K1/r7/3R4 b - - 0 49', 'e7d6 d4f5 d6c5 f5e3', 966, 'doubleCheck endgame'),
  deflection: e('Rl5do', '5b2/3k4/3r2Bp/6pK/8/5RP1/6P1/8 b - - 18 55', 'd7e7 f3f7 e7e6 f7f8', 994, 'deflection endgame'),
  attraction: e('fwCmu', '8/3p1krP/p3p3/1p2P3/8/1r3p2/5P1R/6RK w - - 0 44', 'h7h8q g7g1 h1g1 b3b1', 886, 'attraction endgame mateIn2'),
  trappedPiece: e('yFge1', '8/5k1N/5p2/p2K1P2/7P/8/P7/b7 w - - 3 44', 'h4h5 f7g7 h7f8 g7f8', 949, 'endgame trappedPiece'),
  capturingDefender: e('wcYEB', '6k1/8/4PRK1/6P1/8/8/1b2r1P1/8 w - - 9 73', 'g2g4 b2f6 g5f6 e2e6', 868, 'capturingDefender endgame'),
  interference: e('TgDR1', '8/8/p6b/1p3k2/2p5/P1P3PP/1P1r1P2/1R2K3 b - - 0 41', 'f5e5 f2f4 e5e6 e1d2', 1066, 'endgame interference'),
  clearance: e('82aUh', 'R7/6bk/3N2p1/2PP3p/8/5r2/P3b1RP/7K w - - 3 41', 'c5c6 f3f1 g2g1 e2f3', 893, 'clearance endgame mateIn2'),
  intermezzo: e('zlTNJ', '6k1/2p4R/2r1r3/3p2N1/3P4/P6P/2P2PP1/6K1 w - - 1 30', 'h7c7 e6e1 g1h2 c6c7', 891, 'endgame intermezzo'),
  quietMove: e('Nf451', '8/4P3/3Br1p1/3K1k1p/5P1P/8/8/8 b - - 3 53', 'e6e2 d6e5 e2e5 f4e5', 1295, 'endgame quietMove'),
  defensiveMove: e('A7jkf', '8/8/3R1Pk1/4K2p/P7/8/3r4/8 b - - 5 50', 'd2d6 e5d6 g6f6 a4a5', 927, 'defensiveMove endgame'),
  sacrifice: e('pQtcV', '5r1k/R3R3/7K/4P2p/4bn2/8/8/8 b - - 2 43', 'f8g8 e7h7 e4h7 a7h7', 721, 'endgame mateIn2 sacrifice'),
  xRayAttack: e('Fc08c', '2Qr4/3P2pk/7p/5q2/8/7P/6P1/1R5K w - - 5 38', 'b1d1 d8c8 d7c8q f5c8', 1064, 'endgame xRayAttack'),
  zugzwang: e('fmqYp', '4r3/4R3/2k1pK2/4P3/8/8/8/8 b - - 4 68', 'e8e7 f6e7 c6d5 e7f6', 792, 'endgame zugzwang'),
  kingsideAttack: e('4HzFt', '3b3q/QRB2pp1/3p1kn1/3Pp2r/4P1p1/2N3P1/P1PN4/6K1 w - - 1 26', 'b7b8 h5h1 g1f2 h8h2', 977, 'kingsideAttack middlegame'),
  exposedKing: e('lNmjI', '8/7p/6p1/3p1k2/P2q1n2/5Q2/4R2K/8 w - - 8 53', 'h2g3 d4g1 e2g2 g1g2 f3g2 f4g2', 896, 'endgame exposedKing'),
  pawnEndgame: e('XBFny', '8/8/8/ppK5/1p6/5k2/P1P5/8 b - - 1 40', 'f3e2 c5b5 e2e3 b5a5', 953, 'endgame pawnEndgame'),
  rookEndgame: e('cP7lP', '6k1/1R6/r6P/7K/p2P4/1p2P3/8/8 w - - 2 54', 'h6h7 g8h8 b7b8 h8h7', 906, 'endgame rookEndgame'),
  queenEndgame: e('zDVG3', '8/1k6/1p6/7P/p4q2/3Q3K/5PP1/8 w - - 10 53', 'd3f3 f4f3 g2f3 a4a3', 789, 'endgame queenEndgame'),
  bishopEndgame: e('FIbqg', '8/8/pK6/Pp1pB3/1PpP4/2k2b2/8/8 b - - 1 72', 'c3b3 b6a6', 1030, 'bishopEndgame endgame'),
  knightEndgame: e('x4YGc', '8/8/pp1k4/3n2P1/3NK3/1P6/8/8 b - - 2 47', 'd5e7 d4f5 d6e6 f5e7', 869, 'endgame knightEndgame'),
  promotion: e('oZvPu', '4R3/8/8/3k4/3n1pK1/8/4p3/8 w - - 2 86', 'g4f4 d4e6 f4f3 e2e1q', 1113, 'advancedPawn endgame promotion'),
  advancedPawn: e('Kn9OS', '8/8/8/5kN1/6p1/5p2/3B1b1K/8 w - - 2 84', 'g5f7 g4g3 h2h3 g3g2', 938, 'advancedPawn endgame'),
  opening: e('HQOjl', '1nbqk1nr/3rbppp/p2p4/1p1Bp3/4P3/2N1BN2/PPP2PPP/R2QK2R w KQk - 4 10', 'f3g5 e7g5 e3g5 d8g5', 897, 'opening'),
  middlegame: e('O41Li', '5r2/2R5/4pk2/5n2/1q1p4/1P3P2/1BP4Q/1NK5 w - - 1 34', 'c7c4 b4e1', 688, 'mateIn1 middlegame'),
  endgame: e('WlXc8', '8/6P1/8/8/8/4kp2/1r6/5K2 w - - 0 67', 'g7g8q b2b1', 610, 'endgame mateIn1'),
};
EXAMPLES.removeTheDefender = EXAMPLES.capturingDefender!;

export const EXAMPLE_IDS = new Set(Object.values(EXAMPLES).map((p) => p.id));
