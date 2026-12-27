import json, re

inv = json.load(open(r'c:\projects\Phasy\.scratch\phasy\data\z-anatomy\inventory.json', encoding='utf-8'))
all_m = [m for m in inv['meshes'] if m['polys'] > 1 and not re.search(r'\.(j|g)$', m['name'])]

# 1. Skeletal system breakdown
bones = [m for m in all_m if any('1: Skeletal system' in c for c in m['cols'])]
bone_cats = {}
for b in bones:
    subs = [c.split('Bonus collection/Skeletal system/')[1].split('/')[0] for c in b['cols'] if 'Bonus collection/Skeletal system/' in c]
    cat = subs[0] if subs else 'OTHER'
    bone_cats.setdefault(cat, []).append(b)

print("=== SKELETAL SYSTEM BREAKDOWN ===")
for cat, items in sorted(bone_cats.items()):
    print(f"  {cat:30s}: {len(items):3d} meshes, {sum(x['polys'] for x in items):7d} polys | e.g. {[x['name'] for x in items[:3]]}")

# 2. Muscular system breakdown (strictly muscles vs fascia/bursae/sheaths)
musc_all = [m for m in all_m if any('4: Muscular system' in c for c in m['cols'])]
def musc_kind(m):
    cols = ' | '.join(m['cols'])
    n = m['name'].lower()
    if 'Bursae' in cols or 'bursa' in n: return 'bursa'
    if 'Tendon sheaths' in cols or 'tendon sheath' in n: return 'tendon_sheath'
    if 'Fascia' in cols and 'tensor fasciae latae' not in n: return 'fascia'
    if any(k in n for k in ('retinaculum', 'ligament', 'septum', 'aponeurosis', 'trochlea', 'tendinous ring', 'tarsus', 'linea alba')): return 'connective'
    if any(k in n for k in ('arytenoid', 'crico-arytenoid', 'cricothyroid', 'thyro-arytenoid', 'pharyngeal', 'palatopharyngeus', 'stylopharyngeus', 'rectus muscle', 'oblique muscle', 'levator palpebrae', 'genioglossus', 'hyoglossus', 'styloglossus', 'stapedius', 'tensor tympani', 'tensor veli', 'levator veli', 'uvulae', 'salpingopharyngeus', 'palatoglossus', 'chondroglossus', 'vertical muscle of tongue', 'transverse muscle of tongue', 'superior longitudinal', 'inferior longitudinal')):
        # careful not to exclude abdominal oblique or obliquus capitis or rectus femoris/abdominis/capitis
        if not any(keep in n for keep in ('abdominal', 'abdominis', 'femoris', 'capitis')):
            return 'internal_eye_throat_tongue'
    return 'muscle'

by_kind = {}
for m in musc_all:
    by_kind.setdefault(musc_kind(m), []).append(m)

print("\n=== MUSCULAR SYSTEM BREAKDOWN ===")
for k, items in sorted(by_kind.items()):
    print(f"  {k:28s}: {len(items):3d} meshes, {sum(x['polys'] for x in items):7d} polys | e.g. {[x['name'] for x in items[:4]]}")

# 3. Skin (Regions of human body) excluding hairs & nails
regions = [m for m in all_m if any('9: Regions of human body' in c for c in m['cols'])]
skin_excl = [r for r in regions if any('Skin appendages' in c for c in r['cols'])]
skin_keep = [r for r in regions if not any('Skin appendages' in c for c in r['cols'])]
print(f"\n=== SKIN (9: Regions of human body) ===")
print(f"  Keep (skin patches): {len(skin_keep)} meshes, {sum(x['polys'] for x in skin_keep)} polys")
print(f"  Skip (hairs/nails):  {len(skin_excl)} meshes, {sum(x['polys'] for x in skin_excl)} polys -> {[x['name'] for x in skin_excl]}")
