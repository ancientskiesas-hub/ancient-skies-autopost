import subprocess, numpy as np, sys
W,H=192,108
p=subprocess.Popen(['ffmpeg','-v','error','-i',sys.argv[1],'-vf',f'scale={W}:{H}','-f','rawvideo','-pix_fmt','gray','-'],stdout=subprocess.PIPE)
fr=[]
while True:
    b=p.stdout.read(W*H)
    if len(b)<W*H: break
    fr.append(np.frombuffer(b,np.uint8).reshape(H,W).astype(np.int16))
fr=np.array(fr); B=fr.reshape(len(fr),H//6,6,W//6,6).mean(axis=(2,4))  # 18x32 blocks of 60px
hits=[]
for i in range(1,len(B)-1):
    lc=B[i]; nb=np.minimum(B[i-1],B[i+1])
    bad=(lc<22)&(nb-lc>4)
    if bad.sum()>=3: hits.append((i,round(i/30,2),int(bad.sum())))
print(len(hits)); print(hits)
