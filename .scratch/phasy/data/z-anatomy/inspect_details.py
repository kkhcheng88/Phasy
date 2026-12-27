import json, re

inv = json.load(open(r'c:\projects\Phasy\.scratch\phasy\data\z-anatomy\inventory.json', encoding='utf-8'))
all_t = json.load(open(r'c:\projects\Phasy\.scratch\phasy\data\z-anatomy\inventory_all_types.json', encoding='utf-8'))

muscles = [m for m in inv['meshes'] if any('4: Muscular system' in c for c in m['cols']) and m['polys'] > 1 and not re.search(r'\.(j|g)$', m['name'])]

print("=== BROADER MUSCLE SEARCH ===")
for kw in ['scalen', 'occipit', 'capitis', 'colli', 'cervic', 'tensor', 'lata', 'buccin', 'semispinalis', 'spinalis', 'longissimus', 'iliocostalis', 'intercostal', 'pterygoid', 'sternocleido', 'splenius', 'multifidus', 'quadratus']:
    hits = [m['name'] for m in muscles if kw in m['name'].lower() and not any(x in m['name'].lower() for x in ('bursa', 'fascia', 'sheath', 'ligament'))]
    print(f"  {kw:15s}: {hits}")

print("\n=== SAFETY VESSELS / NERVES / KIDNEY (MESH + CURVE) ===")
safety_pats = [
    r'common carotid', r'internal carotid', r'external carotid', r'carotid sinus',
    r'internal jugular', r'external jugular',
    r'subclavian artery', r'subclavian vein', r'vertebral artery',
    r'brachial plexus', r'phrenic nerve', r'vagus nerve', r'accessory nerve',
    r'sciatic nerve', r'superior gluteal', r'inferior gluteal', r'pudendal nerve',
    r'femoral artery', r'femoral nerve', r'femoral vein',
    r'facial nerve', r'facial artery', r'trigeminal', r'superficial temporal artery',
    r'kidney', r'suprascapular nerve', r'axillary artery', r'axillary nerve',
    r'abdominal aorta', r'inferior vena cava', r'descending thoracic aorta'
]
for pat in safety_pats:
    hits = [(x['name'], x['type'], x['verts_or_splines']) for x in all_t['items'] if re.search(pat, x['name'], re.I) and not re.search(r'\.(j|g)$', x['name'])]
    if hits:
        print(f"  {pat:26s}: {hits[:8]}")

print("\n=== CHECK IF THERE IS A SINGLE SKIN MESH ===")
for x in all_t['items']:
    if re.search(r'skin|body|human|envelope|male|female|integument', x['name'], re.I) and not re.search(r'\.(j|g)$', x['name']):
        print(" ", x['name'], x['type'], x['verts_or_splines'], x['cols'][:2])
