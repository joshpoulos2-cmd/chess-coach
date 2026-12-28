// The puzzle theme that trains the same idea as a track lesson. A lesson with nothing that really fits has
// none: an ending won by technique, or a plan, is not a puzzle with one winning move.

/** By section. null: none, though some of its units may have one below. */
const SECTIONS: Record<string, string | null> = {
  'tactics-free': 'hangingPiece',
  'tactics-fork': 'fork',
  'tactics-pin': 'pin',
  'tactics-line': 'discoveredAttack',
  'tactics-trap': 'trappedPiece',
  'tactics-mate': 'backRankMate',
  'tactics-pawn': 'promotion',
  'tactics-defend': 'defensiveMove',
  'tactics-defender': 'deflection',
  'tactics-advanced': 'intermezzo',
  'tactics-b-lines': 'interference',
  'tactics-b-quiet': 'quietMove',
  'tactics-b-resource': 'defensiveMove',
  'calculation-exchanges': 'hangingPiece',

  'defence-threats': 'defensiveMove',
  'defence-early': 'defensiveMove',
  'attack-time': 'kingsideAttack',
  'attack-centre': 'exposedKing',
  'attack-castled': 'kingsideAttack',
  'defence-king': 'defensiveMove',
  'attack-sacrifices': 'sacrifice',
  'attack-opposite': 'kingsideAttack',
  'defence-attack': 'defensiveMove',
  'defence-test': 'defensiveMove',
  'defence-b-active': 'defensiveMove',
  'attack-b-colours': 'kingsideAttack',
  'attack-b-test': 'kingsideAttack',

  'endgames-king-pawn': 'pawnEndgame',
  'endgames-a-active': 'pawnEndgame',
  'endgames-b-rook-active': 'rookEndgame',
  'endgames-c-passers': 'pawnEndgame',
  'endgames-b-rook-key': 'rookEndgame',
  'endgames-b-bishops': 'bishopEndgame',
  'endgames-b-queens': 'queenEndgame',
  'endgames-c-tempo': 'pawnEndgame',
  'endgames-c-races': 'pawnEndgame',
  'endgames-c-test': 'pawnEndgame',
  'endgames-b-rook-hard': 'rookEndgame',
  'endgames-d-rook-cut': 'rookEndgame',
  'endgames-d-rook-rookpawn': 'rookEndgame',
  'endgames-d-rook-side': 'rookEndgame',
  'endgames-d-rook-far': 'rookEndgame',
  'endgames-d-knights': 'knightEndgame',
  'endgames-d-pawnplans': 'pawnEndgame',
  'endgames-d-same': 'bishopEndgame',
  'endgames-d-squares': 'pawnEndgame',
  'endgames-d-rook-active': 'rookEndgame',
  'endgames-d-rook-pawns': 'rookEndgame',
  'endgames-d-queens': 'queenEndgame',
};

/** By unit, where it differs from its section. */
const UNITS: Record<string, string | null> = {
  'tactics-skewer': 'skewer',
  'tactics-double-check': 'doubleCheck',
  'tactics-mating-net': 'mateIn2',
  'tactics-defender-take': 'capturingDefender',
  'tactics-xray': 'xRayAttack',
  'tactics-b-clear': 'clearance',
  'tactics-b-lure': 'attraction',

  'calc-b-three': 'mateIn3',
  'calc-b-between': 'intermezzo',
  'calc-b-defend': 'defensiveMove',
  'calculation-depth-two': 'mateIn2',
  'calc-c-five': 'mateIn3',

  'attack-weak': 'exposedKing',
  'attack-net': 'mateIn2',
  'attack-quiet': 'quietMove',
  'defence-save-hard': 'defensiveMove',
  'attack-b-hpawn': 'kingsideAttack',
  'attack-b-g7': 'sacrifice',
  'attack-b-h6': 'sacrifice',
  'attack-b-rxf6': 'capturingDefender',
  'attack-b-all': 'kingsideAttack',
  'attack-b-trust': 'sacrifice',

  'endgames-b-badbishop': 'bishopEndgame',
  'endgames-b-knightpawnstop': 'knightEndgame',
  'endgames-c-trade': 'pawnEndgame',
  'endgames-c-queen': 'queenEndgame',
  'endgames-b-vancura': 'rookEndgame',
  'endgames-b-queenrook': null,
  'endgames-d-rookbishop': null,

  'strategy-passed': 'advancedPawn',
  'strategy-sixth': 'advancedPawn',
};

export const practiceFor = (unitId: string, sectionId: string): string | null =>
  (unitId in UNITS ? UNITS[unitId] : SECTIONS[sectionId]) ?? null;

/** Every id named above, for the test that they all still exist. */
export const PRACTICE_IDS = { sections: Object.keys(SECTIONS), units: Object.keys(UNITS) };
