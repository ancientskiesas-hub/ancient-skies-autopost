import json,numpy as np,soundfile as sf
w=json.load(open('words.json')); x,sr=sf.read('vo_full.wav')
cuts=[(0,10),(46,48),(84,88),(138,149),(390,397),(456,476),(785,791),(1002,1005),(1220,1414),
(1470,1476),(1852,1882),(1925,1933),(2016,2032),(2208,2211),(2259,2269),(2325,2336),(2374,2376),
(2429,2439),(2637,2650),(2844,2858),(2991,2997),(3181,3193)]
cues={455:2,1513:3,1578:4,1699:5,2047:6,2113:7,2373:8,2594:9,2724:10,2953:11,3308:12,3657:13}
rm=set();[rm.update(range(a,b)) for a,b in cuts]
keep=[i for i in range(len(w)) if i not in rm]
hop=int(0.01*sr)
env=np.array([np.sqrt(np.mean(x[i:i+hop]**2)) for i in range(0,len(x)-hop,hop)])
edb=20*np.log10(env+1e-9); floor=np.percentile(edb,10)
def dip(a,b,prefer_late=True):
    i0,i1=int(a*100),int(b*100)
    if i1<=i0: return (a+b)/2
    seg=edb[i0:i1]; m=seg.min()
    idx=np.where(seg<=m+3)[0]; k=idx[-1] if prefer_late else idx[0]
    return (i0+k)/100
segs=[];s=None
for n,i in enumerate(keep):
    if s is None:
        prev_end=w[i-1]['end'] if i>0 else 0
        if i-1 in rm or i==0: s=dip(max(prev_end-0.05,w[i]['start']-0.6),w[i]['start']+0.03,prefer_late=False) if i>0 else max(0,w[i]['start']-0.15)
        else: s=max(prev_end, w[i]['start']-0.25)   # after a cue
    nxt=keep[n+1] if n+1<len(keep) else None
    if nxt is None or nxt!=i+1 or i in cues:
        if i+1 in rm:  # cut boundary: lowest-energy point between this word's end and the retake start
            e=dip(w[i]['end']-0.04, min(w[i+1]['start']+0.12, w[i]['end']+0.6))
        else:
            e=min(w[i]['end']+0.35, w[i+1]['start']-0.05) if i+1<len(w) else w[i]['end']+0.3
        segs.append([s,e,cues.get(i)]); s=None
# within-segment silence compression: any quiet run > 0.8 s -> 0.6 s
thr=floor+9
def compress(a,b):
    i0,i1=int(a*100),int(b*100); q=edb[i0:i1]<thr
    keepmask=np.ones(len(q),bool); j=0
    while j<len(q):
        if q[j]:
            k=j
            while k<len(q) and q[k]: k+=1
            L=k-j
            if L>80: keepmask[j+30:k-30]=False
            j=k
        else: j+=1
    out=[]; j=0
    while j<len(keepmask):
        if keepmask[j]:
            k=j
            while k<len(keepmask) and keepmask[k]: k+=1
            out.append(x[int((a+j/100)*sr):int((a+k/100)*sr)]); j=k
        else: j+=1
    f=int(0.004*sr); r=np.linspace(0,1,f); res=[]
    for o in out:
        o=o.copy()
        if len(o)>2*f: o[:f]*=r; o[-f:]*=r[::-1]
        res.append(o)
    return np.concatenate(res)
out=[];cl=[];t=0
for k,(a,b,c) in enumerate(segs):
    y=compress(a,b); f=int(0.006*sr); r=np.linspace(0,1,f); y[:f]*=r; y[-f:]*=r[::-1]
    out.append(y); t+=len(y)/sr
    if c: cl.append({'cue':c,'t':round(t,3)})
    if k+1<len(segs) and not c:
        g=0.45; out.append(np.zeros(int(g*sr))); t+=g
y=np.concatenate(out); sf.write('vo_clean.wav',y,sr)
json.dump(cl,open('cues.json','w')); print(round(len(y)/sr,1), len(segs))
# report quiet runs in result
e2=np.array([np.sqrt(np.mean(y[i:i+hop]**2)) for i in range(0,len(y)-hop,hop)]); d2=20*np.log10(e2+1e-9)<thr
runs=[];j=0
while j<len(d2):
    if d2[j]:
        k=j
        while k<len(d2) and d2[k]: k+=1
        runs.append((k-j)/100); j=k
    else: j+=1
print('max quiet',max(runs),'count>1.0',sum(r>1.0 for r in runs))
# global pass: shrink any quiet run (incl. breaths below thr2) longer than 0.85 s down to 0.6 s
thr2=floor+14
e2=np.array([np.sqrt(np.mean(y[i:i+hop]**2)) for i in range(0,len(y)-hop,hop)]); q=20*np.log10(e2+1e-9)<thr2
remove=[];j=0
while j<len(q):
    if q[j]:
        k=j
        while k<len(q) and q[k]: k+=1
        if k-j>85: remove.append((j+30,k-30))
        j=k
    else: j+=1
pieces=[];last=0;shift=[]
for a,b in remove:
    pieces.append(y[last*hop:a*hop]); last=b; shift.append((a/100,(b-a)/100))
pieces.append(y[last*hop:])
f=int(0.004*sr); r=np.linspace(0,1,f)
for p in pieces:
    if len(p)>2*f: p[:f]*=r; p[-f:]*=r[::-1]
y2=np.concatenate(pieces)
for c in cl:
    c['t']=round(c['t']-sum(d for a,d in shift if a<c['t']),3)
sf.write('vo_clean.wav',y2,sr); json.dump(cl,open('cues.json','w'))
e3=np.array([np.sqrt(np.mean(y2[i:i+hop]**2)) for i in range(0,len(y2)-hop,hop)]); q3=20*np.log10(e3+1e-9)<thr2
runs=[];j=0
while j<len(q3):
    if q3[j]:
        k=j
        while k<len(q3) and q3[k]: k+=1
        runs.append((k-j)/100); j=k
    else: j+=1
print('after global pass',round(len(y2)/sr,1),'removed',len(remove),'max quiet',max(runs))
