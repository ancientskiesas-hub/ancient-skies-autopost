import json,numpy as np,soundfile as sf
y,sr=sf.read('vo_clean.wav'); w=json.load(open('words_clean.json')); cl=json.load(open('cues.json'))
hop=int(0.01*sr); cue_t=[c['t'] for c in cl]
removes=[]
for i in range(len(w)-1):
    a,b=w[i]['end'],w[i+1]['start']
    if b-a<=0.8: continue
    if any(a-0.3<=t<=b+0.3 for t in cue_t): continue   # leave cue points alone
    n=int((b-a)*100); e=np.array([20*np.log10(np.sqrt(np.mean(y[int((a+j/100)*sr):int((a+j/100)*sr)+hop]**2))+1e-9) for j in range(n)])
    keep=np.zeros(n,bool); keep[:30]=True; keep[-30:]=True
    for j in np.where(e>-38)[0]: keep[max(0,j-15):j+16]=True
    j=0
    while j<n:
        if not keep[j]:
            k=j
            while k<n and not keep[k]: k+=1
            removes.append((a+j/100,a+k/100)); j=k
        else: j+=1
removes.sort(); out=[];last=0.0;f=int(0.004*sr);r=np.linspace(0,1,f)
for a,b in removes:
    p=y[int(last*sr):int(a*sr)].copy()
    if len(p)>2*f: p[-f:]*=r[::-1]; p[:f]*=r
    out.append(p); last=b
out.append(y[int(last*sr):]); y2=np.concatenate(out)
for c in cl: c['t']=round(c['t']-sum(b-a for a,b in removes if b<=c['t']),3)
sf.write('vo_clean.wav',y2,sr); json.dump(cl,open('cues.json','w'))
print(len(removes),'trimmed', round(sum(b-a for a,b in removes),1),'s; new length',round(len(y2)/sr,1))
