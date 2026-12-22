# floor.py DIR...: which body parts hover just above the floor or sink into it, at the start (A) and at the end (B)
import json, sys, os
R = {}
for d in sys.argv[1:]: R.update(json.load(open(os.path.join(d, 'report.json'))))
for k in sorted(R):
    out = []
    for n, c in (('A', 'contactsA'), ('B', 'contacts')):
        t = R[k][c]; lo = min(t.values())
        if lo > .008: out.append(f'{n} NOTHING TOUCHES (lowest {lo:.3f})')
        s = [f'{a} {b:.3f}' for a, b in sorted(t.items()) if b < -.032]; h = [f'{a} {b:.3f}' for a, b in sorted(t.items()) if .012 < b < .062 and a[:4] in ('foot', 'hand', 'head', 'seat')]
        if s: out.append(f'{n} sinks: ' + ', '.join(s))
        if h: out.append(f'{n} hovers: ' + ', '.join(h))
    if out: print(k, '|', ' | '.join(out))
print(len(R), 'checked')