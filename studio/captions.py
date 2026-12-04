"""Build word-timed caption chunks from the spoken script + ASR timings."""
import json, re, difflib, sys
from num2words import num2words

TEXT = {
"christmas_lights": """Your Christmas lights are so ^bright, ^NASA can see them from ^space. Not your house, exactly. The satellite isn't sharp enough to spot one roof, but it can see whole cities change. ^NASA scientists used a satellite called ^Suomi ^NPP to measure the night lights of ^70 US cities. And starting the day after ^Thanksgiving, those cities got ^brighter. Around many major cities, the night glow jumped ^20 to ^50% compared to the rest of the year. But here's the really ^weird part. The ^downtowns didn't change the most. The ^suburbs did. Out where there are yards and houses, the lights went up ^30 to ^50%. ^Downtown, only about ^20 to ^30%. And it's not just for ^Christmas. In some Middle Eastern cities, the lights shine more than ^50% brighter during ^Ramadan. So when you climb that ^ladder this year, just know, it's going to show up from ^space. Probably.""",
"earths_water": """If you poured every drop of water on Earth into one giant ^water ^bottle, it would fit in a ball just ^860 ^miles wide. That's every ^ocean, every ^glacier, every ^lake, every ^cloud, even the water inside of ^you. And it would stretch from about ^Salt ^Lake ^City to ^Topeka, Kansas. Next to Earth, it looks like a ^marble. It's less than a ^third of the size of the ^Moon. But it gets ^smaller. About ^96% of that water is in the oceans. ^Salty. So if you only kept the liquid ^freshwater, most of it underground, the ball shrinks to about ^170 ^miles wide. And the water in every ^lake and ^river on the planet, the stuff that we actually see and drink from? That ball is only about ^35 ^miles wide. So we live on the ^water ^planet. But all the drinkable water you can see would fit in a ball smaller than some ^cities.""",
"15_seconds_without_a_suit": """If you took your ^helmet off on the ^Moon, you'd have about ^15 ^seconds before you pass out. So what would happen first? You don't ^explode. That's a movie thing. Your skin is tough enough to hold you together. The real problem is the ^air. There's basically ^none when it comes to the Moon. The ^oxygen gets pulled out of your lungs, and in about ^10 to ^15 ^seconds, the blood reaching your brain runs low and you ^black ^out. But it gets even ^stranger. With no air pressure, liquids ^boil at ^body ^temperature. In ^1966, a ^NASA test subject lost his suit pressure inside a ^vacuum ^chamber. His last memory before blacking out was that the water on his tongue started to ^boil. He ^survived, and the chamber was repressurized fast, and he woke up almost right away. Research from the ^1950s and ^60s suggested you might survive up to about ^90 ^seconds if you got help fast. So on the Moon, keep your ^helmet ^on. ^15 ^seconds is not a lot of time.""",
"Venus_sour_candy": """You think ^sour ^candy is extreme? The clouds on ^Venus are made of ^sulfuric ^acid. Sour candy gets its kick from acids like ^citric and ^malic acid. Strong enough to make your face scrunch, but that's about it. Venus is a whole different ^level. Its clouds are made of droplets of ^sulfuric ^acid, and scientists estimate they're roughly ^75 to over ^90% pure. Concentrated sulfuric acid is ^billions of times more acidic than the most acidic places where life survives on Earth. And it actually ^rains. But the acid rain ^never reaches the ground. The air below gets so hot, the drops ^evaporate on the way down. Because the surface is the worst part. It's about ^465°C. Hot enough to ^melt ^lead. And the air pressure is around ^90 ^times Earth's, like being almost a ^kilometer ^underwater. So next time a candy makes you pucker, just remember. ^Venus would win the sour challenge. Hands down.""",
"if_earth_was_jupiters_moon": """If ^Earth were one of ^Jupiter's moons, this is what you'd see when you look up. Let's put Earth where Jupiter's moon ^Europa is. From there, Jupiter would look about ^24 ^times wider than our full Moon. And it would ^never ^move. Earth would be locked facing Jupiter, so on one side of the planet, Jupiter just hangs there ^forever. On the other side, you'd ^never see it at all. But it gets even ^weirder than that. One full day would last about ^three and a ^half Earth days. And on the Jupiter side, the Sun would slip behind Jupiter around ^noon, every single day. A ^total ^eclipse, for a couple of hours. And since Jupiter takes about ^12 ^years to circle the Sun, you'd only get one ^birthday every ^12 ^years. And the worst part. Sunlight out there is about ^25 ^times weaker. Our oceans would ^freeze over. Earth would end up looking a lot like ^Europa. A ^frozen ball with an ^ocean hiding underneath.""",
}


