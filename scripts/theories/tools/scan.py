import sys,re,json,os,subprocess,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from pq import *
BASE='https://huggingface.co/datasets/wikimedia/wikipedia/resolve/main/20231101.en/train-%05d-of-00041.parquet'
OUT='scanout'
os.makedirs(OUT,exist_ok=True)
STRONG=re.compile(r"conspiracy theor|conspiracist|cryptid|cryptozoolog|urban legend|\bhoax|\bufos?\b|flying saucer|alien abduction|unidentified flying|secret societ|pseudohistor|pseudoarchaeolog|cover-?up|false.flag|ghost ship|undeciphered|mythical island|phantom island|lost treasure|buried treasure|disappear(?:ed|ance) (?:mysteriously|without)|unsolved|extraterrestrial|bermuda triangle|\bcurse[sd]?\b|prophec|crop circle|paranormal|\bhaunted|bigfoot|sasquatch|loch ness|nostradamus|illuminati|\bmoon landing|\bfaked (?:his|her|their) (?:own )?death|lost city|lost colony|mystery of|never (?:been )?(?:found|recovered|solved)|\bmysterious",re.I)
WEAK=re.compile(r"\blegend|folklore|rumou?r|allegedly|alleged|believers|proponents|supporters of the|claim(?:s|ed) that|purportedly|reportedly|supposedly|unexplained|myth\b|apocryph|speculat|suspicio|theor(?:y|ies)",re.I)
def fetch(U,m):
    s=m.get(11,m[9]);n=m[7]
    for a in range(5):
        r=subprocess.run(['curl','-sL','--retry','3','-r',f'{s}-{s+n-1}',U],capture_output=True)
        if len(r.stdout)==n:return r.stdout
        time.sleep(5*(a+1))
    raise Exception('fetch fail')
def main(shards):
    for sh in shards:
        outp=f'{OUT}/{sh:02d}.jsonl'
        if os.path.exists(outp):continue
        U=BASE%sh
        r=subprocess.run(['curl','-sL','-r','-400','-i',U],capture_output=True)
        # footer size
        tail=subprocess.run(['curl','-sL','-r','-8',U],capture_output=True).stdout
        fl=struct.unpack('<I',tail[:4])[0]
        fb=subprocess.run(['curl','-sL','-r',f'-{fl+8}',U],capture_output=True).stdout
        f=footer(fb)
        kept=0;tot=0;t0=time.time()
        tmp=outp+'.part'
        with open(tmp,'w') as o:
            for gi,rg in enumerate(f[4]):
                cols=rg[1];tm=cols[2][3];xm=cols[3][3]
                titles=read_chunk(fetch(U,tm),tm[4],rg[3])
                texts=read_chunk(fetch(U,xm),xm[4],rg[3])
                for t,x in zip(titles,texts):
                    tot+=1
                    x=x.decode('utf8','replace');t=t.decode('utf8','replace')
                    if len(x)<400:continue
                    lead=x[:1500]
                    s_all=len(STRONG.findall(x));s_lead=len(STRONG.findall(lead))
                    w=len(WEAK.findall(x))
                    score=min(s_lead,3)*4+min(s_all,12)*1.5+min(w,15)*0.3
                    if score>=6 and (s_all>=2):
                        kept+=1
                        o.write(json.dumps({'t':t,'s':round(score,1),'x':x[:24000]})+'\n')
                if gi%20==0:print(sh,gi,len(f[4]),tot,kept,int(time.time()-t0),flush=True)
        os.rename(tmp,outp)
if __name__=='__main__':
    main([int(a) for a in sys.argv[1:]])
