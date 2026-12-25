import re,json,gzip,sys,glob,random,collections
from ext import MARK,JUNK,sentences,clean,tokens,BADSTART
from gate import KIND_BAD
TOPICS=[('ufo',r"\bUFOs?\b|flying saucer|flying disc|unidentified flying|alien abduction|extraterrestrial|Roswell|Area 51|ufolog|\baliens?\b"),
('cryptid',r"cryptid|cryptozoolog|lake monster|sea serpent|Bigfoot|Sasquatch|\bYeti\b|Mothman|wild ?man|sea monster|undiscovered (?:species|animal)|legendary (?:creature|animal)|\bmonster\b|big cat|phantom cat"),
('ghosts',r"\bghosts?\b|haunt|poltergeist|apparition|spectre|spectral|phantom|spirit"),
('societies',r"secret societ|Freemason|Rosicrucian|Skull and Bones|brotherhood|Knights Templar|Priory of Sion|Hellfire|\bcult\b|fraternity"),
('disappearances',r"disappear|vanish|went missing|missing|ghost ship|abandoned ship|lost at sea|never (?:seen|heard) (?:from )?again|unexplained death|mysterious death"),
('hoax',r"hoax|forger|forgery|fraud|fabricat|prank|fake[ds]?\b|spoof|swindle|imposter|impostor"),
('legend',r"legend|\bmyths?\b|folklore|folktale|folk tale|tradition holds|urban"),
('coverup',r"cover-?up|classified|declassified|conspiracy|secret (?:project|programme|program|experiment|base|test)"),
('assassination',r"assassinat|killing of|murder of|death of"),
('ancient',r"pseudoarchaeolog|pseudohistor|ancient astronaut|lost (?:city|continent|civili[sz]ation)|Atlantis|pyramid|megalith|artefact|artifact|undeciphered|manuscript|ancient|ruins|archaeolog"),
('space',r"moon landing|Apollo|\bMars\b|Planet X|Nibiru|\bmoon\b|space|comet|asteroid|Tunguska|meteor"),
('technology',r"HAARP|Tesla|free energy|Philadelphia Experiment|Montauk|chemtrail|mind control|time travel|perpetual motion|death ray|experiment|weather control"),
('money',r"treasure|\bgold\b|hoard|buried|bullion|jewels|loot"),
('end-times',r"prophec|apocalyp|doomsday|end of the world|2012 phenomenon|predicted"),
('media',r"faked (?:his|her|their|own) death|is dead|alive|Paul is|Mandela effect|Elvis|Tupac|curse of|cursed|film|television"),
('spies',r"\bCIA\b|\bKGB\b|\bMI[56]\b|espionage|spy|spies|operation|agents?"),]
TOP=[(n,re.compile(p,re.I)) for n,p in TOPICS]
HARD=re.compile(r"\b(?:Jews?|Jewish|Judaism|Zionis\w*|Israel\w*|Muslims?|Islam\w*|Arabs?|Christian\w*|Catholic\w*|Protestant\w*|Church(?:es)?|Pope|Vatican|Mormon\w*|Hindu\w*|Buddhis\w*|Sikh\w*|Bible|Biblical|Quran|Koran|Allah|Jesus|Christ|Satan\w*|demon\w*|devil\w*|God|gods|religio\w*|monk|monks|priest\w*|bishop|saint|sacred|holy|heretic\w*|cult|crusade\w*|Nazi\w*|Hitler|Holocaust|genocide|concentration camp|massacre\w*|war crime\w*|ethnic|racis\w*|slave\w*|slur|bank|banks|banker\w*|banking|Rothschild|Federal Reserve|Wall Street|elites?|globalis\w*|bloodlines?|New World Order|Illuminati|Bilderberg|Trilateral|oligarch\w*|billionaire\w*|vaccin\w*|disease\w*|illness\w*|cancer|virus\w*|pandemic|epidemic|plague|AIDS|HIV|COVID|cure[sd]?|medicin\w*|drugs?|poison\w*|toxic|fluorid\w*|chemtrail\w*|diet|health|therapy|doctor|disorder|syndrome|suicid\w*|rape[sd]?|sexual\w*|sex|abus\w*|pedophil\w*|child|children|kidnap\w*|traffick\w*|prostitut\w*|nude|naked|9/11|September 11|shooting|shooter|terroris\w*|bomb\w*|Sandy Hook|Columbine|Charlie Hebdo|Oklahoma City|Trump|Biden|Obama|Clinton|Bush|Putin|Hitler|Stalin|Epstein|Gates|Soros|Musk|Zuckerberg|Bezos|Rockefeller)\b",re.I)
GOV=re.compile(r"\b(?:government\w*|president\w*|minister\w*|senator\w*|congress\w*|parliament\w*|election\w*|politic\w*|FBI|NSA|CIA|KGB|Pentagon|White House|Air Force|military|army|navy|police|court|trial|convicted|charged|arrested|lawsuit|sued|company|corporation|Ltd|Inc\b)\b",re.I)
LIVEPERSON=re.compile(r"\b(?:suspect\w*|charged|convicted|arrested|trial|sentenced|alleged killer|detective|police|investigators? (?:believe|say)|DNA|prosecut\w*)\b",re.I)
def subject_phrase(a):
    lead=a['x'].split('\n')[0]
    m=re.match(r"^(?:\"|“)?((?:The |A |An )?[^,.;()]{2,70}?)(?:\s*\([^)]*\))?(?:,[^,]{0,80},)?\s+(?:is|was|are|were|refers|has been|have been|describes|comprises|consists)\b",lead)
    subj=m.group(1).strip() if m else re.sub(r"\s*\(.*?\)","",a['t'])
    if len(subj)>60 or re.search(r"\b(?:he|she|his|her)\b",subj,re.I):subj=re.sub(r"\s*\(.*?\)","",a['t'])
    return subj
