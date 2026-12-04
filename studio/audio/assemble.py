import json,subprocess,numpy as np,soundfile as sf
SR=48000
C='clips_wav/'
segs={1:[(C+'01_dust_devil.wav',7.2,22.5)],2:[(C+'02_puff_whir_zap.wav',0,22.4)],3:[(C+'03_huygens_descent.wav',0,15)],
4:[(C+'04_huygens_radar.wav',36,54)],5:[(C+'05_apollo10.wav',168,188)],6:[(C+'06_marsquake.wav',3,20)],
7:[(C+'07_meteoroid.wav',2,8)],8:[(C+'08_chorus.wav',0,11.9)],9:[(C+'09_saturn.wav',8,24)],
10:[(C+'10_ganymede.wav',14,36)],11:[(C+'11_voyager.wav',12,24)],12:[(C+'12_perseus.wav',0,20)],
13:[(C+'chirp_original.wav',0,2.5),None,(C+'chirp_original.wav',0,2.5),None,(C+'chirp_shifted.wav',0,2.5)]}
tags={1:'REAL RECORDING',2:'REAL RECORDING',3:'REAL DATA, RECONSTRUCTED',4:'CONVERTED DATA',5:'REAL RECORDING',6:'CONVERTED DATA',7:'CONVERTED DATA',8:'CONVERTED DATA',9:'CONVERTED DATA',10:'CONVERTED DATA',11:'CONVERTED DATA',12:'REAL SOUND WAVES, PITCHED UP',13:'CONVERTED DATA'}
def load(f,a,b):
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f,'-ss',str(a),'-t',str(b-a),'-ac','1','-ar',str(SR),
      '-af','highpass=f=25,loudnorm=I=-19:TP=-2:LRA=11','/tmp/c.wav'],check=True)
    x,_=sf.read('/tmp/c.wav'); f=int(0.35*SR); r=np.linspace(0,1,f)
    if len(x)>2*f: x[:f]*=r; x[-f:]*=r[::-1]
    return x
clips={}
for k,v in segs.items():
    parts=[load(*p) if p else np.zeros(int(0.7*SR)) for p in v]
    clips[k]=np.concatenate(parts)
subprocess.run('ffmpeg -y -loglevel error -i vo_clean.wav -af loudnorm=I=-16:TP=-1.5:LRA=11 -ar 48000 -ac 1 /tmp/vo.wav',shell=True,check=True)
vo,_=sf.read('/tmp/vo.wav'); cues=json.load(open('cues.json'))
out=[];t=0;log=[]
# hook: dust devil 2.5 s clean, then voice starts over it at -13 dB
lead=int(2.5*SR)
raw=clips[1]
taste=raw[int(3.0*SR):int(5.5*SR)].copy(); f=int(0.3*SR); taste[-f:]*=np.linspace(1,0,f)
dd=np.zeros(int(28*SR))
dd[:len(taste)]+=taste
st=int(11.8*SR)                      # full dust devil under "what you're hearing ... ten seconds"
seg=raw*10**(-7/20); dd[st:st+len(seg)]+=seg[:len(dd)-st]
log.append({'cue':1,'start':0.0,'end':2.5,'tag':tags[1]}); log.append({'cue':1,'start':11.8,'end':round(11.8+len(raw)/SR,2),'tag':tags[1]})
pos=0;prev=0
for c in cues:
    i=int(c['t']*SR); out.append(vo[prev:i]); prev=i
    out.append(np.zeros(int(0.7*SR)))
    st=sum(len(o) for o in out)/SR + lead/SR
    out.append(clips[c['cue']]); log.append({'cue':c['cue'],'start':round(st,2),'end':round(st+len(clips[c['cue']])/SR,2),'tag':tags[c['cue']]})
    out.append(np.zeros(int(0.8*SR)))
out.append(vo[prev:])
body=np.concatenate(out)
total=np.zeros(lead+len(body)); total[lead:]+=body; total[:len(dd)]+=dd
total=np.clip(total,-0.99,0.99)
sf.write('space_sounds_full_audio.wav',total,SR)
json.dump(log,open('sound_cues_final.json','w'),indent=1)
print(round(len(total)/SR,1)); [print(l) for l in log]
