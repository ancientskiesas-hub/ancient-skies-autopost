import json, subprocess, sys
MAXGAP, KEEP = 0.9, 0.45
for n in sys.argv[1:]:
    W = json.load(open(f'timing/{n}.json'))
    src = f'/home/claude/vo/clean/{n}_clean.mp3'
    dur = float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',src],capture_output=True,text=True).stdout)
    cuts = []  # (start,end) to remove
    for a, b in zip(W[:-1], W[1:]):
        g = b['start'] - a['end']
        if g > MAXGAP:
            cuts.append((a['end'] + KEEP/2, b['start'] - KEEP/2))
    keep, p = [], 0.0
    for a, b in cuts:
        keep.append((p, a)); p = b
    keep.append((p, dur))
    parts = []
    for i, (a, b) in enumerate(keep):
        d = b - a
        f = f'/tmp/tg_{n}_{i}.wav'
        subprocess.run(['ffmpeg','-v','error','-y','-i',src,'-ss',str(a),'-t',str(d),'-af',f'afade=t=in:d=0.015,afade=t=out:st={max(0,d-0.03)}:d=0.03','-ar','48000','-ac','1',f],check=True)
        parts.append(f)
    open('/tmp/tg.txt','w').write(''.join(f"file '{x}'\n" for x in parts))
    subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i','/tmp/tg.txt','-ar','48000','-b:a','192k',f'/home/claude/vo/clean/{n}_tight.mp3'],check=True)
    def remap(t):
        off = 0.0
        for a, b in cuts:
            if t >= b: off += b - a
            elif t > a: return a - off
        return t - off
    for w in W:
        w['start'] = round(remap(w['start']), 3); w['end'] = round(remap(w['end']), 3)
    json.dump(W, open(f'timing/{n}.json', 'w'))
    removed = sum(b - a for a, b in cuts)
    print(n, f'cut {len(cuts)} pauses, {removed:.1f}s removed, new length {dur-removed:.1f}s')
