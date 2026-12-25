import re,json,gzip,sys,glob,random
MARK=re.compile(r"\b(?:claim(?:s|ed|ing)? that|claimed|believ(?:e|es|ed|ers|ing) that|alleg(?:e|es|ed|edly)|theor(?:y|ists|ies) (?:holds|that|suggests|states|proposes|posits|claims)|according to (?:legend|folklore|tradition|local|some|believers|proponents|conspiracy|one|various|many|popular|rumou?rs?|the legend|the theory|a theory|a story|a rumou?r|an? (?:old|local|urban|popular))|(?:is|was|were|are) said to|legend (?:says|has it|holds|tells|states)|rumou?rs?|supposedly|purportedly|speculat|(?:some|many|certain|several) (?:people|researchers|historians|authors|writers|theorists|believers|observers|ufologists|investigators|commentators|critics) (?:believe|claim|argue|suggest|think|have)|proponents|conspiracy theor|conspiracists|ufologists|maintain(?:s|ed)? that|insist(?:s|ed)? that|(?:it|this) (?:is|was) (?:believed|thought|rumou?red|said|claimed|alleged)|have (?:suggested|speculated|claimed|argued) that|has (?:been )?(?:suggested|claimed|alleged) that|(?:is|was|are) (?:widely |popularly |commonly )?(?:believed|thought) (?:to|that))",re.I)
STRONGART=re.compile(r"conspiracy theor|conspiracist|hoax|urban legend|cryptid|ufolog|\bufo|flying saucer|cover-?up|false.flag|pseudohistor|pseudoarchaeolog|secret societ|folklore|legend|myth|paranormal|haunt|ghost|supernatural|curse|mysterious|unsolved|unexplained|disappear",re.I)
BADSTART=re.compile(r"^(?:It|They|He|She|This|These|Those|His|Her|Its|Their|Such|However|Also|Another|Additionally|Moreover|Furthermore|But|And|Both|Others|Some|Many|One|Although|While|Thus|Therefore|In (?:addition|response|particular|contrast|fact)|Then|Later|After|There|That|We|You|I|As a result|Since|Because|Despite|Nevertheless|Meanwhile|Instead|For (?:example|instance)|On (?:the other|this|that)|The (?:former|latter|latter|following|same|other|first|second|third|two|three|book|film|article|author|report|story|theory|claim|rumou?r|legend|incident|event|case|man|woman|group|company|show|series|episode|song|album|band)\b)",re.I)
JUNK=re.compile(r"\[\d+\]|\bcite\b|\{\{|\}\}|\||==|http|\bwww\.|\(\s*\)|;\s*;|Retrieved|ISBN|\bp\.\s*\d|\bpp\.|\bvol\.|\bcf\.|\bibid|\bet al\b")
SENT=re.compile(r"(?<=[.!?])\s+(?=[A-Z\"“'‘(])")
ABBR=re.compile(r"\b(?:Mr|Mrs|Ms|Dr|St|Jr|Sr|Prof|Rev|Gen|Col|Lt|Capt|Sgt|Maj|Gov|Sen|Rep|vs|No|Mt|Ft|U\.S|U\.K|a\.m|p\.m|c|ca|approx|Inc|Ltd|Co)\.$")
def sentences(par):
    parts=SENT.split(par);out=[];cur=''
    for p in parts:
        cur=(cur+' '+p).strip() if cur else p
        if ABBR.search(cur) or re.search(r"\b[A-Z]\.$",cur) :continue
        out.append(cur);cur=''
    if cur:out.append(cur)
    return out
def clean(s):
    s=re.sub(r"\s*\([^()]*\)",lambda m:'' if re.search(r"\d{3,4}|born|died|\bc\.|pronounced|;",m.group(0)) and len(m.group(0))<60 else m.group(0),s)
    s=re.sub(r"\s+"," ",s).strip()
    return s
def tokens(t):
    t=re.sub(r"\s*\(.*?\)","",t)
    return [w for w in re.findall(r"[A-Za-z0-9’']+",t) if len(w)>3 or w.isupper()]
def candidates(a):
    t=a['t'];x=a['x']
    # cut sections that are noise
    x=re.split(r"\n==\s*(?:See also|References|External links|Further reading|Notes|Bibliography|Sources|Citations|In popular culture|In fiction|In media|Cultural impact|Legacy|Popular culture)\s*==",x)[0]
    strong=len(STRONGART.findall(x))
    paras=[p for p in re.split(r"\n+",x) if len(p)>80 and not p.startswith('=')]
    toks=[w.lower() for w in tokens(t)]
    out=[]
    for pi,p in enumerate(paras):
        for s in sentences(p):
            if not (60<=len(s)<=420):continue
            if JUNK.search(s):continue
            if not MARK.search(s):continue
            s=clean(s)
            if BADSTART.match(s):continue
            if not s.endswith(('.','"','”')):continue
            has_title=any(w in s.lower() for w in toks) if toks else False
            out.append({'t':t,'s':s,'ti':has_title,'strong':strong,'par':pi})
    return out,strong
if __name__=='__main__':
    arts=[json.loads(l) for f in sys.argv[1:] for l in gzip.open(f,'rt')]
    allc=[];ns=0
    for a in arts:
        c,st=candidates(a)
        if st>=3:allc+=c
    print(len(arts),len(allc),sum(c['ti'] for c in allc))
    random.seed(3)
    for c in random.sample(allc,40):print(c['ti'],'|',c['t'],'|',c['s'])
