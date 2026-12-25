// Checks content/bites.mjs. Run shards in parallel: node scripts/validate-bites.mjs 0/5 [id,id]
import {Chess} from 'chess.js'; import {spawn} from 'child_process';
import base from '../content/openings.mjs'; import more from '../content/more/openings.mjs';
import extra from '../content/more/lines.mjs'; import bites from '../content/bites.mjs';
import {lines as depthLines, bites as depth} from '../content/depth/index.mjs';
for(const [id,d] of Object.entries(depth)){const b=bites[id]??={units:[],quizzes:[],punish:[],targets:[]};for(const k of ['units','quizzes','punish','targets'])b[k]=[...b[k],...d[k]]}
const [shard,of]=(process.argv[2]||'0/1').split('/').map(Number);const ONLY=process.argv[3]?.split(',');
const all=Object.fromEntries([...base,...more].map(o=>[o.id,{...o,lines:[...o.lines,...(extra[o.id]||[]),...(depthLines[o.id]||[])]}]));
const sf=spawn('node',['node_modules/stockfish/bin/stockfish-19-lite-single.js']);let cb,buf='',L={};
sf.stdout.on('data',d=>{buf+=d;const x=buf.split('\n');buf=x.pop();for(const l of x){const m=l.match(/multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/);if(m&&!/bound/.test(l))L[m[1]]={v:m[2]=='cp'?+m[3]:(+m[3]>0?10000:-10000),u:m[4]};if(l.startsWith('bestmove'))cb()}});
const an=async(fen,n=1,depth=16)=>{const c=new Chess(fen);if(c.isCheckmate())return[{v:-10000}];if(c.isDraw())return[{v:0}];L={};sf.stdin.write(`setoption name MultiPV value ${n}\n`);await new Promise(r=>{cb=r;sf.stdin.write(`position fen ${fen}\ngo depth ${depth}\n`)});return Object.keys(L).sort((a,b)=>a-b).map(k=>L[k])};
const uci=m=>m.from+m.to+(m.promotion||'');
const after=async(fen,san)=>{const c=new Chess(fen);c.move(san);return -(await an(c.fen()))[0].v};
let fails=0,checked=0;const bad=(...a)=>{fails++;console.log('FAIL',...a)};
const tryMove=(fen,m)=>{try{return new Chess(fen).move(m)}catch{return null}};
const legalFen=(f,w)=>{try{new Chess(f);return true}catch(e){bad(w,'bad fen',f);return false}};
for(const id of Object.keys(all))if(!bites[id]&&shard==0)bad(id,'has no bites');
let job=0;
for(const [id,b] of Object.entries(bites)){
 if(ONLY&&!ONLY.includes(id))continue;const o=all[id];if(!o){bad(id,'unknown opening');continue}
 if(job++%of!==shard)continue;
 for(const u of b.units){const l=typeof u.line=='number'?o.lines[u.line]:o.lines.find(x=>x.name==u.line);
  if(!l){bad(id,'unit line missing',u.title);continue}const c=new Chess();let n=0;for(const t of l.pgn.replace(/\{[^}]*\}/g,' ').split(/\s+/).filter(Boolean)){c.move(t);n++}
  const [f,t]=u.plies;if(!(f>=1&&t>=f&&t<=n))bad(id,'unit plies',u.title,u.plies,'of',n)}
 for(const q of b.quizzes){const w=`${id} quiz "${q.ask}"`;if(!legalFen(q.fen,w))continue;
  if(q.options.length!=3||new Set(q.options).size!=3)bad(w,'options');if(!(q.answer>=0&&q.answer<3))bad(w,'answer range');
  const ms=q.options.map(s=>tryMove(q.fen,s));if(!ms.every(Boolean))continue; // reason quiz, no engine check
  checked++;const best=(await an(q.fen))[0].v;const vals=[];for(const s of q.options)vals.push(await after(q.fen,s));
  const right=vals[q.answer];if(best-right>45)bad(w,'answer weak',best,right);
  vals.forEach((v,i)=>{if(i!=q.answer&&right-v<60)bad(w,'wrong option not worse',q.options[i],right,v)})}
 for(const p of b.punish){const w=`${id} punish ${p.fen}`;if(!legalFen(p.fen,w))continue;
  if((p.fen.split(' ')[1]=='w')!=(o.side=='white'))bad(w,'wrong side to move');
  const top=await an(p.fen,2);checked++;
  for(const m of p.best){const mv=tryMove(p.fen,{from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]});if(!mv){bad(w,'illegal best',m);continue}
   const v=m==top[0].u?top[0].v:await after(p.fen,mv.san);if(top[0].v-v>40)bad(w,'not near best',m,top[0].v,v);
   // Either the only good idea, or at least 100cp better than the position before the mistake (p.before).
   const second=top[1]?.v??-10000;const gain=p.before?v+(await an(p.before))[0].v:0;
   if(v-second<100&&gain<100)bad(w,'no clear gain',m,'best',v,'second',second,'gain',gain)}}
 for(const t of b.targets){const w=`${id} target "${t.ask}"`;if(!legalFen(t.fen,w))continue;if(!t.squares.length||t.squares.some(s=>!/^[a-h][1-8]$/.test(s)))bad(w,'squares')}
 if(b.setup){const w=`${id} setup`;if(legalFen(b.setup.fen,w)){const d=new Chess(b.setup.fen);for(const p of b.setup.pieces){const f=d.fen().split(' ');f[1]=o.side[0];f[3]='-';d.load(f.join(' '));
   const m=d.moves({verbose:true}).find(m=>m.piece.toUpperCase()==p.piece&&m.to==p.to);if(!m){bad(w,'cannot reach',p.piece,p.to);break}d.move(m)}}}
}
console.log(`shard ${shard}/${of}: ${checked} engine checks, ${fails} failures`);sf.kill();process.exit(fails?1:0);
