"""Extract 4 layers (skin, bones, muscles, safety) from Z-Anatomy Startup.blend into binary buffers + JSON index.

Run headless:
  blender.exe -b Startup.blend --python za_extract.py
"""
import bpy, json, os, re, struct

OUT_DIR = r"c:\projects\Phasy\.scratch\phasy\data\z-anatomy\build"
os.makedirs(OUT_DIR, exist_ok=True)

# Map each object to full collection paths
col_paths = {}
def walk_cols(col, prefix=""):
    cur = f"{prefix}/{col.name}" if prefix else col.name
    for o in col.objects:
        col_paths.setdefault(o.name, []).append(cur)
    for c in col.children:
        walk_cols(c, cur)
walk_cols(bpy.context.scene.collection)

def infer_side(name, min_x, max_x):
    if name.endswith('.l') or name.startswith('Left '):
        return 'L'
    if name.endswith('.r') or name.startswith('Right '):
        return 'R'
    cx = (min_x + max_x) / 2.0
    if abs(cx) > 0.015:
        return 'L' if cx > 0 else 'R'
    return 'M'

def is_bone(o, cols_str):
    if o.type != 'MESH' or re.search(r'\.(j|g)$', o.name):
        return False
    if '1: Skeletal system' not in cols_str:
        return False
    if any(k in cols_str for k in ('Auditory ossicles', 'Laryngeal cartilages')):
        return False
    nl = o.name.lower()
    if any(k in nl for k in ('cells of ethmoid', 'sinus of ', 'arytenoid cartilage', 'cricoid cartilage', 'thyroid cartilage', 'epiglott', 'corniculate', 'cuneiform cartilage', 'tracheal cartilage')):
        return False
    return len(o.data.polygons) > 1

def is_muscle(o, cols_str):
    if o.type != 'MESH' or re.search(r'\.(j|g)$', o.name):
        return False
    if '4: Muscular system' not in cols_str:
        return False
    if len(o.data.polygons) <= 1:
        return False
    nl = o.name.lower()
    if 'Bursae' in cols_str or 'bursa' in nl:
        return False
    if 'Tendon sheaths' in cols_str or 'tendon sheath' in nl:
        return False
    if 'Fascia' in cols_str and 'tensor fasciae latae' not in nl:
        return False
    if any(k in nl for k in ('retinaculum', 'ligament', 'septum', 'aponeurosis', 'trochlea', 'tendinous ring', 'tarsus', 'linea alba')):
        return False
    if any(k in nl for k in ('arytenoid', 'crico-arytenoid', 'cricothyroid', 'thyro-arytenoid', 'pharyngeal', 'palatopharyngeus', 'stylopharyngeus', 'levator palpebrae', 'genioglossus', 'hyoglossus', 'styloglossus', 'stapedius', 'tensor tympani', 'tensor veli', 'levator veli', 'uvulae', 'salpingopharyngeus', 'palatoglossus', 'chondroglossus', 'of tongue', 'superior longitudinal', 'inferior longitudinal')):
        return False
    if any(k in nl for k in ('rectus muscle', 'oblique muscle')) and not any(keep in nl for keep in ('abdominal', 'abdominis', 'femoris', 'capitis')):
        return False
    return True

def is_skin(o, cols_str):
    if o.type != 'MESH' or re.search(r'\.(j|g)$', o.name):
        return False
    if '9: Regions of human body' not in cols_str:
        return False
    if 'Skin appendages' in cols_str:
        return False
    return len(o.data.polygons) > 1

