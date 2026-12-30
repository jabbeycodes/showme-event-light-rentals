#!/usr/bin/env python3
import pathlib,sys
root=pathlib.Path(__file__).resolve().parents[1]
bad=['do not own','will not pretend','partner-coordinated','separate quote line','coordinated through partners','one main vendor','one quote','handles your full event','complete event','illustrative scene','not one of our events']
hits=[]
for p in list(root.glob('*.html'))+[root/'llms.txt']:
    s=p.read_text(errors='ignore').lower()
    for b in bad:
        if b in s: hits.append(f'{p.name}: {b}')
print('\n'.join(hits) if hits else 'disclaimer guard clean')
sys.exit(1 if hits else 0)
