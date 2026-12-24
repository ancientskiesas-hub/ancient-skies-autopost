"""Find single-frame black boxes and full-frame flashes: flash_scan.py a.mp4 b.mp4 -> (seconds, frame, dark, bright)"""
import subprocess,sys,numpy as np
W,H=108,192
for n in sys.argv[1:]:
    p=subprocess.run(['ffmpeg','-v','error','-i',n,'-vf',f'scale={W}:{H}:flags=area','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout
    a=np.frombuffer(p,np.uint8).reshape(-1,H,W).astype(int)
    out=[]
    for i in range(1,len(a)-1):
        m=np.minimum(a[i-1],a[i+1])
        dark=((m-a[i]>12)&(a[i]<=18)).sum(); br=((a[i]-np.maximum(a[i-1],a[i+1])>25)).sum()
        if dark>900 or br>2500: out.append((round(i/30,2),i,int(dark),int(br)))
    print(n,len(a),out)
