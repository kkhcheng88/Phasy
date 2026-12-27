import json, re

inv = json.load(open(r'c:\projects\Phasy\.scratch\phasy\data\z-anatomy\inventory.json', encoding='utf-8'))
all_m = [m for m in inv['meshes'] if m['polys'] > 1 and not re.search(r'\.(j|g)$', m['name'])]

# 1. Check all Dorsal + Cervical + Cranial muscles
for sub in ['Cervical part of muscular system', 'Dorsal part of muscular system', 'Cranial part of muscular system']:
    items = [m['name'] for m in all_m if any(sub in c for c in m['cols']) and not re.search(r'\.(o|e)\d*[lr]$', m['name'])]
    print(f"\n=== {sub} ({len(items)}) ===")
    for n in sorted(items):
        if n.endswith('.r') or not re.search(r'\.[lr]$', n):
            print(" ", n)

# 2. Check Regions of human body subcollections
regions = [m for m in all_m if any('9: Regions of human body' in c for c in m['cols'])]
print(f"\n=== 9: Regions of human body ({len(regions)}) ===")
by_sub = {}
for r in regions:
    subcols = [c for c in r['cols'] if 'Bonus collection/Regions of human body' in c]
    key = subcols[0].replace('Scene Collection/Bonus collection/Regions of human body/', '') if subcols else 'ROOT'
    by_sub.setdefault(key, []).append((r['name'], r['polys']))
for k in sorted(by_sub):
    names = [x[0] for x in by_sub[k]]
    polys = sum(x[1] for x in by_sub[k])
    print(f"  {k} ({len(names)}, polys={polys}): {names[:5]}")