def spoken(tok):
    t = tok.lower().strip(".,?!;:\"'")
    t = t.replace("’", "'")
    m = re.fullmatch(r"(\d+)s", t)
    if m:
        return num2words(int(m.group(1)), to="year").replace("-", " ").split()[:-1] + [num2words(int(m.group(1)), to="year").split()[-1] + "s"]
    m = re.fullmatch(r"(\d+)°c", t)
    if m:
        return num2words(int(m.group(1))).replace("-", " ").replace(",", "").split() + ["degrees", "celsius"]
    m = re.fullmatch(r"(\d+)%", t)
    if m:
        return num2words(int(m.group(1))).replace("-", " ").split() + ["percent"]
    if re.fullmatch(r"\d+", t):
        n = int(t)
        s = num2words(n, to="year") if 1900 < n < 2100 else num2words(n)
        return s.replace("-", " ").replace(",", "").split()
    return [t]


def build(name):
    words = json.load(open(f"timing/{name}.json"))
    asr = [w["word"].lower() for w in words]
    disp = TEXT[name].split()
    sp, owner = [], []
    for i, d in enumerate(disp):
        for s in spoken(d.lstrip("^")):
            sp.append(s)
            owner.append(i)
    sm = difflib.SequenceMatcher(None, sp, asr, autojunk=False)
    tmap = {}
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            i = owner[a + k]
            tmap.setdefault(i, words[b + k]["start"])
    times = [tmap.get(i) for i in range(len(disp))]
    # interpolate gaps
    for i in range(len(times)):
        if times[i] is None:
            prev = next((j for j in range(i - 1, -1, -1) if times[j] is not None), None)
            nxt = next((j for j in range(i + 1, len(times)) if times[j] is not None), None)
            if prev is None:
                times[i] = 0.0
            elif nxt is None:
                times[i] = times[prev] + 0.3 * (i - prev)
            else:
                times[i] = times[prev] + (times[nxt] - times[prev]) * (i - prev) / (nxt - prev)
    matched = sum(1 for i in range(len(disp)) if i in tmap)
    # chunking: split at punctuation into phrases, then balance each phrase into pieces of <=4 words
    phrases, cur = [], []
    for i, d in enumerate(disp):
        cur.append(i)
        gap = i + 1 < len(disp) and times[i + 1] - times[i] > 0.6
        if d.endswith((".", "?", "!", ",")) or gap:
            phrases.append(cur); cur = []
    if cur: phrases.append(cur)
    chunks = []
    for ph in phrases:
        n = len(ph); k = -(-n // 4)
        if n >= 4 and sum(len(disp[j]) for j in ph) > 26: k = max(k, 2)
        size = [n // k + (1 if r < n % k else 0) for r in range(k)]
        p = 0
        for sz in size:
            chunks.append(ph[p:p + sz]); p += sz
    last_end = words[-1]["end"] + 0.4
    caps = []
    for k, ch in enumerate(chunks):
        t0 = times[ch[0]] - 0.05
        t1 = times[chunks[k + 1][0]] - 0.05 if k + 1 < len(chunks) else last_end
        t1 = min(t1, t0 + max(1.6, (times[ch[-1]] - times[ch[0]]) + 1.0))
        caps.append({"t0": round(t0, 3), "t1": round(t1, 3), "words": [
            {"w": disp[j].lstrip("^").rstrip(","), "t": round(times[j], 3), "hl": disp[j].startswith("^")} for j in ch]})
    json.dump(caps, open(f"timing/{name}_caps.json", "w"))
    print(f"{name}: {matched}/{len(disp)} words matched, {len(caps)} caption chunks, ends {last_end:.1f}s")


if __name__ == "__main__":
    for n in TEXT:
        build(n)
