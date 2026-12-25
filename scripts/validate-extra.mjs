import {Chess} from 'chess.js'; import E from '../content/endgames.mjs'; import G from '../content/games.mjs';
await Promise.all(E.map(async e=>{new Chess(e.fen);const n=e.fen.split(' ')[0].replace(/[^a-z]/gi,'').length;if(n>7)return console.log('no tablebase',e.id,n);
 const r=await (await fetch('https://tablebase.lichess.ovh/standard?fen='+e.fen.replace(/ /g,'_'))).json();const ok=r.category===e.goal;const good=r.moves.filter(m=>e.goal==='win'?m.category==='loss':m.category==='draw').map(m=>m.san);
 console.log(ok?'ok':'WRONG',e.id,e.goal,r.category,'dtm',r.dtm,'max',e.maxMoves,'good:',good.slice(0,6).join(' '),good.length+'/'+r.moves.length)}));
for(const g of G){const c=new Chess();let asks=0,prevAsk=false,n=0;for(const t of g.pgn.match(/\{[^}]*\}|\S+/g)){if(t[0]=='{'){if(t[1]=='?'){asks++;prevAsk=true}continue}
 if(prevAsk&&(c.turn()=='w')!==(g.side=='white'))console.log('ASK WRONG SIDE',g.id,t);prevAsk=false;try{const m=c.move(t);n++;if(m.san!==t)console.log('san',g.id,t,m.san)}catch{console.log('ILLEGAL',g.id,t,c.fen());break}}
 console.log(g.id,'plies',n,'asks',asks,c.isCheckmate()?'mate':'end')}