def lc_first(s):
    if s.startswith('The '):return 't'+s[1:]
    if s.startswith(('A ','An ')):return s[0].lower()+s[1:]
    return s
def topic_of(a):
    lead=a['x'].split('\n')[0][:700]+' '+a['t']
    hits=[]
    for n,rx in TOP:
        c=len(rx.findall(lead))
        if c:hits.append((c,n))
    return [n for c,n in sorted(hits,reverse=True)]
def standalone(s,subj,t,prevhas):
    toks=[w.lower() for w in tokens(t)][:3]
    sl=s.lower()
    if any(w in sl for w in toks) and toks:return s
    m=re.match(r"^(It|They|This|These)\b(?! is (?:not|unlikely))",s)
    if m and prevhas:
        pron=m.group(1)
        sub=lc_first(subj) if True else subj
        sub=sub[0].upper()+sub[1:]
        plural=pron in('They','These')
        return sub+s[len(pron):]
    return None
def process(a):
    t=a['t']
    if KIND_BAD.search(a['x'].split('\n')[0][:300]):return []
    tp=topic_of(a)
    if not tp:return []
    x=re.split(r"\n==\s*(?:See also|References|External links|Further reading|Notes|Bibliography|Sources|Citations|In popular culture|In fiction|In media|Cultural impact|Legacy|Popular culture|In literature|In film|In music|In games|In video games)\s*==",a['x'])[0]
    subj=subject_phrase(a)
    paras=[p for p in re.split(r"\n+",x) if len(p)>80 and not p.startswith('=')]
    toks=[w.lower() for w in tokens(t)][:3]
    out=[]
    for pi,p in enumerate(paras):
        prev=''
        for s in sentences(p):
            cur=s
            ok=60<=len(s)<=420 and not JUNK.search(s) and MARK.search(s)
            if ok:
                s2=clean(s)
                if BADSTART.match(s2) and not re.match(r"^(It|They|This|These)\b",s2):ok=False
                else:
                    prevhas=bool(toks) and any(w in prev.lower() for w in toks) or pi==0
                    s3=standalone(s2,subj,t,prevhas)
                    if s3 and s3.endswith(('.','"','”')):
                        out.append({'t':t,'s':s3,'par':pi,'topics':tp,'len':len(a['x'])})
            prev=cur
    return out
if __name__=='__main__':
    files=sorted(glob.glob('art/*.jsonl.gz'))
    n=0;kept=[];st=collections.Counter()
    for f in files:
        for l in gzip.open(f,'rt'):
            a=json.loads(l);n+=1
            for c in process(a):kept.append(c)
    print(n,len(kept))
    random.seed(5)
    for c in random.sample(kept,min(60,len(kept))):print(c['topics'][:2],'|',c['t'],'|',c['s'][:300])
