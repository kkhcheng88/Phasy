/**
 * Build lightweight, mobile-friendly Z-Anatomy 3D GLB + JSON mesh-ID manifest.
 * Reads za_extracted.bin + za_extracted.json produced by Blender 4.2 (za_extract.py).
 *
 * Output:
 *   - c:\projects\Phasy\assets\3d\z-anatomy.glb
 *   - c:\projects\Phasy\assets\3d\z-anatomy-manifest.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const HERE = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/i, '$1');
const BP_NM = path.resolve(HERE, '..', '..', 'bodyparts3d', 'build', 'node_modules');
const nmUrl = (rel) => pathToFileURL(path.join(BP_NM, rel)).href;

const { Document, NodeIO } = await import(nmUrl('@gltf-transform/core/dist/index.js'));
const { KHRMeshQuantization, EXTMeshoptCompression } = await import(nmUrl('@gltf-transform/extensions/dist/index.js'));
const { quantize, reorder, meshopt } = await import(nmUrl('@gltf-transform/functions/dist/index.js'));
const { MeshoptSimplifier, MeshoptEncoder } = await import(nmUrl('meshoptimizer/index.js'));

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;

const REPO_ROOT = path.resolve(HERE, '..', '..', '..', '..', '..');
const OUT_DIR = path.join(REPO_ROOT, 'assets', '3d');
fs.mkdirSync(OUT_DIR, { recursive: true });
const OUT_GLB = path.join(OUT_DIR, 'z-anatomy.glb');
const OUT_MANIFEST = path.join(OUT_DIR, 'z-anatomy-manifest.json');

const extracted = JSON.parse(fs.readFileSync(path.join(HERE, 'za_extracted.json'), 'utf8'));
const binBuf = fs.readFileSync(path.join(HERE, 'za_extracted.bin'));

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[()]/g, '')
    .replace(/\.[lr]$/i, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function makePartId(prefix, zaName, side, usedIds) {
  let base = `${prefix}-${slugify(zaName)}`;
  if (side === 'L' || side === 'R') base += `-${side.toLowerCase()}`;
  let id = base, n = 2;
  while (usedIds.has(id)) id = `${base}-${n++}`;
  usedIds.add(id);
  return id;
}

function readRawPart(entry) {
  const rawV = new Float32Array(binBuf.buffer, binBuf.byteOffset + entry.v_off, entry.v_cnt * 3);
  const rawI = new Uint32Array(binBuf.buffer, binBuf.byteOffset + entry.i_off, entry.i_cnt);
  // Weld exact duplicate vertices within this part
  const map = new Map();
  const pos = [];
  const remap = new Uint32Array(entry.v_cnt);
  for (let i = 0; i < entry.v_cnt; i++) {
    const x = rawV[i * 3], y = rawV[i * 3 + 1], z = rawV[i * 3 + 2];
    const k = `${Math.round(x * 1e5)},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`;
    let idx = map.get(k);
    if (idx === undefined) {
      idx = pos.length / 3;
      map.set(k, idx);
      pos.push(x, y, z);
    }
    remap[i] = idx;
  }
  const idx = [];
  for (let i = 0; i < rawI.length; i += 3) {
    const a = remap[rawI[i]], b = remap[rawI[i + 1]], c = remap[rawI[i + 2]];
    if (a !== b && b !== c && c !== a) idx.push(a, b, c);
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

function simplifyPart({ pos, idx }, errMM, lockBorder = false, targetRatio = 0) {
  if (idx.length <= 24) return { pos, idx };
  const flags = ['ErrorAbsolute'];
  if (lockBorder) flags.push('LockBorder');
  const targetCount = targetRatio > 0 ? Math.max(12, Math.floor((idx.length / 3) * targetRatio) * 3) : 0;
  const [s] = MeshoptSimplifier.simplify(idx, pos, 3, targetCount, errMM / 1000, flags);
  const ind = s.length >= 12 ? s : idx;
  const map = new Int32Array(pos.length / 3).fill(-1);
  const p = [];
  const ni = new Uint32Array(ind.length);
  for (let i = 0; i < ind.length; i++) {
    let m = map[ind[i]];
    if (m < 0) {
      m = map[ind[i]] = p.length / 3;
      p.push(pos[ind[i] * 3], pos[ind[i] * 3 + 1], pos[ind[i] * 3 + 2]);
    }
    ni[i] = m;
  }
  return { pos: new Float32Array(p), idx: ni };
}

function computeNormals({ pos, idx }) {
  const n = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
    const e1x = pos[b] - pos[a], e1y = pos[b + 1] - pos[a + 1], e1z = pos[b + 2] - pos[a + 2];
    const e2x = pos[c] - pos[a], e2y = pos[c + 1] - pos[a + 1], e2z = pos[c + 2] - pos[a + 2];
    const fx = e1y * e2z - e1z * e2y;
    const fy = e1z * e2x - e1x * e2z;
    const fz = e1x * e2y - e1y * e2x;
    n[a] += fx; n[a + 1] += fy; n[a + 2] += fz;
    n[b] += fx; n[b + 1] += fy; n[b + 2] += fz;
    n[c] += fx; n[c + 1] += fy; n[c + 2] += fz;
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
  }
  return n;
}

// Smooth normals across seam vertices sharing the same 3D position (for seamless skin patches!)
function smoothSeamNormals(P, N) {
  const acc = new Map();
  const nVerts = P.length / 3;
  for (let i = 0; i < nVerts; i++) {
    const k = `${Math.round(P[i * 3] * 1e4)},${Math.round(P[i * 3 + 1] * 1e4)},${Math.round(P[i * 3 + 2] * 1e4)}`;
    let v = acc.get(k);
    if (!v) { v = [0, 0, 0]; acc.set(k, v); }
    v[0] += N[i * 3]; v[1] += N[i * 3 + 1]; v[2] += N[i * 3 + 2];
  }
  for (let i = 0; i < nVerts; i++) {
    const k = `${Math.round(P[i * 3] * 1e4)},${Math.round(P[i * 3 + 1] * 1e4)},${Math.round(P[i * 3 + 2] * 1e4)}`;
    const v = acc.get(k);
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    N[i * 3] = v[0] / l; N[i * 3 + 1] = v[1] / l; N[i * 3 + 2] = v[2] / l;
  }
}

function centerOf(min, max) {
  return [
    +((min[0] + max[0]) / 2).toFixed(4),
    +((min[1] + max[1]) / 2).toFixed(4),
    +((min[2] + max[2]) / 2).toFixed(4),
  ];
}

// Core 5-region muscle mapping definitions (matched against Z-Anatomy za_name)
const CORE_MUSCLE_SPECS = [
  // 1. Neck & Shoulder (頸肩)
  // NOTE: Upstream Z-Anatomy Startup.blend swaps the names of Ascending (Y=1.415..1.575, upper fibers)
  // and Descending (Y=1.120..1.414, lower fibers) trapezius. Mapped strictly by verified 3D geometry below!
  { id: 'm-trap-upper', region: 'neck_shoulder', nameZh: '斜方肌上部', nameEn: 'Upper trapezius (descending fibers)', layer: 'superficial', match: [/^Ascending part of trapezius muscle\./i], safety: ['accessory-nerve-xi', 'external-jugular-vein'], note: 'Upstream Z-Anatomy Startup.blend mislabels the upper (occiput-to-shoulder, Y=1.415..1.575m) fibers as "Ascending part of trapezius muscle"; mapped by verified 3D position.' },
  { id: 'm-trap-middle', region: 'neck_shoulder', nameZh: '斜方肌中部', nameEn: 'Middle trapezius (transverse fibers)', layer: 'superficial', match: [/^Transverse part of trapezius muscle\./i], safety: [] },
  { id: 'm-trap-lower', region: 'upper_back', nameZh: '斜方肌下部', nameEn: 'Lower trapezius (ascending fibers)', layer: 'superficial', match: [/^Descending part of trapezius muscle\./i], safety: [], note: 'Upstream Z-Anatomy Startup.blend mislabels the lower (T12-to-scapular-spine, Y=1.120..1.414m) fibers as "Descending part of trapezius muscle"; mapped by verified 3D position.' },
  { id: 'm-levator-scapulae', region: 'neck_shoulder', nameZh: '提肩胛肌', nameEn: 'Levator scapulae', layer: 'intermediate', match: [/^Levator scapulae\./i], safety: ['accessory-nerve-xi'] },
  { id: 'm-scm', region: 'neck_shoulder', nameZh: '胸鎖乳突肌', nameEn: 'Sternocleidomastoid', layer: 'superficial', match: [/^Sternocleidomastoid muscle\./i], safety: ['common-carotid-artery', 'internal-carotid-artery', 'external-carotid-artery', 'internal-jugular-vein', 'external-jugular-vein', 'vagus-nerve-x'] },
  { id: 'm-scalenes', region: 'neck_shoulder', nameZh: '斜角肌群（前／中／後）', nameEn: 'Scalene muscles (anterior, medius, posterior)', layer: 'deep', match: [/^Scalenus (anterior|medius|posterior) muscle\./i], safety: ['subclavian-artery', 'subclavian-vein', 'brachial-plexus', 'common-carotid-artery', 'internal-jugular-vein'] },
  { id: 'm-splenius-capitis', region: 'neck_shoulder', nameZh: '頭夾肌', nameEn: 'Splenius capitis', layer: 'intermediate', match: [/^Splenius capitis muscle\./i], safety: ['vertebral-artery'] },
  { id: 'm-splenius-cervicis', region: 'neck_shoulder', nameZh: '頸夾肌', nameEn: 'Splenius cervicis (colli)', layer: 'intermediate', match: [/^Splenius colli muscle\./i], safety: ['vertebral-artery'] },
  { id: 'm-suboccipitals', region: 'neck_shoulder', nameZh: '枕下肌群', nameEn: 'Suboccipital muscles', layer: 'deep', match: [/^(Obliquus (inferior|superior)|Rectus posterior (major|minor)) capitis muscle\./i], safety: ['vertebral-artery'] },
  { id: 'm-semispinalis-cervicis', region: 'neck_shoulder', nameZh: '頸半棘肌（配頭棘肌）', nameEn: 'Semispinalis cervicis & Spinalis capitis', layer: 'deep', match: [/^(Semispinalis colli|Spinalis capitis) muscle\./i], safety: ['vertebral-artery'], note: 'Z-Anatomy lacks a separate Semispinalis capitis mesh (only Spinalis capitis + Semispinalis colli). Legacy BodyParts3D fallback: FJ1538 (R) / FJ1538M (L).' },
  { id: 'm-longissimus-capitis-cervicis', region: 'neck_shoulder', nameZh: '頭／頸最長肌', nameEn: 'Longissimus capitis & cervicis', layer: 'deep', match: [/^Longissimus (capitis|colli) muscle\./i], safety: ['vertebral-artery'] },
  { id: 'm-iliocostalis-cervicis', region: 'neck_shoulder', nameZh: '頸髂肋肌', nameEn: 'Iliocostalis cervicis (colli)', layer: 'deep', match: [/^Iliocostalis colli muscle(\.r)?$/i], safety: [] },
  { id: 'm-supraspinatus', region: 'neck_shoulder', nameZh: '棘上肌', nameEn: 'Supraspinatus', layer: 'deep', match: [/^Supraspinatus muscle\./i], safety: ['suprascapular-nerve'] },
  { id: 'm-infraspinatus', region: 'neck_shoulder', nameZh: '棘下肌', nameEn: 'Infraspinatus', layer: 'superficial', match: [/^Infraspinatus muscle\./i], safety: ['suprascapular-nerve'] },
  { id: 'm-teres-minor', region: 'neck_shoulder', nameZh: '小圓肌', nameEn: 'Teres minor', layer: 'intermediate', match: [/^Teres minor muscle\./i], safety: ['axillary-nerve'] },
  { id: 'm-teres-major', region: 'neck_shoulder', nameZh: '大圓肌', nameEn: 'Teres major', layer: 'intermediate', match: [/^Teres major muscle\./i], safety: ['axillary-artery', 'axillary-nerve'] },
  { id: 'm-subscapularis', region: 'neck_shoulder', nameZh: '肩胛下肌', nameEn: 'Subscapularis', layer: 'deep', match: [/^Subscapularis muscle\./i], safety: ['axillary-artery', 'axillary-nerve'] },
  { id: 'm-deltoid', region: 'neck_shoulder', nameZh: '三角肌（前／中／後束）', nameEn: 'Deltoid (clavicular, acromial, spinal parts)', layer: 'superficial', match: [/^(Acromial|Clavicular|Scapular spinal) part of deltoid muscle\./i], safety: ['axillary-nerve'] },
  { id: 'm-pectoralis-major', region: 'neck_shoulder', nameZh: '胸大肌', nameEn: 'Pectoralis major', layer: 'superficial', match: [/pectoralis major muscle/i], safety: ['subclavian-vein', 'axillary-artery'] },
  { id: 'm-pectoralis-minor', region: 'neck_shoulder', nameZh: '胸小肌', nameEn: 'Pectoralis minor', layer: 'deep', match: [/^Pectoralis minor muscle\./i], safety: ['axillary-artery', 'brachial-plexus'] },

  // 2. Upper Back (上背)
  { id: 'm-rhomboids', region: 'upper_back', nameZh: '菱形肌（大／小菱形肌）', nameEn: 'Rhomboid major & minor', layer: 'intermediate', match: [/^Rhomboid (major|minor) muscle\./i], safety: [] },
  { id: 'm-latissimus-dorsi', region: 'upper_back', nameZh: '背闊肌', nameEn: 'Latissimus dorsi', layer: 'superficial', match: [/^Latissimus dorsi muscle\./i], safety: ['axillary-artery'] },
  { id: 'm-serratus-posterior-superior', region: 'upper_back', nameZh: '上後鋸肌', nameEn: 'Serratus posterior superior', layer: 'deep', match: [/^Serratus posterior superior muscle\./i], safety: [] },
  { id: 'm-serratus-anterior', region: 'upper_back', nameZh: '前鋸肌', nameEn: 'Serratus anterior', layer: 'intermediate', match: [/^Serratus anterior muscle\./i], safety: [] },
  { id: 'm-iliocostalis-thoracis', region: 'upper_back', nameZh: '胸髂肋肌', nameEn: 'Iliocostalis thoracis', layer: 'intermediate', match: [/^Iliocostalis thoracis muscle\./i], safety: [] },
  { id: 'm-longissimus-thoracis', region: 'upper_back', nameZh: '胸最長肌', nameEn: 'Longissimus thoracis', layer: 'intermediate', match: [/^Longissimus thoracis muscle\./i], safety: [] },
  { id: 'm-spinalis-thoracis', region: 'upper_back', nameZh: '胸棘肌', nameEn: 'Spinalis thoracis', layer: 'intermediate', match: [/^Spinalis thoracis muscle\./i], safety: [] },
  { id: 'm-semispinalis-thoracis', region: 'upper_back', nameZh: '胸半棘肌', nameEn: 'Semispinalis thoracis', layer: 'deep', match: [/^Semispinalis thoracis muscle\./i], safety: [] },
  { id: 'm-multifidus-thoracis', region: 'upper_back', nameZh: '胸多裂肌', nameEn: 'Multifidus thoracis', layer: 'deep', match: [/^Multifidus thoracis muscle\./i], safety: [] },

  // 3. Lower Back (下背)
  { id: 'm-quadratus-lumborum', region: 'lower_back', nameZh: '腰方肌', nameEn: 'Quadratus lumborum', layer: 'deep', match: [/^Quadratus lumborum muscle\./i], safety: ['kidney'] },
  { id: 'm-iliocostalis-lumborum', region: 'lower_back', nameZh: '腰髂肋肌', nameEn: 'Iliocostalis lumborum', layer: 'intermediate', match: [/^Iliocostalis lumborum muscle\./i], safety: ['kidney'] },
  { id: 'm-multifidus-lumborum', region: 'lower_back', nameZh: '腰多裂肌', nameEn: 'Multifidus lumborum', layer: 'deep', match: [/^Multifidus lumborum muscle\./i], safety: [], note: 'Z-Anatomy Multifidus lumborum stops ~12 mm above top of sacrum (~24 mm short of sacral surface). Legacy warped BodyParts3D 3.0 fallback available: FMA22878 (R) / FMA22879 (L).' },
  { id: 'm-serratus-posterior-inferior', region: 'lower_back', nameZh: '下後鋸肌', nameEn: 'Serratus posterior inferior', layer: 'intermediate', match: [/^Serratus posterior inferior muscle\./i], safety: ['kidney'] },
  { id: 'm-psoas-major', region: 'lower_back', nameZh: '腰大肌', nameEn: 'Psoas major', layer: 'deep', match: [/^Psoas major\./i], safety: ['abdominal-aorta', 'inferior-vena-cava', 'kidney'] },
  { id: 'm-iliacus', region: 'lower_back', nameZh: '髂肌', nameEn: 'Iliacus', layer: 'deep', match: [/^Iliacus muscle\./i], safety: ['femoral-nerve', 'femoral-artery'] },
  { id: 'm-rectus-abdominis', region: 'lower_back', nameZh: '腹直肌', nameEn: 'Rectus abdominis', layer: 'superficial', match: [/^Rectus abdominis muscle\./i], safety: ['abdominal-aorta'] },
  { id: 'm-external-oblique', region: 'lower_back', nameZh: '腹外斜肌', nameEn: 'External abdominal oblique', layer: 'superficial', match: [/^External abdominal oblique muscle\./i], safety: [] },
  { id: 'm-internal-oblique', region: 'lower_back', nameZh: '腹內斜肌', nameEn: 'Internal abdominal oblique', layer: 'intermediate', match: [/^Internal abdominal oblique muscle\./i], safety: [] },
  { id: 'm-transversus-abdominis', region: 'lower_back', nameZh: '腹橫肌', nameEn: 'Transversus abdominis', layer: 'deep', match: [/^Transversus abdominis muscle\./i], safety: ['abdominal-aorta'] },

  // 4. Hips & Glutes (髖臀)
  { id: 'm-gluteus-maximus', region: 'hips_glutes', nameZh: '臀大肌', nameEn: 'Gluteus maximus', layer: 'superficial', match: [/^Gluteus maximus muscle\./i], safety: ['sciatic-nerve', 'inferior-gluteal-artery'] },
  { id: 'm-gluteus-medius', region: 'hips_glutes', nameZh: '臀中肌', nameEn: 'Gluteus medius', layer: 'intermediate', match: [/^Gluteus medius muscle\./i], safety: ['superior-gluteal-artery', 'superior-gluteal-nerve'] },
  { id: 'm-gluteus-minimus', region: 'hips_glutes', nameZh: '臀小肌', nameEn: 'Gluteus minimus', layer: 'deep', match: [/^Gluteus minimus muscle\./i], safety: ['superior-gluteal-artery', 'superior-gluteal-nerve', 'sciatic-nerve'] },
  { id: 'm-piriformis', region: 'hips_glutes', nameZh: '梨狀肌', nameEn: 'Piriformis', layer: 'deep', match: [/^Piriformis muscle\./i], safety: ['sciatic-nerve', 'superior-gluteal-artery', 'inferior-gluteal-artery'] },
  { id: 'm-tensor-fasciae-latae', region: 'hips_glutes', nameZh: '闊筋膜張肌', nameEn: 'Tensor fasciae latae', layer: 'superficial', match: [/^Tensor fasciae latae\./i], safety: [] },
  { id: 'm-obturator-internus', region: 'hips_glutes', nameZh: '閉孔內肌', nameEn: 'Obturator internus', layer: 'deep', match: [/^Obturator internus\./i], safety: ['sciatic-nerve'] },
  { id: 'm-gemelli', region: 'hips_glutes', nameZh: '上下孖肌', nameEn: 'Superior & inferior gemellus', layer: 'deep', match: [/^(Superior|Inferior) gemellus muscle\./i], safety: ['sciatic-nerve'] },
  { id: 'm-quadratus-femoris', region: 'hips_glutes', nameZh: '股方肌', nameEn: 'Quadratus femoris', layer: 'deep', match: [/^Quadratus femoris muscle\./i], safety: ['sciatic-nerve'] },
  { id: 'm-pectineus', region: 'hips_glutes', nameZh: '恥骨肌', nameEn: 'Pectineus', layer: 'superficial', match: [/^Pectineus muscle\./i], safety: ['femoral-artery', 'femoral-vein', 'femoral-nerve'] },
  { id: 'm-rectus-femoris', region: 'hips_glutes', nameZh: '股直肌', nameEn: 'Rectus femoris', layer: 'superficial', match: [/^Rectus femoris muscle\./i], safety: ['femoral-nerve'] },

  // 5. TMJ / Jaw (顳顎)
  { id: 'm-masseter', region: 'tmj', nameZh: '咬肌（淺層／深層）', nameEn: 'Masseter (superficial & deep parts)', layer: 'superficial', match: [/^(Superficial|Deep) part of masseter\./i], safety: ['facial-nerve-vii', 'facial-artery'] },
  { id: 'm-temporalis', region: 'tmj', nameZh: '顳肌', nameEn: 'Temporalis', layer: 'superficial', match: [/^Temporalis muscle\./i], safety: ['superficial-temporal-artery'] },
  { id: 'm-lateral-pterygoid', region: 'tmj', nameZh: '翼外肌（上／下頭）', nameEn: 'Lateral pterygoid (superior & inferior heads)', layer: 'deep', match: [/^(Superior|Inferior) head of lateral pterygoid muscle\./i], safety: ['facial-nerve-vii'] },
  { id: 'm-medial-pterygoid', region: 'tmj', nameZh: '翼內肌', nameEn: 'Medial pterygoid', layer: 'deep', match: [/^Medial pterygoid muscle\./i], safety: ['facial-artery'] },
  { id: 'm-digastric', region: 'tmj', nameZh: '二腹肌', nameEn: 'Digastric (anterior & posterior bellies)', layer: 'intermediate', match: [/^(Anterior|Posterior) belly of digastric muscle\./i], safety: ['facial-artery', 'external-carotid-artery'] },
  { id: 'm-mylohyoid', region: 'tmj', nameZh: '下顎舌骨肌', nameEn: 'Mylohyoid', layer: 'deep', match: [/^Mylohyoid muscle\./i], safety: ['facial-artery'] },
  { id: 'm-buccinator', region: 'tmj', nameZh: '頰肌', nameEn: 'Buccinator', layer: 'intermediate', match: [/^Bucinator\./i], safety: ['facial-artery', 'facial-nerve-vii'] },
];

const CORE_MUSCLE_REGEXES = CORE_MUSCLE_SPECS.flatMap(s => s.match);
const isCoreMuscleName = (name) => CORE_MUSCLE_REGEXES.some(re => re.test(name));

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene('z-anatomy');

const usedIds = new Set();
const layerStats = {};
const manifestLayers = {};

const LAYER_CONFIG = {
  skin:    { prefix: 'sk', errMM: 0.35, lockBorder: true,  smoothSeams: true  },
  bones:   { prefix: 'bn', errMM: 0.45, lockBorder: false, smoothSeams: false },
  muscles: { prefix: 'mu', errMM: 0.70, coreErrMM: 0.35, lockBorder: false, smoothSeams: false },
  safety:  { prefix: 'sf', errMM: 0.15, lockBorder: false, smoothSeams: false },
};

for (const layerName of ['skin', 'bones', 'muscles', 'safety']) {
  const cfg = LAYER_CONFIG[layerName];
  const list = extracted.layers[layerName];
  const P = [], N = [], I = [], ID = [];
  const partsOut = [];
  let base = 0, srcTris = 0;

  list.forEach((entry, k) => {
    const raw = readRawPart(entry);
    srcTris += raw.idx.length / 3;
    const err = (layerName === 'muscles' && isCoreMuscleName(entry.za_name)) ? cfg.coreErrMM : cfg.errMM;
    const g = simplifyPart(raw, err, cfg.lockBorder);
    const n = computeNormals(g);
    for (let i = 0; i < g.pos.length; i++) { P.push(g.pos[i]); N.push(n[i]); }
    for (let i = 0; i < g.pos.length / 3; i++) ID.push(k);
    for (const v of g.idx) I.push(v + base);
    base += g.pos.length / 3;

    const id = makePartId(cfg.prefix, entry.za_name, entry.side, usedIds);
    const partMeta = {
      id,
      partIndex: k,
      za_name: entry.za_name,
      side: entry.side,
      tris: g.idx.length / 3,
      bounds: { min: entry.bounds_min, max: entry.bounds_max, center: centerOf(entry.bounds_min, entry.bounds_max) },
    };
    if (layerName === 'safety') {
      partMeta.kind = entry.kind;
      partMeta.region = entry.region;
      partMeta.avoidNoteZh = entry.note;
    }
    partsOut.push(partMeta);
  });

  if (cfg.smoothSeams) smoothSeamNormals(P, N);

  const prim = doc.createPrimitive()
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(P)).setBuffer(buffer))
    .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(N)).setBuffer(buffer))
    .setAttribute('_PART', doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(ID)).setBuffer(buffer))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(I)).setBuffer(buffer));

  const node = doc.createNode(layerName).setMesh(doc.createMesh(layerName).addPrimitive(prim));
  // Store lightweight per-part extras right on the GLB node for runtime lookup
  node.setExtras({
    parts: partsOut.map(p => {
      const compact = { id: p.id, name: p.za_name, side: p.side };
      if (p.kind) { compact.kind = p.kind; compact.region = p.region; }
      return compact;
    }),
  });
  scene.addChild(node);

  manifestLayers[layerName] = partsOut;
  layerStats[layerName] = {
    parts: partsOut.length,
    srcTriangles: Math.round(srcTris),
    triangles: I.length / 3,
    vertices: base,
  };
}

// Quantize + Meshopt compress
doc.createExtension(KHRMeshQuantization).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true);
await doc.transform(
  reorder({ encoder: MeshoptEncoder }),
  quantize({ pattern: /^(POSITION|NORMAL)$/, quantizePosition: 14, quantizeNormal: 8 }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
);

const io = new NodeIO()
  .registerExtensions([KHRMeshQuantization, EXTMeshoptCompression])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await io.write(OUT_GLB, doc);
const glbBytes = fs.statSync(OUT_GLB).size;

// Assemble Core 5-Region catalog
const muscleParts = manifestLayers.muscles;
const safetyParts = manifestLayers.safety;
const boneParts = manifestLayers.bones;

const coreRegions = {
  neck_shoulder: { nameZh: '頸肩', muscles: [] },
  upper_back:    { nameZh: '上背', muscles: [] },
  lower_back:    { nameZh: '下背', muscles: [] },
  hips_glutes:   { nameZh: '髖臀', muscles: [] },
  tmj:           { nameZh: '顳顎（下顎）', muscles: [] },
};

let missingSpecs = [];
for (const spec of CORE_MUSCLE_SPECS) {
  const hits = muscleParts.filter(p => spec.match.some(re => re.test(p.za_name)));
  const L = hits.filter(h => h.side === 'L');
  const R = hits.filter(h => h.side === 'R');
  if (L.length === 0 || R.length === 0) missingSpecs.push({ id: spec.id, L: L.length, R: R.length });

  const safetyIds = { L: [], R: [], M: [] };
  for (const sKey of spec.safety) {
    for (const sp of safetyParts) {
      if (sp.id.includes(sKey)) safetyIds[sp.side].push(sp.id);
    }
  }

  const mergeBounds = (arr) => {
    if (!arr.length) return null;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const x of arr) {
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], x.bounds.min[i]);
        max[i] = Math.max(max[i], x.bounds.max[i]);
      }
    }
    return { min, max, center: centerOf(min, max) };
  };

  coreRegions[spec.region].muscles.push({
    muscleId: spec.id,
    nameZh: spec.nameZh,
    nameEn: spec.nameEn,
    layer: spec.layer,
    meshes: { L: L.map(x => x.id), R: R.map(x => x.id) },
    partIndices: { L: L.map(x => x.partIndex), R: R.map(x => x.partIndex) },
    zaNames: { L: L.map(x => x.za_name), R: R.map(x => x.za_name) },
    bounds: { L: mergeBounds(L), R: mergeBounds(R) },
    safetyAvoidIds: safetyIds,
    ...(spec.note ? { note: spec.note } : {}),
  });
}

// Key Bony Landmarks for tactile orientation across all 5 core regions
const LANDMARK_PATTERNS = [
  { id: 'lm-occipital', nameZh: '枕骨（後腦骨下緣）', regions: ['neck_shoulder', 'tmj'], re: /^Occipital bone$/i },
  { id: 'lm-temporal', nameZh: '顳骨（耳前／乳突）', regions: ['tmj', 'neck_shoulder'], re: /^Temporal bone\./i },
  { id: 'lm-zygomatic', nameZh: '顴骨', regions: ['tmj'], re: /^Zygomatic bone\./i },
  { id: 'lm-mandible', nameZh: '下顎骨（下顎角／髁突）', regions: ['tmj'], re: /^Mandible$/i },
  { id: 'lm-c7', nameZh: '第七頸椎（低頭頸後最凸骨頭）', regions: ['neck_shoulder', 'upper_back'], re: /^Vertebra C7$/i },
  { id: 'lm-cervical', nameZh: '頸椎 C1–C6', regions: ['neck_shoulder'], re: /^(Atlas \(C1\)|Axis \(C2\)|Vertebra C[3-6])$/i },
  { id: 'lm-clavicle', nameZh: '鎖骨', regions: ['neck_shoulder'], re: /^Clavicle\./i },
  { id: 'lm-scapula', nameZh: '肩胛骨（肩胛岡／內側緣／下角）', regions: ['neck_shoulder', 'upper_back'], re: /^Scapula\./i },
  { id: 'lm-sternum', nameZh: '胸骨', regions: ['neck_shoulder'], re: /^(Manubrium|Body|Xiphoid process) of sternum$/i },
  { id: 'lm-rib12', nameZh: '第十二肋骨（最下方肋骨）', regions: ['lower_back'], re: /^Twelfth rib\./i },
  { id: 'lm-thoracic', nameZh: '胸椎 T1–T12', regions: ['upper_back'], re: /^Vertebra T\d+$/i },
  { id: 'lm-lumbar', nameZh: '腰椎 L1–L5', regions: ['lower_back'], re: /^Vertebra L[1-5]$/i },
  { id: 'lm-sacrum', nameZh: '薦骨（尾龍骨上方三角骨）', regions: ['lower_back', 'hips_glutes'], re: /^Sacrum$/i },
  { id: 'lm-hip-bone', nameZh: '髂骨／骨盆（髂嵴上緣）', regions: ['lower_back', 'hips_glutes'], re: /^Hip bone\./i },
  { id: 'lm-femur', nameZh: '股骨（大轉子）', regions: ['hips_glutes'], re: /^Femur\./i },
  { id: 'lm-humerus', nameZh: '肱骨', regions: ['neck_shoulder'], re: /^Humerus\./i },
];

const bonyLandmarks = LANDMARK_PATTERNS.map(lm => {
  const hits = boneParts.filter(b => lm.re.test(b.za_name));
  return {
    id: lm.id,
    nameZh: lm.nameZh,
    regions: lm.regions,
    meshes: hits.map(h => ({ id: h.id, partIndex: h.partIndex, za_name: h.za_name, side: h.side })),
  };
});

const manifest = {
  version: '2026-11-25',
  asset: {
    file: 'z-anatomy.glb',
    bytes: glbBytes,
    megabytes: +(glbBytes / (1024 * 1024)).toFixed(2),
    compression: ['KHR_mesh_quantization', 'EXT_meshopt_compression'],
    source: 'Z-Anatomy Startup.blend (derived from BodyParts3D)',
    license: 'CC BY-SA 4.0',
    attribution: 'Z-Anatomy (CC BY-SA 4.0), derived from BodyParts3D © The Database Center for Life Science (DBCLS).',
    coords: {
      units: 'metres',
      up: '+Y',
      front: '+Z',
      anatomicalLeft: '+X',
      anatomicalRight: '-X',
    },
    drawCalls: 4,
    totalTriangles: Object.values(layerStats).reduce((a, s) => a + s.triangles, 0),
    layerStats,
  },
  coreRegions,
  bonyLandmarks,
  safetyStructures: safetyParts,
  bodyparts3dFallbacks: [
    {
      muscleId: 'm-semispinalis-capitis',
      nameZh: '頭半棘肌',
      nameEn: 'Semispinalis capitis',
      region: 'neck_shoulder',
      status: 'missing-in-z-anatomy',
      zAnatomyWorkaround: 'Use Spinalis capitis (mu-spinalis-capitis-muscle-l/r) + Semispinalis colli (mu-semispinalis-colli-muscle-l/r) for upper posterior neck visuals, or fall back to legacy BodyParts3D 4.0.',
      legacyBp3dIds: { R: 'FJ1538', L: 'FJ1538M' },
    },
    {
      muscleId: 'm-multifidus-lumborum',
      nameZh: '腰多裂肌',
      nameEn: 'Multifidus lumborum',
      region: 'lower_back',
      status: 'present-with-minor-geometry-caveat',
      zAnatomyWorkaround: 'Present in Z-Anatomy (mu-multifidus-lumborum-muscle-l/r), visually usable for L1–L5 lumbar multifidus, though mesh stops ~12 mm above top of sacrum (~24 mm short of sacral surface).',
      legacyBp3dIds: { R: 'FMA22878', L: 'FMA22879' },
    },
  ],
  layers: {
    skin: manifestLayers.skin.map(({ id, partIndex, za_name, side, bounds }) => ({ id, partIndex, za_name, side, center: bounds.center })),
    bones: manifestLayers.bones.map(({ id, partIndex, za_name, side, bounds }) => ({ id, partIndex, za_name, side, center: bounds.center })),
    muscles: manifestLayers.muscles.map(({ id, partIndex, za_name, side, bounds }) => ({ id, partIndex, za_name, side, center: bounds.center })),
    safety: manifestLayers.safety.map(({ id, partIndex, za_name, side, kind, region, bounds }) => ({ id, partIndex, za_name, side, kind, region, center: bounds.center })),
  },
};

fs.writeFileSync(OUT_MANIFEST, JSON.stringify(manifest, null, 2), 'utf8');

console.log('=== Z-ANATOMY BUILD COMPLETE ===');
console.log(`GLB:      ${OUT_GLB} (${(glbBytes / 1024 / 1024).toFixed(2)} MB, ${glbBytes} bytes)`);
console.log(`Manifest: ${OUT_MANIFEST} (${(fs.statSync(OUT_MANIFEST).size / 1024).toFixed(1)} KB)`);
console.log('Layer stats:', JSON.stringify(layerStats, null, 2));
console.log('Total triangles:', manifest.asset.totalTriangles);
console.log('Core muscle groups mapped:', CORE_MUSCLE_SPECS.length, '| Missing L/R specs:', missingSpecs);
console.log('Bony landmarks mapped:', bonyLandmarks.filter(b => b.meshes.length > 0).length, '/', bonyLandmarks.length);
