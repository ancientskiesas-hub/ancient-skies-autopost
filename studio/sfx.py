import json
S='/home/claude/sfx/Matty Sound Effects/'
P=S+'Sound pack (TechKeyFi)/'; X=S+'Single effects/'
def at(caps, phrase, after=-1):
    p=phrase.lower()
    for c in caps:
        if c['t0']<after: continue
        txt=' '.join(w['w'].lower() for w in c['words'])
        i=txt.find(p)
        if i>=0:
            k=len(txt[:i].split()); return c['words'][min(k,len(c['words'])-1)]['t']
    raise SystemExit('missing '+phrase)
common=lambda: [[0.05,P+'26 - Cinematic Hit.wav',-9],[6.6,P+'03 - Click.wav',-6],[6.62,P+'04 - Pop.wav',-9]]
def cues(name, spec):
    caps=json.load(open(f'timing/{name}_caps.json'))
    out=common()
    for ph,f,g,off in spec:
        out.append([round(at(caps,ph)+off,3),f,g])
    json.dump(out,open(f'timing/{name}_sfx.json','w')); print(name,len(out))
cues('christmas_lights',[('70 us',P+'22 - Display Digits.wav',-12,-0.2),('20 to 50',X+'Correct ding.mp3',-9,0),('but here',P+'19 - Whoosh 2.wav',-10,-0.8),('more than 50',X+'Correct ding.mp3',-9,0),('so when you',P+'01 - Whoosh.wav',-11,-0.3)])
cues('earths_water',[('a ball just',X+'Correct ding.mp3',-9,0.9),('every ocean',X+'Whoosh (caption pop-up).mp3',-14,0),('every glacier',X+'Whoosh (caption pop-up).mp3',-14,0),('every lake',X+'Whoosh (caption pop-up).mp3',-14,0),('every cloud',X+'Whoosh (caption pop-up).mp3',-14,0),('about 96',P+'22 - Display Digits.wav',-12,0.8),('only about 35',X+'Correct ding.mp3',-9,0.5)])
cues('15_seconds_without_a_suit',[("you don't explode",X+'Incorrect.mp3',-10,0.3),('and in about 10',P+'31 - Clock Ticking.wav',-15,0),('in 1966',P+'19 - Whoosh 2.wav',-10,-0.5),('he survived',X+'Correct ding.mp3',-8,0),('up to about 90',X+'Correct ding.mp3',-10,0.2)])
cues('Venus_sour_candy',[('citric',X+'Whoosh (caption pop-up).mp3',-14,0),('malic',X+'Whoosh (caption pop-up).mp3',-14,0),('billions',P+'29 - Boom.wav',-12,0),('and it actually',P+'19 - Whoosh 2.wav',-10,-0.4),("it's about 465",P+'22 - Display Digits.wav',-12,0.3),('venus would win',P+'23 - Party Horn.wav',-12,0)])
cues('if_earth_was_jupiters_moon',[('24 times',X+'Correct ding.mp3',-9,0),('a total eclipse',P+'26 - Cinematic Hit.wav',-9,0),('one birthday',P+'23 - Party Horn.wav',-12,0),('freeze over',P+'28 - Sudden Suspense.wav',-14,-0.3)])
