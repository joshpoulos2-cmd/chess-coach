import re,json,sys
STOP=set("believers believe believed say says said legend legends has have had story goes witnesses witness reported report reports some researchers researcher insist insists claim claims claimed theorists theorist according people many that this which with from their there they were what when where would could about after before other because while those these into over under also been being than then them only more most such very like even still just first second third often later around against between during without within through another".split())
def words(s):return re.findall(r"[A-Za-zÀ-ÿ'’\-]+|\d[\d,\.]*",s)
def stem(w):
    w=w.lower().strip("'’-.,")
    for suf in ("ing","ed","es","s","ly","'s"):
        if w.endswith(suf) and len(w)-len(suf)>=4:return w[:-len(suf)]
    return w
def check(claim,src):
    srcl=src.lower();sw={stem(w) for w in words(src)}
    bad=[]
    ws=words(claim)
    for i,w in enumerate(ws):
        wl=w.lower().strip("'’-.,")
        if re.match(r"\d",w):
            if w.strip('.,') not in src:bad.append(w)
        elif w[0].isupper() and i>0 and wl not in STOP and len(wl)>2:
            if wl not in srcl:bad.append(w)
    nov=[w for w in ws if len(w)>=5 and not w[0].isdigit() and stem(w) not in sw and w.lower() not in STOP]
    ratio=len(nov)/max(1,len([w for w in ws if len(w)>=5]))
    return bad,ratio,nov
