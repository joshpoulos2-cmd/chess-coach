import json,re,glob,gzip,subprocess,collections
subprocess.run(['python3','merge.py'],capture_output=True)
rows=json.load(open('merged.json'))
drops=[l.strip() for l in open('drops.txt') if l.strip()]
fl=json.load(open('to_read.json'))
fixed={fl[i]['text'] for i in [24,32,47,49,54,61,62,64,65,96,100,101,102,106,107,108,119,125,127,52,53,89,16,15,14]}
def cw(s):return {w for w in re.findall(r"[a-z]{5,}",s.lower())}
keep=[];sets=[];st=collections.Counter()
for e in rows:
    t=e['text']
    if t in fixed or any(d in t for d in drops):st['read-dropped']+=1;continue
    c=cw(t)
    if any(len(c&c2)/max(1,min(len(c),len(c2)))>0.7 for c2 in sets):st['duplicate']+=1;continue
    sets.append(c);keep.append(e)
L={}
for f in glob.glob('art/*.jsonl.gz'):
    for l in gzip.open(f,'rt'):
        a=json.loads(l);L[re.sub(r"\s*\(.*?\)","",a['t'])]=len(a['x'])
GOV=re.compile(r"\b(?:government\w*|president\w*|minister\w*|senator\w*|congress\w*|politic\w*|FBI|NSA|CIA|KGB|Pentagon|White House|Air Force|military|army|navy|police|court|convicted|charged|arrested|sued|company|corporation|murder\w*|killed|wife|husband)\b",re.I)
with open('../theorypool/data-src/theories/pool.jsonl','w') as o:
    for e in keep:
        r=min(L.get(e['page'],5000)/20000,3)+(1 if re.search(r"\d{3,4}",e['text']) else 0)+(0.7 if e['topic'] in('ufo','coverup','ancient','space','technology','societies','disappearances','hoax','spies') else 0)
        o.write(json.dumps({'text':e['text'],'topic':e['topic'],'page':e['page'],'rank':round(r,2)},ensure_ascii=False)+'\n')
print(len(rows),len(keep),dict(st))
json.dump([e for e in keep if GOV.search(e['text']) and e['batch']=='b6'],open('to_read6.json','w'),ensure_ascii=False)
