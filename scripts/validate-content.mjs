import {Chess} from 'chess.js'; import {spawn} from 'child_process'; import fs from 'fs';
import {pathToFileURL} from 'url';
// OPENINGS=file or LESSONS=file checks another content file instead.
const load=async(e,d)=>process.env.OPENINGS||process.env.LESSONS?(process.env[e]?(await import(pathToFileURL(process.env[e]).href)).default:[]):(await import(d)).default;
const O=await load('OPENINGS','../content/openings.mjs'), L=await load('LESSONS','../content/lessons.mjs');
const [shard,of]=(process.argv[2]||'0/1').split('/').map(Number);let job=0;const ONLY=process.argv[3]?.split(',');const mineJob=()=>job++%of===shard;
const sf=spawn('node',['node_modules/stockfish/bin/stockfish-19-lite-single.js']); let cb,buf='',last;
sf.stdout.on('data',d=>{buf+=d;const x=buf.split('\n');buf=x.pop();for(const l of x){if(l.includes(' score '))last=l;if(l.startsWith('bestmove'))cb(l.split(' ')[1].trim())}});
const ev=(fen,d=16)=>new Promise(r=>{last='';cb=b=>{const m=last.match(/score (cp|mate) (-?\d+)/);let v=m?(m[1]=='cp'?+m[2]:(+m[2]>0?10000:-10000)):0;r({b,v,mate:m?.[1]=='mate'?+m[2]:null})};sf.stdin.write(`position fen ${fen}\ngo depth ${d}\n`)});
for(const o of O)for(const l of o.lines){if(ONLY&&!ONLY.includes(o.id))continue;if(!mineJob())continue;const c=new Chess();const t=l.pgn.match(/\{[^}]*\}|\S+/g);let prev=0;let i=0;
 for(const x of t){if(x[0]=='{')continue;try{c.move(x)}catch{console.log('ILLEGAL',o.id,l.name,x,c.fen());break}i++;const e=await ev(c.fen(),15);const w=c.turn()=='w'?e.v:-e.v;const mover=c.turn()=='b'?1:-1;const drop=(prev-w)*mover; const mine=(o.side=='white')==(mover==1); if(drop>(mine?55:120))console.log(mine?'WEAK':'opp-err',o.id,'|',l.name,'|',i,x,prev,'->',w);prev=w}
 console.log('end',o.id,'|',l.name,'| plies',i,'eval',prev)}
for(const l of L)l.steps.forEach((s,i)=>{if(s.fen)try{new Chess(s.fen)}catch(e){console.log('BADFEN',l.id,i,e.message)}});
for(const l of L)for(const [i,s] of l.steps.entries()){if(ONLY&&!ONLY.includes(l.id))continue;if(!s.fen||s.k=='say'||!mineJob())continue;const e=await ev(s.fen,20);if(s.k=='play')console.log('play',l.id,i,s.goal,e.v,e.mate);
 if(s.k=='move'){for(const m of s.best){const c=new Chess(s.fen);try{c.move({from:m.slice(0,2),to:m.slice(2,4)})}catch{console.log('ILLEGAL',l.id,i,m);continue}const a=c.isCheckmate()?10000:-(await ev(c.fen(),18)).v;console.log('move',l.id,i,m,'best',e.b,e.v,'this',a,c.isCheckmate()?'MATE':'')}}}
sf.kill();
