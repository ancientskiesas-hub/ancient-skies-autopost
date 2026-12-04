"""Remap word timings through one or more [orig_start, orig_end, new_start] segment maps."""
import json, sys
def remap(t, m):
    for a, b, p in m:
        if a <= t < b: return t - a + p
    # inside a removed gap: snap to next kept segment
    for a, b, p in m:
        if t < a: return p
    return m[-1][2] + m[-1][1] - m[-1][0]
def run(words, maps):
    out = []
    for w in words:
        s, e = w['start'], w['end']
        ok = all(any(a <= s < b for a, b, _ in m) or True for m in maps)
        for m in maps: s, e = remap(s, m), remap(e, m)
        out.append({'word': w['word'], 'start': round(s, 3), 'end': round(max(e, s + 0.05), 3)})
    return out
if __name__ == '__main__':
    words = json.load(open(sys.argv[1])); maps = [json.load(open(p)) for p in sys.argv[3:]]
    json.dump(run(words, maps), open(sys.argv[2], 'w'))
