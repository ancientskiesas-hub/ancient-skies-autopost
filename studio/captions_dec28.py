"""Captions for the Dec 28, 2026 Shorts (cloned voice; ^ = yellow), aligned to the Whisper word times. Usage: python captions_dec28.py [names]"""
import json, re, sys, captions as C
C.TEXT.clear(); C.TEXT.update({
"iss_loop_b": """^Half of the space station's main ^cooling ^system quit ^four ^days before ^Christmas. So how do you fix the ^AC when it's ^outside, and outside is ^space? First, ^nobody was in ^danger. The station has ^two of these cooling loops, and the other one ^kept ^working. But that's your ^backup gone, so ^NASA started shutting off anything it ^didn't ^need. The broken part is a ^pump. ^780 ^pounds, about the size of a ^big ^fridge. On ^Christmas ^Eve, two ^astronauts went out to ^swap it. ^Six ^hours later, they had to ^stop. One ^stuck ^clamp. So on ^December ^27th, they went ^back ^out, and this is my ^favorite part. They used an ^Allen ^wrench as a ^lever. Like they were putting together a ^bookshelf. It ^worked. ^Old pump out, ^new pump in, and the motor ^spun right up. But even then, they ^weren't ^done. It takes at least ^one ^more ^spacewalk to hook up ^four ^lines full of ^ammonia. Follow, and I'll let you know how it ^turns ^out.""",
})
def spoken(t):
    t = t.replace('"', ''); m = re.fullmatch(r"([\d,]+)[.?!,]*", t)
    return [m.group(1).replace(',', '')] if m else [re.sub(r"[^a-z0-9']", '', t.lower())]
C.spoken = spoken
if __name__ == '__main__':
    for n in sys.argv[1:] or C.TEXT: C.build(n)
