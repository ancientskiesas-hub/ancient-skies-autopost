import numpy as np, soundfile as sf, json
SR=24000
info=sf.info('space_sounds_full_audio.wav'); dur=info.frames/info.samplerate+2; N=int(dur*SR)
rng=np.random.default_rng(3); f=lambda m:440*2**((m-69)/12)
keys=[[50,57,62,65],[46,53,58,62],[48,55,60,64],[45,52,57,60]]
out=np.zeros(N,np.float32); bar=4.0
for i in range(int(dur/bar)+1):
    ch=keys[i%4]; s0=i*bar; a=max(0,int((s0-0.5)*SR)); b=min(N,int((s0+bar+1.5)*SR))
    tt=np.arange(a,b)/SR-s0; env=np.clip((tt+0.5)/1.2,0,1)*np.clip((bar+1.5-tt)/1.5,0,1); sig=np.zeros_like(tt)
    for n in ch:
        for det in(-0.12,0.12): sig+=0.5*np.sin(2*np.pi*f(n)*(1+det/100)*tt+rng.random()*6)
        sig+=0.12*np.sin(2*np.pi*f(n)*2*tt)
    out[a:b]+=(sig*0.09+0.6*np.sin(2*np.pi*f(ch[0]-12)*tt)*0.12)*env
    for k,n in enumerate(ch+[ch[1]+12]):
        st=s0+k*0.8; a2=int(st*SR); b2=min(N,int((st+2.5)*SR)); bt=np.arange(a2,b2)/SR-st
        out[a2:b2]+=0.05*np.sin(2*np.pi*f(n+12)*bt)*np.exp(-bt*2.2)
d=int(0.37*SR)
for _ in range(3): out[d:]+=out[:-d]*0.35
out/=np.max(np.abs(out)); gain=np.full(N,0.10,np.float32)
for c in json.load(open('/home/claude/build/timing/space_sounds_clips.json')):
    a=max(0,int((c['start']-0.6)*SR)); b=int((c['end']+0.6)*SR); g=gain[a:b]; L=len(g); r=int(0.5*SR)
    env=np.ones(L)*0.0; env[:r]=np.linspace(1,0,r); env[-r:]=np.linspace(0,1,r); gain[a:b]=0.10*env
r=int(2*SR); gain[:r]*=np.linspace(0,1,r,dtype=np.float32); r=int(3*SR); gain[-r:]*=np.linspace(1,0,r,dtype=np.float32)
sf.write('music_bed.wav',(out*gain).astype(np.float32),SR,subtype='PCM_16'); print(round(dur,1))