SAFETY_RULES = [
    (r'^(Left|Right) common carotid artery$', 'artery', 'neck_shoulder', '頸總動脈 — 前頸嚴禁深壓或拔罐'),
    (r'^Internal carotid artery\.[lr]$', 'artery', 'neck_shoulder', '頸內動脈 — 前頸深層血管，嚴禁深壓'),
    (r'^External carotid artery\.[lr]$', 'artery', 'neck_shoulder', '頸外動脈 — 前頸及下顎角血管，嚴禁深壓'),
    (r'^Internal jugular vein\.[lr]$', 'vein', 'neck_shoulder', '頸內靜脈 — 胸鎖乳突肌深層，禁止重壓'),
    (r'^External jugular vein\.[lr]$', 'vein', 'neck_shoulder', '頸外靜脈 — 頸側淺層靜脈，避免直接拔罐'),
    (r'^(Left|Right) subclavian artery$', 'artery', 'neck_shoulder', '鎖骨下動脈 — 鎖骨上方窩（斜角肌間隙），禁止深壓或拔罐'),
    (r'^(Left|Right) subclavian vein$', 'vein', 'neck_shoulder', '鎖骨下靜脈 — 鎖骨下方敏感血管'),
    (r'^Vertebral artery\.[lr]$', 'artery', 'neck_shoulder', '椎動脈 — 頸椎深層供血動脈，切勿猛力按壓上頸'),
    (r'brachial plexus\.[lr]$', 'nerve', 'neck_shoulder', '臂神經叢 — 斜角肌間隙及鎖骨上窩，按壓易引致手臂麻痺觸電'),
    (r'^Vagus nerve \(X\)\.[lr]$', 'nerve', 'neck_shoulder', '迷走神經 — 前頸動脈鞘內，嚴禁深壓'),
    (r'^Accessory nerve \(XI\)\.[lr]$', 'nerve', 'neck_shoulder', '副神經 — 頸後三角淺層，避免用力滑按'),
    (r'^Facial nerve \(VII\)\.[lr]$', 'nerve', 'tmj', '面神經 — 耳前及腮腺區淺層，下顎檢查須輕觸'),
    (r'^Superficial temporal artery\.[lr]$', 'artery', 'tmj', '淺顳動脈 — 太陽穴淺層動脈，按壓避開搏動處'),
    (r'^Facial artery\.[lr]$', 'artery', 'tmj', '面動脈 — 下顎骨邊緣搏動處，避免深壓'),
    (r'^Suprascapular nerve\.[lr]$', 'nerve', 'neck_shoulder', '肩胛上神經 — 肩胛切跡附近，避免猛壓骨緣'),
    (r'^Axillary artery\.[lr]$', 'artery', 'neck_shoulder', '腋動脈 — 腋窩深處，嚴禁深壓或拔罐'),
    (r'^Axillary nerve\.[lr]$', 'nerve', 'neck_shoulder', '腋神經 — 肩關節後外側下方，避免深壓'),
    (r'^Kidney\.[lr]$', 'organ', 'lower_back', '腎臟區 — 下肋骨下方腰側，嚴禁重擊或於肋下深壓'),
    (r'^Abdominal aorta$', 'artery', 'lower_back', '腹主動脈 — 腹部深層大動脈，切勿向腹腔深壓'),
    (r'^Inferior vena cava \(abdominal part\)$', 'vein', 'lower_back', '下腔靜脈 — 腹部深層大靜脈'),
    (r'^Sciatic nerve\.[lr]$', 'nerve', 'hips_glutes', '坐骨神經 — 梨狀肌下方穿出，出現腿部麻痺或觸電感須即時減力'),
    (r'^Superior gluteal artery\.[lr]$', 'artery', 'hips_glutes', '臀上動脈 — 梨狀肌上緣血管'),
    (r'^Superior gluteal nerve\.[lr]$', 'nerve', 'hips_glutes', '臀上神經 — 臀中肌深層神經'),
    (r'^Inferior gluteal artery\.[lr]$', 'artery', 'hips_glutes', '臀下動脈 — 梨狀肌下緣血管'),
    (r'^Femoral artery\.[lr]$', 'artery', 'hips_glutes', '股動脈 — 腹股溝（鼠蹊部）大動脈，嚴禁深壓或拔罐'),
    (r'^Femoral vein\.[lr]$', 'vein', 'hips_glutes', '股靜脈 — 腹股溝血管，嚴禁深壓'),
    (r'^Femoral nerve\.[lr]$', 'nerve', 'hips_glutes', '股神經 — 腹股溝神經，避免直接壓迫'),
]

def match_safety(o):
    if o.type not in ('MESH', 'CURVE') or re.search(r'\.(j|g)$', o.name):
        return None
    for pat, kind, region, note in SAFETY_RULES:
        if re.search(pat, o.name):
            return (kind, region, note)
    return None

def extract_mesh(dg, o):
    ev = o.evaluated_get(dg)
    me = ev.to_mesh()
    if me is None or len(me.vertices) == 0 or len(me.polygons) == 0:
        if me is not None:
            ev.to_mesh_clear()
        return None
    me.calc_loop_triangles()
    mw = o.matrix_world
    flip = mw.determinant() < 0
    # Convert Blender (x, y, z) -> Three.js Y-up (x, z, -y)
    verts = []
    min_b = [1e9, 1e9, 1e9]
    max_b = [-1e9, -1e9, -1e9]
    for v in me.vertices:
        p = mw @ v.co
        tx, ty, tz = p.x, p.z, -p.y
        verts.extend((tx, ty, tz))
        if tx < min_b[0]: min_b[0] = tx
        if ty < min_b[1]: min_b[1] = ty
        if tz < min_b[2]: min_b[2] = tz
        if tx > max_b[0]: max_b[0] = tx
        if ty > max_b[1]: max_b[1] = ty
        if tz > max_b[2]: max_b[2] = tz
    tris = []
    for lt in me.loop_triangles:
        a, b, c = lt.vertices[0], lt.vertices[1], lt.vertices[2]
        if flip:
            tris.extend((a, c, b))
        else:
            tris.extend((a, b, c))
    ev.to_mesh_clear()
    if not tris:
        return None
    return verts, tris, min_b, max_b

dg = bpy.context.evaluated_depsgraph_get()
bin_path = os.path.join(OUT_DIR, "za_extracted.bin")
idx_path = os.path.join(OUT_DIR, "za_extracted.json")

