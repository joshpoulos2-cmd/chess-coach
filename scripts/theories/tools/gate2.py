import re,json,gzip,glob,sys
from gate import KIND_BAD
KIND=re.compile(r"\b(?:conspiracy theor\w*|hoax\w*|legend\w*|myth\w*|folk ?tales?|folklore|urban legends?|cryptids?|creatures?|monsters?|ghosts?|haunted|ghost ship|phantom island|unidentified flying|UFO\w*|flying saucer\w*|alien abduction|disappearance|disappeared|vanish\w*|unsolved|unexplained|mysteri\w*|mystery|curses?|cursed|prophec\w*|prophe\w*|secret societ\w*|treasure\w*|lost (?:city|cit\w+|colony|treasure|mine|world|civili\w+)|manuscript|undeciphered|pseudo\w*|fringe|paranormal|supernatural|apparition|poltergeist|sighting|crop circles?|cover-?up|false flag|rumou?rs?|forger\w*|fraud|spirit|vampire|werewolf|witch\w*|sea serpent|lake monster|wild ?man|giant|phantom|abominable|bigfoot|sasquatch|yeti|incident|affair)\b",re.I)
TITLE=re.compile(r"conspirac|hoax|legend|myth|curse|ghost|haunt|UFO|incident|disappearance|mystery|phantom|lost |treasure|monster|beast of|triangle|prophec|hum\b|sightings?|abduction|forgery|cryptid|cover-up|theor|secret|society|bigfoot|yeti|serpent|\bman\b|\bgiants?\b|vanish|dead|alive|faked|hollow|flat earth|face on|atlantis|ark |grail|skull|shroud|sphinx|pyramid|curse|vampire|werewolf|witch",re.I)
BADT=re.compile(r"^(?:List of|Index of|Outline of|Timeline of)|\b(?:film|album|song|video game|TV series|episode|novel|band|comics?|soundtrack|musical|opera|roller coaster|ride|disambiguation|\d{4} (?:film|TV)|season|character|tour|game|expansion|DLC|mod|toy)\b",re.I)
def gate(a):
    x=a['x'];t=a['t']
    if BADT.search(t) and not t.startswith('List of'):return None
    lead=x.split('\n')[0][:600]
    first=re.split(r"(?<=[.!?])\s",lead)[0]
    if KIND_BAD.search(first):return None
    head=re.split(r"\b(?:is|was|are|were|refers)\b",first,1)
    pred=first[len(head[0]):][:220] if len(head)>1 else first[:220]
    if KIND.search(pred) or (TITLE.search(t) and KIND.search(lead)):return True
    return None
if __name__=='__main__':
    ok=[]
    for f in sorted(glob.glob('art/*.jsonl.gz')):
        for l in gzip.open(f,'rt'):
            a=json.loads(l)
            if gate(a):ok.append(a['t'])
    print(len(ok));print(ok[:400])
