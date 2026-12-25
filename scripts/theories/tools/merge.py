import json,glob,sys,os,re,collections
sys.path.insert(0,'.')
from ground import check
POOL='../theorypool/data-src/theories/pool.jsonl'
rows=[];flag=[]
for inf in sorted(glob.glob('ext_in/*.json')):
    name=os.path.basename(inf)[:-5]
    outf=f'ext_out/{name}.jsonl'
    if not os.path.exists(outf):continue
    src={o['id']:o for o in json.load(open(inf))}
    for l in open(outf):
        l=l.strip()
        if not l:continue
        try:r=json.loads(l)
        except Exception:continue
        s=src.get(r.get('id'))
        if not s:continue
        b,ratio,nov=check(r['text'],s['subject']+'\n'+s['extract'])
        e={'text':r['text'].strip(),'topic':r['topic'],'page':re.sub(r"\s*\(.*?\)","",s['subject']),'batch':name,'src':s['subject']}
        if len([x for x in b if x not in ('UFO','France')])>1 or ratio>0.45:flag.append((e,b,ratio));continue
        rows.append(e)
print(len(rows),'flagged',len(flag))
for e,b,r in flag:print('F',e['src'],b,round(r,2),e['text'][:140])
json.dump(rows,open('merged.json','w'),ensure_ascii=False)
