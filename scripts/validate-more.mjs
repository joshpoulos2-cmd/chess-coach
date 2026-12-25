// Checks content/more/endgames.mjs and content/more/games.mjs. Run sharded: node scripts/validate-more.mjs 0/4 ... 3/4
// Optional second argument: endgames | games. Optional third: comma separated ids.
import {Chess} from 'chess.js'; import {spawn} from 'child_process';
import E from '../content/more/endgames.mjs'; import G from '../content/more/games.mjs';
import OLD from '../content/endgames.mjs'; import OLDG from '../content/games.mjs';
const [shard,of]=(process.argv[2]||'0/1').split('/').map(Number);const WHAT=process.argv[3]||'all';const ONLY=process.argv[4]?.split(',');
let bad=0;const fail=(...a)=>{bad++;console.log('FAIL',...a)};
const dup=(a,what)=>a.forEach((x,i)=>{if(a.indexOf(x)!==i)fail('duplicate',what,x)});
dup([...OLD,...E].map(e=>e.id),'endgame id');dup([...OLD,...E].map(e=>e.fen.split(' ').slice(0,2).join(' ')),'position');dup([...OLDG,...G].map(g=>g.id),'game id');

const sf=spawn('node',['node_modules/stockfish/bin/stockfish-19-lite-single.js']);let cb,buf='',info='';
sf.stdout.on('data',d=>{buf+=d;const x=buf.split('\n');buf=x.pop();for(const l of x){if(l.includes(' score ')&&!/bound/.test(l))info=l;if(l.startsWith('bestmove'))cb(l.split(' ')[1].trim())}});
// score is from the side to move
const go=(pos,limit)=>new Promise(r=>{info='';cb=best=>{const m=info.match(/score (cp|mate) (-?\d+)/);const v=!m?0:m[1]==='cp'?+m[2]:+m[2]>0?10000-+m[2]:-10000-+m[2];r({best,v})};sf.stdin.write(`position ${pos}\ngo ${limit}\n`)});
const uci=m=>m.from+m.to+(m.promotion||'');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

async function endgame(e){
  const me=e.fen.split(' ')[1];const c=new Chess(e.fen);
  const king=c.findPiece({type:'k',color:me==='w'?'b':'w'})[0];if(c.isAttacked(king,me))return fail(e.id,'illegal position: the side not to move is in check');const pieces=e.fen.split(' ')[0].replace(/[^a-z]/gi,'').length;
  let start;
  if(pieces<=7){
    await sleep(1100*of); // shards together stay under one request a second
    const r=await fetch('https://tablebase.lichess.ovh/standard?fen='+e.fen.replace(/ /g,'_'));
    if(r.status===429){console.log('429 from tablebase, stopping');process.exit(2)}
    if(!r.ok)return fail(e.id,'tablebase http',r.status);
    const j=await r.json();if(j.category!==e.goal)fail(e.id,'goal',e.goal,'tablebase says',j.category);start='tb '+j.category;
  }else{
    const {v}=await go('fen '+e.fen,'depth 22');start='sf22 '+v;
    if(e.goal==='win'?v<200:(v<-250||v>150))fail(e.id,'engine score',v,'for goal',e.goal);
  }
  sf.stdin.write('ucinewgame\n');
  let n=0;const moves=[];
  while(!c.isGameOver()&&n<(e.goal==='win'?Math.ceil(e.maxMoves*1.2):e.maxMoves)){
    for(let side=0;side<2&&!c.isGameOver();side++){
      const mine=c.turn()===me;const {best}=await go('fen '+e.fen+(moves.length?' moves '+moves.join(' '):''),'nodes 200000');
      c.move({from:best.slice(0,2),to:best.slice(2,4),promotion:best[4]});moves.push(best);if(mine)n++;
    }
  }
  let end;
  if(e.goal==='win'){
    const won=c.isCheckmate()&&c.turn()!==me;end=won?`mate in ${n} of ${e.maxMoves}`:`no mate after ${n}`;
    if(!won||n>e.maxMoves)fail(e.id,end,c.fen());else if(n>e.maxMoves*0.85&&e.maxMoves-n<3)console.log('TIGHT',e.id,end);
  }else{
    if(c.isCheckmate()&&c.turn()===me)fail(e.id,'mated',c.fen());
    if(c.isGameOver())end='drawn after '+n;
    else{const {v}=await go('fen '+c.fen(),'movetime 800');const mine=c.turn()===me?v:-v;end=`held ${n}, score ${mine}`;if(mine<-250)fail(e.id,'app would not accept the draw',mine,c.fen())}
  }
  console.log('end',e.id,e.goal,start,'|',end);
}

async function game(g){
  const me=g.side==='white'?'w':'b';const c=new Chess();const asks=[];let ask=false,n=0;
  for(const t of g.pgn.match(/\{[^}]*\}|\S+/g)){
    if(t[0]==='{'){if(t[1]==='?')ask=true;continue}
    const fen=c.fen(),turn=c.turn();let m;try{m=c.move(t)}catch{return fail(g.id,'illegal',t,fen)}
    n++;if(m.san!==t)fail(g.id,'SAN',t,'should be',m.san);
    if(ask){if(turn!==me)fail(g.id,'question on wrong side',t);asks.push({fen,m,mate:c.isCheckmate(),after:c.fen(),no:Math.ceil(n/2)})}
    ask=false;
  }
  if(ask)fail(g.id,'question with no move');
  if(asks.length<3||asks.length>7)fail(g.id,'question count',asks.length);
  sf.stdin.write('ucinewgame\n');
  for(const a of asks){
    if(a.mate)continue;
    const top=await go('fen '+a.fen,'nodes 600000');if(top.best===uci(a.m))continue;
    const v=-(await go('fen '+a.after,'nodes 600000')).v;const loss=top.v-v;
    // two winning mates, or both far beyond decisive, count as equal
    if(loss>60&&!(v>9000))fail(g.id,`${a.no} ${a.m.san} loses ${loss}: best ${top.best} ${top.v}, game move ${v}`);
  }
  const winner=g.result==='1-0'?'w':g.result==='0-1'?'b':null;
  if(c.isCheckmate()){if(c.turn()===winner||!winner)fail(g.id,'result does not match mate')}
  else{const {v}=await go('fen '+c.fen(),'nodes 800000');const white=c.turn()==='w'?v:-v;
    if(winner?(winner==='w'?white:-white)<100:Math.abs(white)>100)fail(g.id,'result',g.result,'final score',white);
    console.log('  resigned position',g.id,white)}
  console.log('game',g.id,'level',g.level,'plies',n,'questions',asks.length);
}

let job=0;
for(const [list,run,name] of [[E,endgame,'endgames'],[G,game,'games']]){
  if(WHAT!=='all'&&WHAT!==name)continue;
  for(const x of list){if(ONLY&&!ONLY.includes(x.id))continue;if(job++%of===shard)await run(x)}
}
console.log('shard',shard,'done, failures',bad);sf.kill();process.exit(bad?1:0);
