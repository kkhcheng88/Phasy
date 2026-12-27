import json, re

inv = json.load(open(r'c:\projects\Phasy\.scratch\phasy\data\z-anatomy\inventory.json', encoding='utf-8'))
bp = json.load(open(r'c:\projects\Phasy\.scratch\phasy\data\bodyparts3d\manifest.json', encoding='utf-8'))

all_m = [m for m in inv['meshes'] if m['polys'] > 1 and not re.search(r'\.(j|g)$', m['name'])]
muscles = [m for m in all_m if any('4: Muscular system' in c for c in m['cols'])]

print("=== CHECK MISSING / ALTERNATE NAMES ACROSS ALL 4569 MESHES ===")
for kw in ['tensor', 'lata', 'semispinalis', 'buccin', 'iliotibial', 'piriform', 'suboccipit', 'obliquus capitis', 'rectus posterior', 'multifidus', 'quadratus lumborum', 'masseter', 'temporalis', 'pterygoid', 'trapezius', 'levator', 'rhomboid', 'serratus', 'latissimus', 'erector', 'psoas', 'iliacus', 'gluteus']:
    hits = [m['name'] for m in all_m if kw in m['name'].lower() and not any(x in m['name'].lower() for x in ('bursa', 'sheath', 'insertion'))]
    if len(hits) <= 12:
        print(f"  {kw:20s} ({len(hits):2d}): {hits}")
    else:
        print(f"  {kw:20s} ({len(hits):2d}): {hits[:8]} ...")

print("\n=== CHECK BP3D FOR TFL / SEMISPINALIS CAPITIS / BUCCINATOR ===")
for kw in ['tensor', 'semispinalis', 'buccinator', 'iliocostalis']:
    hits = [(p['fj'], p['name'], p['side']) for p in bp if kw in p['name'].lower()]
    print(f"  BP3D {kw:15s}: {hits}")

print("\n=== CHECK MUSCLES WITHOUT .l / .r SUFFIX ===")
no_lr = [m['name'] for m in muscles if not re.search(r'\.(l|r)$', m['name']) and not any(x in m['name'].lower() for x in ('bursa', 'fascia', 'sheath', 'ligament', 'retinaculum', 'aponeurosis', 'tendon', 'septum'))]
print(f"  Count={len(no_lr)}: {no_lr[:40]}")

print("\n=== CHECK '9: Regions of human body' SUBCOLLECTIONS & TOTALS ===")
regions = [m for m in all_m if any('9: Regions of human body' in c for c in m['cols'])]
print(f"  Total region meshes: {len(regions)}, polys={sum(r['polys'] for r in regions)}")
# Check if any region meshes have hide_viewport or weird names
hidden_r = [r['name'] for r in regions if r['hide_viewport']]
print(f"  Hidden region meshes: {len(hidden_r)}")
print("  Sample region names:", [r['name'] for r in regions if any(k in r['name'].lower() for k in ('neck', 'back', 'lumbar', 'gluteal', 'scapular', 'shoulder', 'thorac', 'abdom', 'head', 'face', 'cheek', 'temporal', 'deltoid', 'vertebral', 'sacral'))][:40])
