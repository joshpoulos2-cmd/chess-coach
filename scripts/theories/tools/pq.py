# minimal parquet reader: BYTE_ARRAY string columns, snappy/zstd/gzip, plain + dictionary encodings, flat schema
import struct, zlib
def varint(b,i):
    r=0;s=0
    while True:
        c=b[i];i+=1;r|=(c&0x7f)<<s;s+=7
        if not c&0x80:return r,i
def zz(n):return (n>>1)^-(n&1)
def tread(b,i,t):
    if t in(1,2):return t==1,i
    if t==3:return b[i],i+1
    if t in(4,5,6):
        v,i=varint(b,i);return zz(v),i
    if t==7:return struct.unpack('<d',b[i:i+8])[0],i+8
    if t==8:
        n,i=varint(b,i);return b[i:i+n],i+n
    if t in(9,10):
        h=b[i];i+=1;n=h>>4;et=h&15
        if n==15:n,i=varint(b,i)
        out=[]
        for _ in range(n):
            if et in(1,2):
                out.append(b[i]==1);i+=1
            else:
                v,i=tread(b,i,et);out.append(v)
        return out,i
    if t==12:return tstruct(b,i)
    raise Exception('t%d'%t)
def tstruct(b,i):
    d={};last=0
    while True:
        h=b[i];i+=1
        if h==0:return d,i
        dl=h>>4;t=h&15
        if dl==0:
            v,i=varint(b,i);fid=zz(v)
        else:fid=last+dl
        last=fid
        v,i=tread(b,i,t);d[fid]=v
def snappy(b):
    n,i=varint(b,0);out=bytearray()
    while i<len(b):
        t=b[i];i+=1;k=t&3
        if k==0:
            l=t>>2
            if l>=60:
                nb=l-59;l=int.from_bytes(b[i:i+nb],'little');i+=nb
            l+=1;out+=b[i:i+l];i+=l
        else:
            if k==1:
                l=((t>>2)&7)+4;o=((t>>5)<<8)|b[i];i+=1
            elif k==2:
                l=(t>>2)+1;o=int.from_bytes(b[i:i+2],'little');i+=2
            else:
                l=(t>>2)+1;o=int.from_bytes(b[i:i+4],'little');i+=4
            s=len(out)-o
            if o>=l:out+=out[s:s+l]
            else:
                for j in range(l):out.append(out[s+j])
    return bytes(out)
def decomp(codec,b):
    if codec==0:return b
    if codec==1:return snappy(b)
    if codec==2:return zlib.decompress(b,31)
    if codec==6:
        import zstandard;return zstandard.ZstdDecompressor().decompressobj().decompress(b)
    raise Exception('codec %d'%codec)
def footer(buf):
    n=struct.unpack('<I',buf[-8:-4])[0]
    return tstruct(buf[-8-n:-8],0)[0]

def hybrid(b,i,bw,n):
    out=[]
    while len(out)<n:
        h,i=varint(b,i)
        if h&1:
            cnt=(h>>1)*8;nb=(h>>1)*bw
            v=int.from_bytes(b[i:i+nb],'little');i+=nb
            m=(1<<bw)-1
            for k in range(cnt):out.append((v>>(k*bw))&m)
        else:
            cnt=h>>1;nb=(bw+7)//8
            v=int.from_bytes(b[i:i+nb],'little');i+=nb
            out.extend([v]*cnt)
    return out[:n]
def plain_strings(b,n):
    out=[];i=0
    for _ in range(n):
        l=struct.unpack_from('<I',b,i)[0];i+=4;out.append(b[i:i+l]);i+=l
    return out
def read_chunk(buf,codec,nvals):
    """buf = bytes of one column chunk; returns list of bytes"""
    i=0;d=None;out=[]
    while i<len(buf) and len(out)<nvals:
        h,j=tstruct(buf,i);cs=h[3]
        raw=decomp(codec,buf[j:j+cs]);i=j+cs
        t=h[1]
        if t==2:
            d=plain_strings(raw,h[7][1])
        elif t==0:
            dh=h[5];n=dh[1];enc=dh[2]
            o=4+struct.unpack_from('<I',raw,0)[0]
            if enc==0:out+=plain_strings(raw[o:],n)
            else:
                bw=raw[o];idx=hybrid(raw,o+1,bw,n);out+=[d[k] for k in idx]
    return out

def pages_of(buf):
    """yield (header, offset_of_body, compsize) sequentially"""
    i=0;out=[]
    while i<len(buf):
        h,j=tstruct(buf,i);cs=h[3];out.append((h,j,cs));i=j+cs
    return out
def read_rows(buf,codec,want):
    """want: set of row indexes; returns {row: bytes} decoding only pages containing wanted rows"""
    pgs=pages_of(buf);d=None;row=0;res={}
    dictpage=None
    for h,j,cs in pgs:
        t=h[1]
        if t==2:dictpage=(j,cs,h[7][1]);continue
        if t!=0:continue
        dh=h[5];n=dh[1];enc=dh[2]
        hit=[r for r in want if row<=r<row+n]
        if hit:
            raw=decomp(codec,buf[j:j+cs])
            o=4+struct.unpack_from('<I',raw,0)[0]
            if enc==0:vals=plain_strings(raw[o:],n)
            else:
                if d is None:
                    dj,dcs,dn=dictpage;d=plain_strings(decomp(codec,buf[dj:dj+dcs]),dn)
                bw=raw[o];idx=hybrid(raw,o+1,bw,n);vals=[d[k] for k in idx]
            for r in hit:res[r]=vals[r-row]
        row+=n
    return res
