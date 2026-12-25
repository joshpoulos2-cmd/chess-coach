import re,json,gzip,glob,sys,collections
from ext import MARK,JUNK,sentences,clean
from gate2 import gate
from build1 import HARD,topic_of
from mk2 import NEG
SEC=re.compile(r"theor|explan|hypothes|specul|claim|legend|folklore|alleged|conspir|origin|sighting|report|mystery|alternative|belief|disappear|investigat|cause|aftermath|fate|search|evidence|story|account|description|appearance|history|background|events?|incident",re.I)
CUT=re.compile(r"\n==\s*(?:See also|References|External links|Further reading|Notes|Bibliography|Sources|Citations|In popular culture|In fiction|In media|Cultural impact|Legacy|Popular culture|In literature|In film|In music|In games|In video games|Reception|Criticism)\s*==")
def secs(x):
    x=CUT.split(x)[0]
    parts=re.split(r"\n(=+)\s*([^=\n]+?)\s*=+\s*\n",x)
    lead=parts[0];out=[('',lead)]
    for i in range(1,len(parts),3):
        out.append((parts[i+1],parts[i+2]))
    return out
def extract(a,total=2600):
    ss=secs(a['x'])
    lead=ss[0][1].strip().split('\n')[0][:650]
    body=[]
    for h,tx in ss[1:]:
        if SEC.search(h):
            paras=[re.sub(r"\s+"," ",p).strip() for p in tx.split('\n') if len(p)>60]
            body.append((h,paras))
    marks=[]
    for p in a['x'].split('\n'):
        for s in sentences(p):
            if 50<=len(s)<=350 and MARK.search(s) and not JUNK.search(s) and not HARD.search(s):marks.append(clean(s))
    out=lead
    # section paragraphs, first paragraph of each relevant section
    for h,paras in body[:8]:
        if paras:
            seg=paras[0][:420]
            if len(out)+len(seg)+len(h)+6>total*0.7:break
            out+=f"\n[{h}] {seg}"
    seen=set()
    for s in marks:
        if s in out or s in seen:continue
        seen.add(s)
        if len(out)+len(s)+4>total:break
        out+=f"\n- {s}"
    return out,len(marks)
def score(a):
    n=len(MARK.findall(a['x']));L=len(a['x'])
    return min(L,50000)/5000+min(n,40)*0.4
if __name__=='__main__':
    rows=[]
    for f in sorted(glob.glob('art/*.jsonl.gz')):
        for l in gzip.open(f,'rt'):
            a=json.loads(l)
            if NEG.search(a['t']) or HARD.search(a['t']) or not gate(a):continue
            rows.append((score(a),a['t'],len(a['x'])))
    rows.sort(reverse=True)
    print(len(rows));print([r[1] for r in rows[:300]])
