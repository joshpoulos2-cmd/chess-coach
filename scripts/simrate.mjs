const PK=[120,120,90,90,60,60,45,45,40,40],kFor=n=>n<30?40:n<150?24:16,ex=(a,b)=>1/(1+10**((b-a)/400)),Q=Math.LN10/400;
const gl=(r,rd,o,s,ord,floor)=>{const g=1/Math.sqrt(1+3*Q*Q*ord*ord/Math.PI**2),e=1/(1+10**(-g*(r-o)/400)),p=1/(rd*rd)+Q*Q*g*g*e*(1-e);return[r+Q/p*g*(s-e),Math.max(floor,Math.sqrt(1/p))]};
const N=(s)=>s*Math.sqrt(-2*Math.log(Math.random()))*Math.cos(2*Math.PI*Math.random());
function run(kind,truth,start,checks,themeShare,boost,o={}){let r=start,rd=o.rd0??350;const out={};const last=Math.max(...checks);
 for(let i=0;i<last;i++){const place=i<10,th=!place&&Math.random()<themeShare;const tgt=r-(place?0:75);const listed=tgt+N(40),real=listed+N(70);
  const s=Math.random()<ex(truth+(th?boost:0),real)?1:0;
  if(kind==='now') r+= (place?PK[i]:kFor(i))*(s-ex(r,listed));
  else if(!th)[r,rd]=gl(r,rd,listed,s,70,o.floor??45);
  r=Math.max(100,r); if(checks.includes(i+1)) out[i+1]=[r,rd];}
 return out;}
const checks=[10,30,60,150,400];
for(const [name,k,share,boost] of [['now, no themed','now',0,0],['now, 40% themed +200','now',.4,200],['new, 40% themed +200','new',.4,200]]) for(const [t,s] of [[1000,1000],[1000,1300],[700,1000]]){
 const acc=Object.fromEntries(checks.map(c=>[c,[]]));for(let j=0;j<4000;j++){const o=run(k,t,s,checks,share,boost);for(const c of checks)acc[c].push(o[c]);}
 console.log(name.padEnd(22),`true ${t} start ${s}:`,checks.map(c=>{const v=acc[c].map(x=>x[0]),m=v.reduce((a,b)=>a+b)/v.length,sd=Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/v.length),cov=acc[c].filter(x=>Math.abs(x[0]-t)<=2*x[1]).length/v.length;return `n${c} bias ${(m-t).toFixed(0)} sd ${sd.toFixed(0)}${k==='new'?` 2rd=${(2*acc[c].reduce((a,x)=>a+x[1],0)/v.length).toFixed(0)} cover ${(cov*100).toFixed(0)}%`:''}`}).join(' | '));}
