"""Render stills or a full video for a scene. Usage:
  render.py stills <scene> t1 t2 ...      -> prev/<scene>_<t>.jpg
  render.py video <scene> <out.mp4> [start end]
"""
import sys, base64, subprocess, time
from playwright.sync_api import sync_playwright
mode, scene = sys.argv[1], sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-web-security'])
    import os
    VW,VH=(1920,1080) if os.environ.get('WIDE') else (1080,1920)
    pg = b.new_page(viewport={'width': VW, 'height': VH})
    pg.on('console', lambda m: print('console:', m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: print('pageerror:', e))
    pg.goto(f'http://127.0.0.1:8765/video.html?v={scene}')
    pg.wait_for_function('window.ready || window.err', timeout=300000)
    if pg.evaluate('window.err'):
        print(pg.evaluate('window.err')); sys.exit(1)
    dur = pg.evaluate('window.duration')
    if mode == 'stills':
        for t in sys.argv[3:]:
            d = pg.evaluate(f'renderFrame(Math.round({float(t)}*30), 0.9)')
            open(f'/home/claude/prev/{scene}_{t}.jpg', 'wb').write(base64.b64decode(d.split(',')[1]))
        print('stills done')
    else:
        out = sys.argv[3]
        s0 = float(sys.argv[4]) if len(sys.argv) > 4 else 0
        s1 = float(sys.argv[5]) if len(sys.argv) > 5 else dur
        f0, f1 = round(s0 * 30), round(s1 * 30)
        ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
        t0 = time.time()
        for i in range(f0, f1):
            d = pg.evaluate(f'renderFrame({i}, 0.95)')
            ff.stdin.write(base64.b64decode(d.split(',')[1]))
            if i % 150 == 0:
                print(f'{scene}: frame {i}/{f1} {time.time()-t0:.0f}s', flush=True)
        ff.stdin.close(); ff.wait()
        print('video done', out, time.time() - t0)
    b.close()
