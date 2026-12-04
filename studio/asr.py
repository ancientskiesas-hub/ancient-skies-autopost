import sys, json, subprocess, wave
from vosk import Model, KaldiRecognizer, SetLogLevel
SetLogLevel(-1)
m = Model("/home/claude/models/vosk-model-small-en-us-0.15")
for f in sys.argv[1:]:
    name=f.split('/')[-1].replace('_clean.mp3','')
    subprocess.run(["ffmpeg","-v","error","-y","-i",f,"-ac","1","-ar","16000","/tmp/a.wav"],check=True)
    wf=wave.open("/tmp/a.wav"); r=KaldiRecognizer(m,16000); r.SetWords(True)
    words=[]
    while True:
        d=wf.readframes(4000)
        if not d: break
        if r.AcceptWaveform(d): words+=json.loads(r.Result()).get("result",[])
    words+=json.loads(r.FinalResult()).get("result",[])
    json.dump(words,open(name+".json","w"))
    print("==",name,len(words), round(words[-1]['end'],2))
    print(" ".join(f"{w['word']}@{w['start']:.1f}" for w in words))
