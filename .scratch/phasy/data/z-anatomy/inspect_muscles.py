import json, re

d = json.load(open(r'c:\projects\Phasy\.scratch\phasy\data\z-anatomy\inventory.json', encoding='utf-8'))

muscles = [m for m in d['meshes'] if any('4: Muscular system' in c for c in m['cols']) and m['polys'] > 1 and not re.search(r'\.(j|g)$', m['name'])]
bones = [m for m in d['meshes'] if any('1: Skeletal system' in c for c in m['cols']) and m['polys'] > 1 and not re.search(r'\.(j|g)$', m['name'])]
regions = [m for m in d['meshes'] if any('9: Regions of human body' in c for c in m['cols']) and m['polys'] > 1 and not re.search(r'\.(j|g)$', m['name'])]

print(f"Muscular system meshes (polys>1): {len(muscles)}, total polys: {sum(m['polys'] for m in muscles)}")
print(f"Skeletal system meshes (polys>1): {len(bones)}, total polys: {sum(m['polys'] for m in bones)}")
print(f"Regions of human body meshes (polys>1): {len(regions)}, total polys: {sum(m['polys'] for m in regions)}")

# Check subcollections of Muscular system
subcats = {}
for m in muscles:
    for c in m['cols']:
        if 'Bonus collection/Muscular system/' in c:
            sub = c.split('Bonus collection/Muscular system/')[1].split('/')[0]
            subcats[sub] = subcats.get(sub, 0) + 1
print("\nMuscular system subcats:", subcats)

# Show Regions of human body samples
print("\nRegions of human body sample meshes (first 30):")
for r in regions[:30]:
    print(f"  {r['name']} (polys={r['polys']})")

# Check key 5-core-region muscle names
CORE_PATTERNS = {
    "neck_shoulder": [
        "trapezius", "levator scapulae", "sternocleidomastoid", "scalene", "splenius",
        "semispinalis", "suboccipital", "rectus capitis posterior", "obliquus capitis",
        "longissimus capitis", "longissimus cervicis", "iliocostalis cervicis",
        "supraspinatus", "infraspinatus", "teres minor", "teres major", "subscapularis",
        "deltoid", "pectoralis major", "pectoralis minor", "subclavius", "omohyoid", "platysma"
    ],
    "upper_back": [
        "rhomboid", "serratus posterior superior", "serratus anterior", "latissimus dorsi",
        "iliocostalis thoracis", "longissimus thoracis", "spinalis thoracis", "multifidus thoracis",
        "rotatores"
    ],
    "lower_back": [
        "quadratus lumborum", "iliocostalis lumborum", "multifidus lumborum",
        "serratus posterior inferior", "psoas major", "iliacus", "rectus abdominis",
        "external abdominal oblique", "internal abdominal oblique", "transversus abdominis"
    ],
    "hips_glutes": [
        "gluteus maximus", "gluteus medius", "gluteus minimus", "piriformis",
        "tensor fasciae latae", "obturator internus", "obturator externus",
        "superior gemellus", "inferior gemellus", "quadratus femoris", "pectineus", "sartorius", "rectus femoris"
    ],
    "tmj": [
        "masseter", "temporalis", "lateral pterygoid", "medial pterygoid", "digastric", "mylohyoid", "buccinator"
    ]
}

print("\n=== 5 CORE REGIONS MUSCLE MATCHING ===")
for reg, pats in CORE_PATTERNS.items():
    print(f"\n[{reg}]")
    for p in pats:
        hits = [m['name'] for m in muscles if p in m['name'].lower() and not any(x in m['name'].lower() for x in ('bursa', 'fascia', 'sheath', 'ligament', 'retinaculum'))]
        print(f"  {p:28s} -> {len(hits):2d}: {hits[:6]}")
