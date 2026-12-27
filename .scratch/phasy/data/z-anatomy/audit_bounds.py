import json

m = json.load(open(r'c:\projects\Phasy\assets\3d\z-anatomy-manifest.json', encoding='utf-8'))
for reg, rdata in m['coreRegions'].items():
    print(f"=== {reg} ===")
    for x in rdata['muscles']:
        b = x['bounds']['R']
        print(f"  {x['muscleId']:32s} X=[{b['min'][0]:+.3f}..{b['max'][0]:+.3f}] Y=[{b['min'][1]:.3f}..{b['max'][1]:.3f}] Z=[{b['min'][2]:+.3f}..{b['max'][2]:+.3f}] | {x['zaNames']['R']}")

# Also check sub-parts of multi-part muscles (e.g., superior vs inferior heads, gemelli, suboccipitals, deltoid parts)
print("\n=== SUB-PART BOUNDS CHECK ===")
by_name = {p['za_name']: p for p in m['layers']['muscles']}
pairs = [
    ('Ascending part of trapezius muscle.r', 'Descending part of trapezius muscle.r'),
    ('Serratus posterior superior muscle.r', 'Serratus posterior inferior muscle.r'),
    ('Superior gemellus muscle.r', 'Inferior gemellus muscle.r'),
    ('Obliquus superior capitis muscle.r', 'Obliquus inferior capitis muscle.r'),
    ('Rectus posterior major capitis muscle.r', 'Rectus posterior minor capitis muscle.r'),
    ('Superior head of lateral pterygoid muscle.r', 'Inferior head of lateral pterygoid muscle.r'),
    ('Rhomboid minor muscle.r', 'Rhomboid major muscle.r'),
    ('Gluteus maximus muscle.r', 'Gluteus medius muscle.r'),
    ('Gluteus medius muscle.r', 'Gluteus minimus muscle.r'),
    ('Scalenus anterior muscle.r', 'Scalenus posterior muscle.r'),
]
for a, b in pairs:
    ca, cb = by_name[a]['center'], by_name[b]['center']
    print(f"  {a:44s} center={ca}")
    print(f"  {b:44s} center={cb}")
    print()