layers = {'skin': [], 'bones': [], 'muscles': [], 'safety': []}
brachial_groups = {'L': None, 'R': None}

with open(bin_path, 'wb') as bf:
    def write_chunk(verts, tris):
        v_off = bf.tell()
        bf.write(struct.pack(f'<{len(verts)}f', *verts))
        i_off = bf.tell()
        bf.write(struct.pack(f'<{len(tris)}I', *tris))
        return v_off, len(verts) // 3, i_off, len(tris)

    for o in sorted(bpy.data.objects, key=lambda x: x.name):
        cols = col_paths.get(o.name, [c.name for c in o.users_collection])
        cols_str = ' | '.join(cols)

        safety_hit = match_safety(o)
        if safety_hit:
            res = extract_mesh(dg, o)
            if res:
                verts, tris, mn, mx = res
                side = infer_side(o.name, mn[0], mx[0])
                kind, region, note = safety_hit
                if 'brachial plexus' in o.name.lower():
                    grp = brachial_groups[side]
                    if grp is None:
                        brachial_groups[side] = {
                            'verts': list(verts), 'tris': list(tris),
                            'mn': list(mn), 'mx': list(mx),
                            'kind': kind, 'region': region, 'note': note, 'side': side, 'sources': [o.name]
                        }
                    else:
                        base = len(grp['verts']) // 3
                        grp['verts'].extend(verts)
                        grp['tris'].extend(t + base for t in tris)
                        grp['mn'] = [min(grp['mn'][k], mn[k]) for k in range(3)]
                        grp['mx'] = [max(grp['mx'][k], mx[k]) for k in range(3)]
                        grp['sources'].append(o.name)
                else:
                    v_off, v_cnt, i_off, i_cnt = write_chunk(verts, tris)
                    layers['safety'].append({
                        'za_name': o.name, 'side': side, 'kind': kind, 'region': region, 'note': note,
                        'v_off': v_off, 'v_cnt': v_cnt, 'i_off': i_off, 'i_cnt': i_cnt,
                        'bounds_min': [round(x, 4) for x in mn], 'bounds_max': [round(x, 4) for x in mx],
                    })
            continue

        layer = None
        if is_skin(o, cols_str):
            layer = 'skin'
        elif is_bone(o, cols_str):
            layer = 'bones'
        elif is_muscle(o, cols_str):
            layer = 'muscles'
        if not layer:
            continue

        res = extract_mesh(dg, o)
        if not res:
            continue
        verts, tris, mn, mx = res
        side = infer_side(o.name, mn[0], mx[0])
        v_off, v_cnt, i_off, i_cnt = write_chunk(verts, tris)
        entry = {
            'za_name': o.name, 'side': side,
            'v_off': v_off, 'v_cnt': v_cnt, 'i_off': i_off, 'i_cnt': i_cnt,
            'bounds_min': [round(x, 4) for x in mn], 'bounds_max': [round(x, 4) for x in mx],
        }
        layers[layer].append(entry)

    # Flush grouped brachial plexus L & R
    for side in ('L', 'R'):
        grp = brachial_groups[side]
        if grp:
            v_off, v_cnt, i_off, i_cnt = write_chunk(grp['verts'], grp['tris'])
            layers['safety'].append({
                'za_name': f"Brachial plexus.{side.lower()}", 'side': side,
                'kind': grp['kind'], 'region': grp['region'], 'note': grp['note'],
                'sources': grp['sources'],
                'v_off': v_off, 'v_cnt': v_cnt, 'i_off': i_off, 'i_cnt': i_cnt,
                'bounds_min': [round(x, 4) for x in grp['mn']], 'bounds_max': [round(x, 4) for x in grp['mx']],
            })

meta = {
    'source': 'Z-Anatomy Startup.blend (CC BY-SA 4.0, derived from BodyParts3D)',
    'coords': 'Three.js Y-up metres (+X=left, +Y=up, +Z=front)',
    'counts': {k: len(v) for k, v in layers.items()},
    'triangles': {k: sum(x['i_cnt'] // 3 for x in v) for k, v in layers.items()},
    'layers': layers,
}
with open(idx_path, 'w', encoding='utf-8') as f:
    json.dump(meta, f, indent=1, ensure_ascii=False)

# Print diagnostics for axis/side verification
print("EXTRACT_COUNTS:", meta['counts'])
print("EXTRACT_TRIS:", meta['triangles'])
for check in ['Mandible', 'Sacrum', 'Hip bone.r', 'Hip bone.l', 'Spinalis capitis muscle.r', 'Splenius capitis muscle.r', 'Iliocostalis colli muscle', 'Iliocostalis colli muscle.r', 'Multifidus lumborum muscle.r']:
    for k, arr in layers.items():
        for x in arr:
            if x['za_name'] == check:
                print(f"DIAG {k:8s} {check:30s} side={x['side']} min={x['bounds_min']} max={x['bounds_max']} tris={x['i_cnt']//3}")
