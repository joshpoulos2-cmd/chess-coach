import re,json,gzip,sys
from ext import *
KIND_BAD=re.compile(r"^[^.]{0,200}?\b(?:is|was|are|were) (?:an?|the) (?:[\w\-’' ,]{0,80}?)\b(?:film|movie|album|song|single|EP|novel|book|series|episode|video game|game|band|group of musicians|company|footballer|player|politician|actor|actress|singer|rapper|musician|painter|poet|village|town|district|municipality|commune|constituency|species|genus|journal|magazine|newspaper|album|soundtrack|opera|musical|comic|manga|anime|character|fictional|racing driver|cricketer|baseball|basketball|hockey|school|university|college|church|station|railway|airline|software|website|programme|program|television|TV|sitcom|show|ballet|play|band)\b",re.I)
LEADGOOD=re.compile(r"conspiracy|hoax|legend|myth|folklore|cryptid|ghost|haunt|ufo|unidentified|disappear|curse|mystery|mysterious|unsolved|unexplained|secret societ|prophec|treasure|lost |phantom|pseudo|paranormal|supernatural|alien|extraterrestrial|urban|cover-?up|fringe|apparition|sighting|monster|creature|vanish|undeciphered|manuscript|assassinat|killing|death of",re.I)
def gate(a):
    x=a['x'];lead=x.split('\n')[0][:900]
    first=re.split(r"(?<=[.!?])\s",lead)[0]
    if KIND_BAD.search(first):return False,'kind'
    if not LEADGOOD.search(lead+' '+a['t']):return False,'leadnot'
    return True,''
if __name__=='__main__':
    arts=[json.loads(l) for f in sys.argv[1:] for l in gzip.open(f,'rt')]
    ok=[];why={}
    for a in arts:
        g,w=gate(a)
        if g:ok.append(a['t'])
        else:why[w]=why.get(w,0)+1
    print(len(arts),len(ok),why)
    print(ok)
