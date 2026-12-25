import sys,os,json,subprocess,struct,gzip,time,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from pq import *
from scan import BASE,fetch
os.makedirs('meta',exist_ok=True);os.makedirs('art',exist_ok=True)
WD=set(json.load(open('titles_wd.json')))
TP=re.compile(r"conspirac|hoax|\bUFOs?\b|unidentified|legend|\bmyths?\b|cryptid|\bcurses?\b|cursed|haunted|ghost|myster|disappearance|disappeared|\blost (?:city|cities|ship|colony|treasure|mine|world|continent|tribe|island|flight|aircraft|civili[sz]ation)|treasure|Atlantis|Bermuda|Loch Ness|Bigfoot|Sasquatch|\bYeti\b|Mothman|Illuminati|Freemason|Templar|secret societ|Area 51|Roswell|Nostradamus|prophec|apocaly|doomsday|crop circle|\balien|extraterrestrial|flying saucer|flying disc|cover-?up|false flag|paranormal|supernatural|pseudo|undeciphered|Voynich|phantom|Mary Celeste|Flight 19|MKUltra|Majestic 12|Philadelphia Experiment|Montauk|HAARP|chemtrail|flat Earth|hollow Earth|moon landing|Moon hoax|Elvis|Paul is dead|Dyatlov|Oak Island|Zodiac|Jack the Ripper|Kennedy assassination|Assassination of|Death of|Killing of|Amelia Earhart|D\. ?B\. Cooper|Lead Masks|Taos Hum|Hum\b|Skinwalker|Chupacabra|Kraken|sea serpent|lake monster|wild man|\bman-?beast|ancient astronaut|pyramid|Nazca|Piri Reis|Antikythera|Baigong|Bimini|Shroud of Turin|Holy Grail|Ark of the Covenant|Spear of Destiny|Amber Room|Nazi gold|Nazi UFO|Hitler.*(?:escape|death)|Kaspar Hauser|Anastasia|Lost Colony|Lost Dutchman|Beale|Tamam Shud|Somerton|Wow! signal|Kecksburg|Rendlesham|Phoenix Lights|Hill abduction|Travis Walton|Tunguska|Black Dahlia|Taman|Franklin expedition|Sodder|Flannan|Roanoke|Carroll A\. Deering|Joyita|Ourang Medan|Octavius|Baychimo|Kensington Runestone|Newport Tower|Zapruder|Operation (?:Northwoods|Mockingbird|Paperclip|Highjump|Gladio)|Project (?:Blue Book|Mogul|Stargate|Sign|Grudge|Azorian)|Gulf of Tonkin|Reichstag fire|Pearl Harbor|USS Liberty|Watergate|Iran–Contra|Operation Ajax|COINTELPRO|Tuskegee|Bohemian Grove|Skull and Bones|Rosicrucian|Priory of Sion|Knights|Bilderberg|Trilateral|Denver Airport|Georgia Guidestones|Dead Internet|Berenstain|Mandela effect|Tartaria|Phantom time|Time Cube|Face on Mars|Planet X|Nibiru|Hessdalen|Marfa|Min Min|Bridgewater Triangle|Dragon's Triangle|Devil's Sea|Sea of Japan|Point Pleasant|Flatwoods|Dover Demon|Jersey Devil|Beast of|Owlman|Black Shuck|Ogopogo|Champ\b|Nessie|Mokele|Thylacine|Moa\b|Megalodon|Ivory-billed|Coelacanth|Okapi",re.I)
def pred(t):
    return t in WD or TP.search(t) is not None
def main(shards):
    for sh in shards:
        outp=f'art/{sh:02d}.jsonl.gz'
        if os.path.exists(outp):continue
        U=BASE%sh
        tail=subprocess.run(['curl','-sL','--retry','3','-r','-8',U],capture_output=True).stdout
        fl=struct.unpack('<I',tail[:4])[0]
        fb=subprocess.run(['curl','-sL','--retry','3','-r',f'-{fl+8}',U],capture_output=True).stdout
        f=footer(fb)
        rgs=[];kept=0;t0=time.time()
        with gzip.open(outp+'.tmp','wt') as o:
            for gi,rg in enumerate(f[4]):
                tm=rg[1][2][3];xm=rg[1][3][3]
                titles=[t.decode('utf8','replace') for t in read_chunk(fetch(U,tm),tm[4],rg[3])]
                rgs.append({'n':rg[3],'x':[xm.get(11,xm[9]),xm[7],xm[4]],'t':titles})
                want={i for i,t in enumerate(titles) if pred(t)}
                if not want:continue
                res=read_rows(fetch(U,xm),xm[4],want)
                for r,b in res.items():
                    x=b.decode('utf8','replace')
                    if len(x)<300:continue
                    o.write(json.dumps({'t':titles[r],'x':x[:30000]})+'\n');kept+=1
                if gi%20==0:print(sh,gi,len(f[4]),kept,int(time.time()-t0),flush=True)
        with gzip.open(f'meta/{sh:02d}.json.gz','wt') as o:json.dump(rgs,o)
        os.rename(outp+'.tmp',outp)
        print('done',sh,kept,int(time.time()-t0),flush=True)
if __name__=='__main__':
    main([int(a) for a in sys.argv[1:]] or range(41))
