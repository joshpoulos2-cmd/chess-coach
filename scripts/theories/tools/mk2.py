import re,json,gzip,glob,sys,os,time,urllib.request
from ext import MARK,JUNK,sentences,clean
from gate2 import gate
from build1 import HARD,topic_of,subject_phrase
NEG=re.compile(r"Treasurer|Legendre|Legendrian|\bpseudo(?!-?(?:science|history|archaeolog))|Taito|Hospital|Museum|Association|Legends? (?:of|Cup|Ball|Tour|Golf|City)|Mystery Plays|shark|Ghost Recon|Phantom (?:Records|Canyon|Menace)|Knights|National Treasure|Treasure Coast|Treasure Valley|Treasure Hunt|ghost bike|ghost leg|ghost word|ghost runner|Holy Ghost|Sisters of|disambiguation|\bplant\b|syndrome|disease|therapy|hypersensitivity|Creationism|medicine|Conspiracy theory$",re.I)
PROMPT="""You prepare entries for a trivia app about conspiracy theories, legends and unexplained mysteries.
Below is the opening of an article and numbered sentences from it. Pick the sentences (at most {k}) that tell what believers, witnesses, legend, rumour or theorists say happened or is the case about the subject, with a striking detail. Skip sentences about reviews, books or films, law cases, politics, living people accused of anything, religion, health, money systems, or any race or religion, and sentences that only give dates, places or biography.
For each pick, write the sentence again so that it stands alone: name the subject instead of "it" or "they", cut words like "also" or "however", and keep every detail, number and hedge word ("said to", "alleged", "claimed", "according to legend") exactly as in the original. Add nothing. Under 300 characters, no em dashes.
Answer with JSON only: [{{"n": 3, "text": "..."}}] or [] if nothing fits.

Subject: {t}
Opening: {lead}
Sentences:
{lines}
"""
def prep(a,maxs=14):
    x=re.split(r"\n==\s*(?:See also|References|External links|Further reading|Notes|Bibliography|Sources|Citations|In popular culture|In fiction|In media|Cultural impact|Legacy|Popular culture|In literature|In film|In music|In games|In video games|Reception|Criticism)\s*==",a['x'])[0]
    paras=[p for p in x.split('\n') if p and not p.startswith('=')]
    lead=paras[0][:600] if paras else ''
    ss=[]
    for p in paras:
        for s in sentences(p):
            if 50<=len(s)<=420 and MARK.search(s) and not JUNK.search(s) and not HARD.search(s):ss.append(clean(s))
    seen=set();out=[]
    for s in ss:
        if s in seen or s in lead:continue
        seen.add(s);out.append(s)
    return lead,out[:maxs]
def llm(prompt,model='qwen3:14b'):
    body=json.dumps({"model":model,"prompt":prompt,"stream":False,"think":False,"keep_alive":"10m","options":{"temperature":0.1,"num_predict":900}}).encode()
    req=urllib.request.Request("http://localhost:11434/api/generate",data=body,headers={"Content-Type":"application/json"})
    return json.load(urllib.request.urlopen(req,timeout=900))["response"]
def good_article(a):
    t=a['t']
    if NEG.search(t) or HARD.search(t) or not gate(a):return False
    return True
def run(files,out):
    done=set()
    if os.path.exists(out):
        for l in open(out):done.add(json.loads(l)['t'])
    o=open(out,'a')
    for f in files:
        for l in gzip.open(f,'rt'):
            a=json.loads(l)
            if a['t'] in done or not good_article(a):continue
            lead,ss=prep(a)
            if not ss:continue
            k=min(4,max(1,len(ss)//2+1))
            lines='\n'.join(f'{i+1}. {s}' for i,s in enumerate(ss))
            t0=time.time()
            try:r=llm(PROMPT.format(k=k,t=re.sub(r"\s*\(.*?\)","",a['t']),lead=lead,lines=lines))
            except Exception as e:
                print('err',a['t'],e,flush=True);time.sleep(20);continue
            o.write(json.dumps({'t':a['t'],'topics':topic_of(a),'len':len(a['x']),'lead':lead,'ss':ss,'raw':r})+'\n');o.flush()
            print(a['t'],len(ss),round(time.time()-t0,1),flush=True)
if __name__=='__main__':
    out=sys.argv[1];files=sorted(glob.glob('art/*.jsonl.gz'))
    sel=[f for f in files if int(os.path.basename(f)[:2]) in set(map(int,sys.argv[2].split(',')))]
    run(sel,out)
