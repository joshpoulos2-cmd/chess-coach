import { Chess } from 'chess.js';
// Named checkmates. `fen` is one to three moves before mate, `line` the whole forced line with replies.
const F=(moves)=>{const c=new Chess();for(const m of moves.split(' '))c.move(m);return c.fen()};
const X=(level,id,name,idea,fen,best,line,why)=>({id,name,level,idea,fen,best:best.split(' '),line:line.split(' '),why});

export default [
X(1,'back-rank','Back-rank mate','A rook or queen checks along the last rank while the king\'s own pawns shut it in.','6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1','d1d8','d1d8','The f7, g7 and h7 pawns take every square off the back rank.'),
X(1,'queen-and-king','Queen and king mate','Your king guards the escape squares and the queen gives the check.','7k/8/6K1/8/8/8/8/5Q2 w - - 0 1','f1f8','f1f8','The white king covers g7 and h7, and the queen covers the whole back rank.'),
X(1,'rook-and-king','Rook and king mate','With the kings facing each other, a rook check on the edge is mate.','3k4/8/3K4/8/8/8/8/7R w - - 0 1','h1h8','h1h8','The white king covers c7, d7 and e7, and the rook covers the back rank.'),
X(1,'ladder','Ladder mate','Two rooks take it in turns to seal a rank and give check.','8/4k3/R7/8/8/8/8/1R4K1 w - - 0 1','b1b7','b1b7 e7d8 a6a8','One rook holds the seventh rank while the other checks on the eighth.'),
X(1,'scholars','Scholar\'s mate','Queen and bishop both aim at f7, the square only the king guards.',F('e4 e5 Bc4 Nc6 Qh5 Nf6'),'h5f7','h5f7','The bishop protects the queen, so the king cannot take it.'),
X(1,'fools','Fool\'s mate','Two careless pawn moves open the diagonal to the king.',F('f3 e5 g4'),'d8h4','d8h4','Nothing can block on f2 or g3, and the king has no square.'),
X(1,'queen-and-bishop','Queen and bishop mate','The queen lands beside the king, protected by a bishop from far away.','5rk1/5ppp/8/7Q/8/3B4/5PPP/6K1 w - - 0 1','h5h7','h5h7','The bishop on d3 guards h7 along the diagonal.'),
X(1,'queen-and-knight','Queen and knight mate','A knight near the king protects the queen on h7.','5rk1/5ppp/8/6NQ/8/8/5PPP/6K1 w - - 0 1','h5h7','h5h7','The knight on g5 guards h7, and the rook and pawn block the king in.'),
X(2,'smothered','Smothered mate','The king is buried by its own pieces and a knight finishes.','5r1k/6pp/7N/3Q4/8/8/8/6K1 w - - 0 1','d5g8','d5g8 f8g8 h6f7','The queen forces the rook onto g8, which takes the last square.'),
X(2,'arabian','Arabian mate','Rook and knight trap a king in the corner.','7k/1R6/5N2/8/8/8/8/6K1 w - - 0 1','b7h7','b7h7','The knight protects the rook on h7 and also covers g8.'),
X(2,'opera','Opera mate','A rook mates on the back rank with a bishop holding it in place.','4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 1','b3b8','b3b8 d7b8 d1d8','The queen sacrifice pulls the knight away. The bishop on g5 guards the rook on d8.'),
X(2,'epaulette','Epaulette mate','Two of the king\'s own pieces sit on either side like shoulder boards.','3rkr2/8/8/8/2Q5/8/8/6K1 w - - 0 1','c4e6','c4e6','The rooks block d8 and f8, and the queen covers d7, e7 and f7.'),
X(2,'dovetail','Dovetail mate','A protected queen checks from a diagonal and two pieces block the way back.','8/4r3/4kp2/8/2P5/8/8/3Q2K1 w - - 0 1','d1d5','d1d5','The queen covers everything except e7 and f6, which Black fills.'),
X(2,'swallowtail','Swallow\'s tail mate','The queen stands in front of the king and both rear diagonals are blocked.','8/3r1r2/4k3/8/3P4/8/7Q/6K1 w - - 0 1','h2e5','h2e5','The rooks on d7 and f7 fill the only squares the queen cannot reach.'),
X(2,'lolli','Lolli\'s mate','A pawn on f6 lets the queen reach g7.','5rk1/5p1p/5Pp1/8/8/8/3Q1PPP/6K1 w - - 0 1','d2h6','d2h6 f8e8 h6g7','The f6 pawn protects g7 and nothing can cover it.'),
X(2,'greco','Greco\'s mate','A bishop holds g8 while a queen or rook checks on the h-file.','7k/6p1/8/8/2B5/8/8/3Q2K1 w - - 0 1','d1h5','d1h5','The g7 pawn blocks one square and the bishop covers g8.'),
X(2,'corner','Corner mate','A rook holds the g-file and a knight checks the cornered king.','7k/7p/8/4N3/8/8/8/6RK w - - 0 1','e5f7','e5f7','The rook takes g7 and g8, and the h7 pawn takes the last square.'),
X(2,'anderssen','Anderssen\'s mate','A rook mates on h8, held up by a pawn on g7.','6k1/6P1/5K2/8/8/8/8/7R w - - 0 1','h1h8','h1h8','The pawn protects the rook and the king protects the pawn.'),
X(3,'anastasia','Anastasia\'s mate','A knight covers two squares and a rook mates down the h-file.','5rk1/5ppp/8/3N3Q/8/4R3/5PPP/6K1 w - - 0 1','d5e7','d5e7 g8h8 h5h7 h8h7 e3h3','The knight holds g6 and g8 while the rook takes the h-file.'),
X(3,'boden','Boden\'s mate','Two bishops cross fire on a king on the queenside.','2kr4/3p4/8/8/5B2/8/8/4KB2 w - - 0 1','f1a6','f1a6','One bishop checks through b7 and the other covers b8 and c7.'),
X(3,'hook','Hook mate','Rook, knight and pawn link up: the pawn guards the knight and the knight guards the rook.','5k2/5pp1/3N4/2P5/8/8/8/4R1K1 w - - 0 1','e1e8','e1e8','The king cannot take the rook, and its own pawns block f7 and g7.'),
X(3,'damiano','Damiano\'s mate','Give a rook to open the h-file, then bring the queen with a pawn on g6 helping.','5rk1/5pp1/4p1P1/8/8/8/8/3Q2KR w - - 0 1','h1h8','h1h8 g8h8 d1h5 h8g8 h5h7','The g6 pawn protects the queen on h7.'),
X(3,'legal','Legal\'s mate','Ignore the pin, give up the queen and mate with minor pieces.',F('e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1'),'c4f7','c4f7 e8e7 c3d5','The knights and bishop cover every empty square around the king.'),
X(3,'pillsbury','Pillsbury\'s mate','A rook checks on the open g-file while a bishop seals the corner.','5rk1/5p1p/8/8/8/3R4/1B3PPP/6K1 w - - 0 1','d3g3','d3g3','The bishop on b2 covers g7 and h8 along the long diagonal.'),
X(3,'morphy','Morphy\'s mate','A rook holds the g-file and a bishop checks on the long diagonal.','7k/5p1p/5p2/8/8/8/1B3P1P/6RK w - - 0 1','b2f6','b2f6','The rook covers g7 and g8, and the h7 pawn blocks the other way out.'),
X(3,'blackburne','Blackburne\'s mate','Two bishops and a knight break into the castled king.','5rk1/5p1p/8/6N1/8/3B4/1B6/6K1 w - - 0 1','d3h7','d3h7','The knight protects the bishop on h7 and the other bishop covers g7 and h8.'),
X(3,'mayet','Mayet\'s mate','A rook lands on h8, protected by a bishop on the long diagonal.','6k1/5p2/6p1/8/8/8/1B6/6KR w - - 0 1','h1h8','h1h8','The bishop guards h8 and g7, so the king cannot take the rook.'),
X(3,'suffocation','Suffocation mate','A knight checks while a bishop takes the squares the king needs.','5rk1/5p1p/8/3N4/8/8/1B6/6K1 w - - 0 1','d5e7','d5e7','The bishop covers g7 and h8, and Black\'s own men fill the rest.'),
X(3,'vukovic','Vukovic\'s mate','A knight covers the king\'s flight squares and a protected rook checks from in front.','4k3/1R6/3PN3/8/8/8/8/6K1 w - - 0 1','b7e7','b7e7','The d6 pawn protects the rook and the knight covers d8 and f8.'),
X(3,'reti','Reti\'s mate','A queen sacrifice sets up a double check from bishop and rook.',F('e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Qd3 e5 dxe5 Qa5+ Bd2 Qxe5 O-O-O Nxe4'),'d3d8','d3d8 e8d8 d2g5 d8c7 g5d8','After the double check the bishop returns to d8 with mate.'),
X(3,'kill-box','Kill box mate','Rook beside the king and queen a little further off close a small box.','4k3/8/5Q2/8/8/8/8/3R2K1 w - - 0 1','d1d8','d1d8','The queen protects the rook and covers e7, f7 and f8.'),
X(3,'blind-swine','Blind swine mate','Two rooks on the seventh rank eat the pawns and then mate.','5rk1/1R2R1pp/8/8/8/8/8/6K1 w - - 0 1','e7g7','e7g7 g8h8 g7h7 h8g8 b7g7','The rooks protect each other all along the seventh rank.')
];
