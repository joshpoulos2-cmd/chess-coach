// Checks content/patterns.mjs: legal line, ends in mate, `best` is every move that mates as fast,
// and each reply in the line is forced or one of the longest defences. Exact search, no engine.
import { Chess } from 'chess.js';
import P from '../content/patterns.mjs';
const [shard,of]=(process.argv[2]||'0/1').split('/').map(Number);

const key=(c,n)=>c.fen().split(' ').slice(0,4).join(' ')+n;
const memo=new Map();
// Can the side to move force mate within n of its own moves?
function canMate(c,n){
  const k=key(c,n); if(memo.has(k))return memo.get(k);
  let ok=false;
  const moves=c.moves();
  if(n===1) ok=moves.some(m=>m.endsWith('#'));
  else {
    moves.sort((a,b)=>rank(b)-rank(a));
    for(const m of moves){c.move(m);const r=mated(c,n-1);c.undo();if(r){ok=true;break}}
  }
  memo.set(k,ok); return ok;
}
const rank=m=>m.endsWith('#')?3:m.endsWith('+')?2:m.includes('x')?1:0;
// After the attacker's move: is the defender (to move) mated within n more attacker moves?
function mated(c,n){
  if(c.isCheckmate())return true;
  if(n===0||c.isDraw())return false;
  const replies=c.moves(); if(!replies.length)return false;
  for(const m of replies){c.move(m);const r=canMate(c,n);c.undo();if(!r)return false}
  return true;
}
const uci=m=>m.from+m.to+(m.promotion||'');
const play=(c,u)=>c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});

let bad=0; const ids=new Set();
P.forEach((p,index)=>{
  const fail=t=>{bad++;console.log('FAIL',p.id,t)};
  if(ids.has(p.id))fail('duplicate id'); ids.add(p.id);
  if(index%of!==shard)return;
  for(const f of ['id','name','level','idea','fen','best','line','why'])if(!p[f])fail('missing '+f);
  let c; try{c=new Chess(p.fen)}catch(e){return fail('bad fen '+e.message)}
  if(p.line.length%2!==1||p.line.length>5)return fail('line must be 1, 3 or 5 plies');
  const n=(p.line.length+1)/2;
  for(let m=1;m<n;m++)if(canMate(c,m))fail(`there is a faster mate, in ${m}`);
  const best=c.moves({verbose:true}).filter(mv=>{c.move(mv.san);const r=mated(c,n-1);c.undo();return r}).map(uci);
  if([...best].sort().join()!==[...p.best].sort().join())fail(`best should be ${best.join(' ')}`);
  if(!p.best.includes(p.line[0]))fail('line does not start with a best move');
  for(let i=0;i<p.line.length;i++){
    const left=n-Math.floor(i/2)-1;                       // attacker moves left after this ply's pair
    if(i%2===1){
      const lengths=c.moves({verbose:true}).map(mv=>{c.move(mv.san);let d=1;while(d<=left+1&&!canMate(c,d))d++;c.undo();return [uci(mv),d]});
      const max=Math.max(...lengths.map(x=>x[1]));
      const mine=lengths.find(x=>x[0]===p.line[i]);
      if(!mine)return fail('illegal reply '+p.line[i]);
      if(mine[1]!==max)fail(`reply ${p.line[i]} is not the longest defence`);
    }
    try{play(c,p.line[i])}catch{return fail('illegal '+p.line[i])}
  }
  if(!c.isCheckmate())fail('line does not end in mate');
});
console.log(`patterns ${shard}/${of}: ${P.length} total, ${bad} problems`);
process.exitCode=bad?1:0;
