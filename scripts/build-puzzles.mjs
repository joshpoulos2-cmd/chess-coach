// Streams the CC0 Lichess puzzle DB and keeps a balanced, high-quality subset.
import { Decompress } from 'fzstd'; import fs from 'fs';
const THEMES=['mateIn1','mateIn2','mateIn3','backRankMate','smotheredMate','fork','pin','skewer','hangingPiece','discoveredAttack','doubleCheck','deflection','attraction','trappedPiece','removeTheDefender','capturingDefender','interference','clearance','intermezzo','quietMove','defensiveMove','sacrifice','promotion','advancedPawn','xRayAttack','zugzwang','kingsideAttack','exposedKing','pawnEndgame','rookEndgame','queenEndgame','bishopEndgame','knightEndgame','endgame','middlegame','opening'];
const TI=new Set(THEMES); const bands=new Map(); let n=0,kept=0;
const res=await fetch('https://database.lichess.org/lichess_db_puzzle.csv.zst'); if(!res.ok) throw new Error(res.status);
const td=new TextDecoder(); let buf='';
const h=s=>{let x=2166136261;for(const c of s){x^=c.charCodeAt(0);x=Math.imul(x,16777619)}return x>>>0};
function line(l){ const f=l.split(','); if(f[0]==='PuzzleId')return; n++;
 const r=+f[3]; if(!(+f[4]<=90&&+f[5]>=90&&+f[6]>=1000))return;
 const th=f[7].split(' ').filter(t=>TI.has(t)); if(!th.length)return;
 const b=Math.max(400,Math.min(2700,Math.floor(r/100)*100)); let B=bands.get(b); if(!B)bands.set(b,B=new Map());
 const p={k:h(f[0]),d:[f[0],f[1],f[2],r,th.join(' ')]}; kept++;
 for(const t of th){ let a=B.get(t); if(!a)B.set(t,a=[]); if(a.length<220)a.push(p); else {let m=0;for(let i=1;i<a.length;i++)if(a[i].k>a[m].k)m=i; if(p.k<a[m].k)a[m]=p;} } }
const dz=new Decompress((c)=>{buf+=td.decode(c,{stream:true});const ls=buf.split('\n');buf=ls.pop();for(const l of ls)line(l)});
const rd=res.body.getReader(); for(;;){const{done,value}=await rd.read(); if(done){dz.push(new Uint8Array(0),true);break} dz.push(value)}
if(buf)line(buf);
fs.mkdirSync('public/data/puzzles',{recursive:true}); const index={themes:THEMES,bands:[]}; let total=0;
for(const [b,B] of [...bands].sort((x,y)=>x[0]-y[0])){ const out=new Map(); const q=THEMES.map(t=>(B.get(t)||[]).sort((x,y)=>x.k-y.k));
 for(let i=0;i<220&&out.size<1500;i++)for(const a of q)if(a[i]&&out.size<1500)out.set(a[i].d[0],a[i].d);
 const arr=[...out.values()].map(d=>[d[0],d[1],d[2],d[3],d[4].split(' ').map(t=>THEMES.indexOf(t))]);
 fs.writeFileSync(`public/data/puzzles/${b}.json`,JSON.stringify(arr)); index.bands.push([b,arr.length]); total+=arr.length; }
fs.writeFileSync('public/data/puzzles/index.json',JSON.stringify(index)); console.log({n,kept,total,bands:index.bands.join(' ')});
