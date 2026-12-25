import {Chess} from 'chess.js'; import fs from 'fs';
const d='public/data/puzzles/',ix=JSON.parse(fs.readFileSync(d+'index.json'));const ids=new Set(),tc={};let n=0,bad=0,dup=0;
for(const [b,c] of ix.bands){const a=JSON.parse(fs.readFileSync(`${d}${b}.json`));if(a.length!==c)console.log('count mismatch',b);
 for(const [id,fen,mv,r,t] of a){n++;if(ids.has(id))dup++;ids.add(id);t.forEach(i=>tc[ix.themes[i]]=(tc[ix.themes[i]]||0)+1);
  try{const g=new Chess(fen);const m=mv.split(' ');if(m.length%2)throw 'odd';for(const u of m)g.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});if(t.some(i=>ix.themes[i].startsWith('mateIn'))&&!g.isCheckmate())throw 'not mate'}catch(e){bad++;if(bad<5)console.log(id,String(e))}}}
console.log({n,bad,dup,tc,empty:ix.themes.filter(t=>!tc[t])});
