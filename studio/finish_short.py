"""Join cloud-rendered chunks of a Short, add voice + music + his click and swooshes, and check the result.
finish_short.py <scene> <final_audio.wav> <out.mp4>   (chunks come from branch render/<scene>; needs the studio http server on :8765)"""
import sys, subprocess, json, os, glob, shutil
from playwright.sync_api import sync_playwright
sc, wav, out = sys.argv[1:4]; T = f'/home/claude/w/ch_{sc}'; shutil.rmtree(T, ignore_errors=True); os.makedirs(T)
R = '/home/claude/ancient-skies-autopost'; run = lambda *a, **k: subprocess.run(a, check=True, **k)
subprocess.run(['git', '-C', R, 'fetch', '-q', 'origin', f'+render/{sc}:refs/remotes/origin/render/{sc}'])   # no cloud branch is fine when every chunk was rendered locally into /home/claude/w/ov_<scene>/
names = subprocess.run(['git', '-C', R, 'ls-tree', '-r', '--name-only', f'origin/render/{sc}'], capture_output=True, text=True).stdout.split()
for n in sorted(names): open(f'{T}/{os.path.basename(n)}', 'wb').write(subprocess.run(['git', '-C', R, 'show', f'origin/render/{sc}:{n}'], capture_output=True).stdout)
for o in glob.glob(f'/home/claude/w/ov_{sc}/c*.mp4'): shutil.copy(o, T)   # locally re-rendered chunks win
fs = sorted(glob.glob(T + '/c*.mp4')); open(T + '/l.txt', 'w').write(''.join(f"file '{f}'\n" for f in fs)); run('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', T + '/l.txt', '-c', 'copy', T + '/v.mp4')
LB = f'{R}/studio/timing/{sc}_labels.json'   # optional: times when boxed labels pop up (engine.js has no __sfx hook)
if os.path.exists(LB): sfx = json.load(open(LB))
else:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); g = b.new_page(); g.goto(f'http://127.0.0.1:8765/video.html?v={sc}'); g.wait_for_function('window.__sfx || window.err', timeout=300000); sfx = sorted(set(g.evaluate('window.__sfx'))); b.close()
S = R + '/studio/sfx/single/'; ev = [[0.0, S + 'Mouse click.wav', -5]] + [[max(0, t - 0.04), S + 'Whoosh (Matthew).wav', -11] for t in sfx]
json.dump([[t, f.replace(R + '/', ''), g] for t, f, g in ev], open(f'{R}/studio/timing/{sc}_sfx.json', 'w'), indent=0)
inp = ['-i', T + '/v.mp4', '-i', wav]; fl = ['[1:a]aresample=48000,aformat=channel_layouts=mono[v0]']; lb = ['[v0]']
for i, (t, f, g) in enumerate(ev): inp += ['-i', f]; fl.append(f'[{i+2}:a]aresample=48000,aformat=channel_layouts=mono,volume={g}dB,adelay={int(t*1000)}:all=1[s{i}]'); lb.append(f'[s{i}]')
fl.append(''.join(lb) + f'amix=inputs={len(lb)}:normalize=0:duration=longest,alimiter=limit=0.9:level=false,loudnorm=I=-14.5:TP=-1:LRA=11,aresample=48000,aformat=channel_layouts=stereo,apad[a]')
run('ffmpeg', '-v', 'error', '-y', *inp, '-filter_complex', ';'.join(fl), '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-maxrate', '12M', '-bufsize', '24M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out)
print(len(fs), 'chunks', subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,duration,nb_frames,width,height', '-of', 'csv=p=0', out], capture_output=True, text=True).stdout, os.path.getsize(out) / 1e6, 'MB', len(ev), 'sfx')
