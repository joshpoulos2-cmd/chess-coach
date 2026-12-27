// Checks content/tracks/<id>.mjs. node scripts/validate-tracks.mjs <track> [shard/of] [unit id,unit id]
import {Chess} from 'chess.js'; import {spawn} from 'child_process'; import fs from 'fs';
const [track,sh='0/1',only]=process.argv.slice(2);const [shard,of]=sh.split('/').map(Number);
const t=(await import(`../content/tracks/${track}.mjs`)).default;
const sf=spawn('node',['node_modules/stockfish/bin/stockfish-19-lite-single.js']);let cb,buf='',L={};
sf.stdout.on('data',d=>{buf+=d;const x=buf.split('\n');buf=x.pop();for(const l of x){const m=l.match(/multipv (\d+) score (cp|mate) (-?\d+).* pv (\S+)/);if(m&&!/bound/.test(l))L[m[1]]={v:m[2]=='cp'?+m[3]:(+m[3]>0?10000:-10000),u:m[4]};if(l.startsWith('bestmove'))cb()}});
const an=async(fen,n=1)=>{const c=new Chess(fen);if(c.isCheckmate())return[{v:-10000}];if(c.isDraw())return[{v:0}];L={};sf.stdin.write(`setoption name MultiPV value ${n}\n`);await new Promise(r=>{cb=r;sf.stdin.write(`position fen ${fen}\ngo depth 16 movetime 1500\n`)});return Object.keys(L).sort((a,b)=>a-b).map(k=>L[k])};
let fails=0,checked=0,w='';const bad=(...a)=>{fails++;console.log('FAIL',w,...a)};
const go=(fen,m)=>{const c=new Chess(fen);try{const mv=c.move(/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m)?{from:m.slice(0,2),to:m.slice(2,4),promotion:m[4]}:m);return{fen:c.fen(),mv,c}}catch{return null}};
const val=async(fen,m)=>-(await an(go(fen,m).fen))[0].v;
// Two scores that are both plainly winning, or both plainly lost, count as the same.
const near=(best,v,cp)=>best-v<=cp||(best>=500&&v>=450)||(best<=-500);
const legal=f=>{try{const c=new Chess(f);const p=f.split(' ');p[1]=p[1]=='w'?'b':'w';p[3]='-';const o=new Chess(p.join(' '),{skipValidation:true});if(o.inCheck()){bad('side not to move is in check',f);return false}if(c.isGameOver()){bad('game already over',f);return false}return true}catch(e){bad('bad fen',f,e.message);return false}};
const words=(s,n,name)=>{if(typeof s!='string'||!s.trim())return bad('missing',name);if(s.length>n)bad(name,'too long',s.length,s);if(/[—–]|\b(he|she|his|her|him)\b|!!|[\u{1F300}-\u{1FAFF}]/iu.test(s))bad(name,'wording',s)};
const ids=new Set();let n=0,count={};
for(const f of fs.readdirSync('content/tracks'))if(f.endsWith('.mjs')){const o=(await import(`../content/tracks/${f}`)).default;for(const s of o.sections)for(const u of s.units){if(ids.has(u.id)){w=f;bad('duplicate id',u.id)}ids.add(u.id)}}
for(const s of t.sections){if(!(s.level>=1&&s.level<=5)){w=s.id;bad('level')}
 for(const u of s.units){if(only&&!only.split(',').includes(u.id))continue;if(n++%of!==shard)continue;w=u.id;words(u.title,34,'title');words(u.can,110,'can');
  if(u.bites.length<7||u.bites.length>11)bad('bites',u.bites.length);const k=x=>u.bites.filter(b=>b.k==x).length;if(k('show')>2)bad('too many show');if(k('line')<2)bad('fewer than two lines');
  const c3=u.bites.filter(b=>b.k=='choice').map(b=>b.answer);if(c3.length>2&&new Set(c3).size==1)bad('answers all in one place');
  let i=0;for(const b of u.bites){w=`${u.id} #${i++} ${b.k}`;count[b.k]=(count[b.k]||0)+1;if(!legal(b.fen))continue;if(b.k!='show')words(b.ask,90,'ask');
   if(b.k=='show'){words(b.text,170,'text');for(const a of b.arrows||[])if(!/^([a-h][1-8]){2}$/.test(a))bad('arrow',a);for(const a of b.marks||[])if(!/^[a-h][1-8]$/.test(a))bad('mark',a)}
   else if(b.k=='tap'){words(b.why,170,'why');if(!b.squares?.length||b.squares.some(q=>!/^[a-h][1-8]$/.test(q)))bad('squares')}
   else if(b.k=='play'){if(!['win','draw'].includes(b.goal)||!(b.maxMoves>1))bad('goal');const v=(await an(b.fen))[0].v;checked++;if(b.goal=='win'?v<250:v<-200)bad('goal does not fit the evaluation',v)}
   else if(b.k=='move'){words(b.hint,170,'hint');words(b.why,170,'why');const top=await an(b.fen,b.best.length+1);checked++;for(const m of b.best){if(!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m))bad('write moves as uci',m);if(!go(b.fen,m)){bad('illegal',m);continue}const v=top.find(x=>x.u==m)?.v??await val(b.fen,m);if(!near(top[0].v,v,40))bad('not near best',m,v,'best',top[0].u,top[0].v)}
    const o=top.find(x=>!b.best.includes(x.u));if(o&&top[0].v-o.v<50&&!(top[0].v>=10000&&o.v<10000))bad('another move is as good',o.u,o.v,'best',top[0].v)}
   else if(b.k=='choice'){words(b.why,170,'why');if(b.options?.length!=3||new Set(b.options).size!=3||!(b.answer>=0&&b.answer<3)){bad('options');continue}b.options.forEach(x=>words(x,90,'option'));
    const san=b.options.filter(x=>/^([KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?|O-O(-O)?)[+#]?$/.test(x));if(san.length==3)for(const x of san)if(!go(b.fen,x))bad('illegal option',x);
    if(b.options.every(x=>go(b.fen,x))){const best=(await an(b.fen))[0].v;checked++;const vs=[];for(const x of b.options)vs.push(await val(b.fen,x));if(!near(best,vs[b.answer],45))bad('answer weak',best,vs[b.answer]);vs.forEach((v,j)=>{if(j!=b.answer&&vs[b.answer]-v<60)bad('wrong option not worse',b.options[j],vs[b.answer],v)})}}
   else if(b.k=='line'){let f=b.fen;const own=b.moves.filter(m=>m.u).length;if(own<2||own>7)bad('learner moves',own);if(!b.moves[0].u||!b.moves.at(-1).u)bad('must start and end with u');
    let j=0;for(const m of b.moves){if(!!m.u!==(j++%2==0)){bad('u and r must alternate');break}const mv=m.u||m.r;const g=go(f,mv);if(!g){bad('illegal',mv,'at',f);break}if(!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(mv))bad('write moves as uci',mv);
     if(m.u){words(m.why,170,'why');const best=(await an(f))[0].v;checked++;const v=await val(f,mv);if(!near(best,v,60))bad('move is worse',mv,v,'best',best,f)}else{if(m.say)words(m.say,170,'say');else{const best=(await an(f))[0].v;const v=await val(f,mv);if(!near(best,v,120))bad('reply is a blunder and has no say',mv,v,'best',best,f)}}
     f=g.fen}}
   else bad('unknown kind')}}}
console.log(`${track} ${sh}: ${n} units in track, ${checked} engine checks, ${fails} failures`,JSON.stringify(count));sf.kill();process.exit(fails?1:0);
