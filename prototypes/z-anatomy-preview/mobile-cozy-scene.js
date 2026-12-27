import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh';
import { MeshoptDecoder } from 'meshopt-decoder';
import { MUSCLES_DATA } from './ux-demo-data.js';

THREE.Mesh.prototype.raycast = acceleratedRaycast;

// 3-step soft cel-shading gradient map (Ring Fit / Nintendo wellness style)
function makeToonRamp() {
  const data = new Uint8Array([
    158, 158, 158, 255, // soft shadow band (never harsh black)
    218, 218, 218, 255, // clean midtone
    255, 255, 255, 255, // bright warm highlight
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export async function createCozyToonScene(stageEl) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stageEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // Slightly narrower FOV (26°) removes close-up perspective head distortion so body proportions look natural!
  const camera = new THREE.PerspectiveCamera(26, 1, 0.02, 20);
  scene.add(camera);
  scene.add(new THREE.HemisphereLight(0xfffdf8, 0xb8c2d0, 1.25));
  const keyLight = new THREE.DirectionalLight(0xfff8ef, 1.45);
  keyLight.position.set(1.1, 1.5, 1.3);
  camera.add(keyLight);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.24;
  controls.maxDistance = 4.2;

  await MeshoptDecoder.ready;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const [gltf, manifest] = await Promise.all([
    loader.loadAsync('/assets/3d/z-anatomy.glb'),
    fetch('/assets/3d/z-anatomy-manifest.json').then(r => r.json()),
  ]);

  const root = gltf.scene;
  const skin = root.getObjectByName('skin');
  const bones = root.getObjectByName('bones');
  const muscles = root.getObjectByName('muscles');
  const safety = root.getObjectByName('safety');

  for (const m of [skin, bones, muscles, safety]) {
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
    m.geometry.boundsTree = new MeshBVH(m.geometry);
  }

  const toonRamp = makeToonRamp();
  // Sharper 3-step ramp for bones so vertebrae, clavicle & scapula ridges pop cleanly!
  const boneRamp = new THREE.DataTexture(new Uint8Array([112, 112, 112, 255, 194, 194, 194, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  boneRamp.minFilter = THREE.NearestFilter;
  boneRamp.magFilter = THREE.NearestFilter;
  boneRamp.needsUpdate = true;

  // --- Cel-shaded Skin (warm porcelain-peach figurine in solid mode; clean frosted pastel in see-through mode) ---
  const skinParts = skin.userData.parts;
  const skinState = new Uint8Array(skinParts.length * 4);
  const skinTex = new THREE.DataTexture(skinState, skinParts.length, 1, THREE.RGBAFormat);
  const uTime = { value: 0 };
  const uSolidSkin = { value: 1.0 };

  const skinMat = new THREE.MeshToonMaterial({
    gradientMap: toonRamp, transparent: false, depthWrite: true, side: THREE.FrontSide,
  });
  skinMat.onBeforeCompile = (sh) => {
    sh.uniforms.uState = { value: skinTex };
    sh.uniforms.uTime = uTime;
    sh.uniforms.uSolid = uSolidSkin;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float _part;\nuniform sampler2D uState;\nvarying vec4 vPart;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = texelFetch(uState, ivec2(int(_part + 0.5), 0), 0);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vPart;\nuniform float uTime;\nuniform float uSolid;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vPart.rgb;\ndiffuseColor.a = vPart.a;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float ndv = abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)));
        float outline = smoothstep(0.32, 0.14, ndv);
        if (uSolid > 0.5) {
          // Soft anime cel outline in warm cocoa
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.56, 0.36, 0.28), outline * 0.42);
          gl_FragColor.a = 1.0;
        } else {
          bool isHighlight = vPart.a > 0.44 && vPart.r > 0.85 && vPart.g < 0.65;
          if (isHighlight) {
            float pulse = 0.90 + 0.10 * sin(uTime * 3.2);
            gl_FragColor.rgb = gl_FragColor.rgb * pulse;
            gl_FragColor.a = clamp(vPart.a + outline * 0.22, 0.0, 0.92);
          } else {
            gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.68, 0.46, 0.36), outline * 0.38);
            gl_FragColor.a = clamp(vPart.a + outline * 0.26, 0.0, 0.92);
          }
        }`);
  };
  skin.material = skinMat;
  skin.renderOrder = 3;

  // --- Cel-shaded Bones (crisp storybook ink outline + clear warm bisque contrast!) ---
  const boneParts = bones.userData.parts;
  const boneState = new Uint8Array(boneParts.length * 4);
  const boneTex = new THREE.DataTexture(boneState, boneParts.length, 1, THREE.RGBAFormat);
  const boneMat = new THREE.MeshToonMaterial({ gradientMap: boneRamp });
  boneMat.onBeforeCompile = (sh) => {
    sh.uniforms.uState = { value: boneTex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float _part;\nuniform sampler2D uState;\nvarying vec4 vPart;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = texelFetch(uState, ivec2(int(_part + 0.5), 0), 0);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vPart;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vPart.rgb;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float bNdv = abs(dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)));
        float bInk = smoothstep(0.42, 0.16, bNdv);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.42, 0.33, 0.28), bInk * 0.55);`);
  };
  bones.material = boneMat;
  bones.renderOrder = 0;

  // --- Cel-shaded Muscles (cheerful mint-teal target + ultra-clean subtle ghost so bones stay sharp!) ---
  const muscleParts = muscles.userData.parts;
  const muscleState = new Uint8Array(muscleParts.length * 4);
  const muscleTex = new THREE.DataTexture(muscleState, muscleParts.length, 1, THREE.RGBAFormat);
  function makeMuscleToonMat(mode) {
    const mat = new THREE.MeshToonMaterial({
      gradientMap: toonRamp, side: THREE.DoubleSide,
      transparent: mode === 'ghost', depthWrite: mode === 'solid',
      opacity: mode === 'ghost' ? 0.065 : 1.0,
    });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uState = { value: muscleTex };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float _part;\nuniform sampler2D uState;\nvarying vec4 vPart;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = texelFetch(uState, ivec2(int(_part + 0.5), 0), 0);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec4 vPart;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          ${mode === 'solid' ? 'if (vPart.a < 0.9) discard;' : 'if (vPart.a < 0.05 || vPart.a >= 0.9) discard;'}
          diffuseColor.rgb = vPart.rgb;`);
    };
    return mat;
  }
  muscles.material = makeMuscleToonMat('solid');
  muscles.renderOrder = 1;
  const musclesGhost = new THREE.Mesh(muscles.geometry, makeMuscleToonMat('ghost'));
  musclesGhost.position.copy(muscles.position);
  musclesGhost.quaternion.copy(muscles.quaternion);
  musclesGhost.scale.copy(muscles.scale);
  musclesGhost.renderOrder = 2;
  root.add(musclesGhost);

  // --- Cel-shaded Always-On Avoid Structures (friendly clear yellow nerve & sky-blue vein) ---
  const safetyParts = safety.userData.parts;
  const safetyState = new Uint8Array(safetyParts.length * 4);
  const safetyTex = new THREE.DataTexture(safetyState, safetyParts.length, 1, THREE.RGBAFormat);
  const safetyMat = new THREE.MeshToonMaterial({ gradientMap: toonRamp, side: THREE.DoubleSide });
  safetyMat.onBeforeCompile = (sh) => {
    sh.uniforms.uState = { value: safetyTex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float _part;\nuniform sampler2D uState;\nvarying vec4 vPart;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = texelFetch(uState, ivec2(int(_part + 0.5), 0), 0);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vPart;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (vPart.a < 0.5) discard;\ndiffuseColor.rgb = vPart.rgb;');
  };
  safety.material = safetyMat;
  safety.visible = false;
  safety.renderOrder = 1;

  scene.add(root);
  root.updateMatrixWorld(true);

  const skinByZa = new Map(manifest.layers.skin.map(p => [p.za_name, p.partIndex]));
  const safetyById = new Map(manifest.safetyStructures.map(s => [s.id, s]));
  const manifestMuscleById = new Map();
  for (const reg of Object.values(manifest.coreRegions)) {
    for (const m of reg.muscles) manifestMuscleById.set(m.muscleId, m);
  }

  function getPartVertices(mesh, partIndices) {
    const set = new Set(Array.isArray(partIndices) ? partIndices : [partIndices]);
    const pos = mesh.geometry.attributes.position;
    const norm = mesh.geometry.attributes.normal;
    const part = mesh.geometry.attributes._part;
    const matW = mesh.matrixWorld;
    const out = [];
    for (let i = 0; i < pos.count; i++) {
      if (set.has(Math.round(part.getX(i)))) {
        out.push({
          p: new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(matW),
          n: new THREE.Vector3(norm.getX(i), norm.getY(i), norm.getZ(i)).transformDirection(matW).normalize(),
        });
      }
    }
    return out;
  }

  const skinCache = {};
  function getSkinAnchor(baseName, side) {
    const key = `${baseName}|${side}`;
    if (skinCache[key]) return skinCache[key];
    const sfx = side === 'R' ? '.r' : '.l';
    const sign = side === 'R' ? -1 : 1;
    const idx = skinByZa.get(baseName + sfx);
    const verts = idx != null ? getPartVertices(skin, idx) : [];
    if (!verts.length) return { pos: new THREE.Vector3(sign * 0.07, 1.55, -0.02), normal: new THREE.Vector3(0, 0, -1), partIndex: -1 };
    const c = new THREE.Vector3();
    for (const v of verts) c.add(v.p);
    c.divideScalar(verts.length);
    let best = verts[0], dMin = Infinity;
    for (const v of verts) {
      const d = v.p.distanceToSquared(c);
      if (d < dMin) { dMin = d; best = v; }
    }
    skinCache[key] = { pos: best.p.clone(), normal: best.n.clone(), partIndex: idx };
    return skinCache[key];
  }

  const landmarkCache = {};
  function getLandmarks(side) {
    if (landmarkCache[side]) return landmarkCache[side];
    const sign = side === 'R' ? -1 : 1;
    const c7Verts = getPartVertices(bones, 235);
    let c7Best = c7Verts[0];
    for (const v of c7Verts) if (v.p.z < c7Best.p.z) c7Best = v;

    const clavIdx = side === 'R' ? 8 : 7;
    const clavVerts = getPartVertices(bones, clavIdx);
    let acrBest = clavVerts[0];
    for (const v of clavVerts) if (v.p.x * sign > acrBest.p.x * sign) acrBest = v;

    const occVerts = getPartVertices(bones, 144).filter(v => v.p.x * sign > 0.015 && v.p.x * sign < 0.045);
    let occBest = occVerts[0] || c7Best;
    for (const v of occVerts) if (v.p.z + v.p.y * 0.4 < occBest.p.z + occBest.p.y * 0.4) occBest = v;

    const scapIdx = side === 'R' ? 179 : 178;
    const scapVerts = getPartVertices(bones, scapIdx);
    let scapBest = scapVerts[0], scapScore = -Infinity;
    for (const v of scapVerts) {
      const score = v.p.y * 2.5 - Math.abs(v.p.x) * 1.4 - v.p.z * 0.6;
      if (score > scapScore) { scapScore = score; scapBest = v; }
    }

    landmarkCache[side] = {
      c7: { pos: c7Best.p.clone(), bonePart: 235, label: '頸後最凸骨頭' },
      acromion: { pos: acrBest.p.clone(), bonePart: clavIdx, label: '肩膀最外側骨頭' },
      occipital: { pos: occBest.p.clone(), bonePart: 144, label: '後腦骨下緣' },
      scapulaTop: { pos: scapBest.p.clone(), bonePart: scapIdx, label: '肩胛骨頂角' },
    };
    return landmarkCache[side];
  }

  const anchorCache = {};
  function getMuscleAnchors(muscleId, side) {
    const key = `${muscleId}|${side}`;
    if (anchorCache[key]) return anchorCache[key];
    const cfg = MUSCLES_DATA[muscleId];
    const mEntry = manifestMuscleById.get(muscleId);
    const sfx = side === 'R' ? '.r' : '.l';
    const sign = side === 'R' ? -1 : 1;
    const partIndices = mEntry.partIndices[side];
    const verts = getPartVertices(muscles, partIndices);
    const b = mEntry.bounds[side];
    const minY = b.min[1], maxY = b.max[1];
    const minAbsX = Math.min(Math.abs(b.min[0]), Math.abs(b.max[0]));
    const maxAbsX = Math.max(Math.abs(b.min[0]), Math.abs(b.max[0]));

    const snapOnMuscle = ({ rx, ry, prefer }) => {
      const tx = sign * (minAbsX + rx * (maxAbsX - minAbsX));
      const ty = minY + ry * (maxY - minY);
      let best = verts[0], bestScore = Infinity;
      for (const v of verts) {
        const dx = v.p.x - tx, dy = v.p.y - ty;
        let score = dx * dx * 2.2 + dy * dy * 2.2;
        if (prefer === 'topFront') score -= v.n.y * 0.0005 + v.p.z * 0.0018;
        else score += v.p.z * 0.0025 - (-v.n.z) * 0.0004;
        if (score < bestScore) { bestScore = score; best = v; }
      }
      const n = best.n.clone();
      if (prefer === 'back' && n.z > 0) n.negate();
      if (prefer === 'topFront' && n.y < 0.1) n.set(sign * 0.2, 0.85, -0.35).normalize();
      return { pos: best.p.clone(), normal: n.normalize() };
    };

    const trps = {};
    for (const t of cfg.trps) trps[t.id] = snapOnMuscle(t.snap);

    const pr = cfg.pathRange;
    const pathPts = [];
    for (let i = 0; i < 7; i++) {
      const u = i / 6;
      const pt = snapOnMuscle({ rx: pr.rx0 + u * (pr.rx1 - pr.rx0), ry: pr.ry0 + u * (pr.ry1 - pr.ry0), prefer: 'back' });
      pathPts.push(pt.pos.clone().addScaledVector(pt.normal, 0.004));
    }

    const res = {
      muscleId, side, sign, partIdx: partIndices, trps, pathPts,
      cupCenter: snapOnMuscle(cfg.cupSnap),
      // Surface-snapped badge point for Step-1 on-screen 1/2/3/4 numbered candidate selection
      badgePos: trps[cfg.trps[0].id].pos.clone()
        .addScaledVector(trps[cfg.trps[0].id].normal, 0.014)
        .add(new THREE.Vector3(muscleId === 'm-scalenes' ? sign * 0.022 : 0, muscleId === 'm-scalenes' ? 0.068 : 0, 0)),
      landmarks: getLandmarks(side),
      essentialParts: cfg.referralEssential.map(n => skinByZa.get(n + sfx)).filter(x => x != null),
      spilloverParts: cfg.referralSpillover.map(n => skinByZa.get(n + sfx)).filter(x => x != null),
      localParts: cfg.localSkinParts.map(n => skinByZa.get(n + sfx)).filter(x => x != null),
      safetyIds: mEntry.safetyAvoidIds[side] || [],
      center: new THREE.Vector3(...b.center),
    };
    anchorCache[key] = res;
    return res;
  }

  let camAnim = null;
  function flyTo(pos, target, dur = 480) {
    camAnim = {
      t0: performance.now(), dur,
      p0: camera.position.clone(), p1: pos.clone(),
      k0: controls.target.clone(), k1: target.clone(),
    };
  }
  controls.addEventListener('start', () => { camAnim = null; });

  function resize() {
    const w = stageEl.clientWidth || window.innerWidth;
    const h = stageEl.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', resize);
  // CRITICAL: observe actual hero container height so changing bottom dock height NEVER squishes/fattens the 3D model!
  const ro = new ResizeObserver(() => resize());
  ro.observe(stageEl);
  resize();

  function setSkinColors({ baseAlpha = 1.0, essential = [], spillover = [], tapped = [] }) {
    const isSolid = baseAlpha >= 0.96;
    uSolidSkin.value = isSolid ? 1.0 : 0.0;
    skin.visible = baseAlpha > 0.01 || essential.length > 0 || tapped.length > 0;
    if (skinMat.depthWrite !== isSolid || skinMat.transparent === isSolid) {
      skinMat.depthWrite = isSolid;
      skinMat.transparent = !isSolid;
      skinMat.needsUpdate = true;
    }

    const base = new THREE.Color('#f4ccb0'); // warm anime porcelain-peach figurine tone
    const essC = new THREE.Color('#f43f5e'); // friendly coral rose
    const splC = new THREE.Color('#fb923c'); // warm apricot
    const tapC = new THREE.Color('#fb7185'); // soft coral highlight
    const essSet = new Set(essential), splSet = new Set(spillover), tapSet = new Set(tapped);
    for (let i = 0; i < skinParts.length; i++) {
      let c = base, a = baseAlpha;
      if (splSet.has(i)) { c = isSolid ? base.clone().lerp(splC, 0.45) : splC; a = Math.max(baseAlpha, 0.40); }
      if (essSet.has(i)) { c = isSolid ? base.clone().lerp(essC, 0.62) : essC; a = Math.max(baseAlpha, 0.58); }
      if (tapSet.has(i)) { c = isSolid ? base.clone().lerp(tapC, 0.72) : tapC; a = Math.max(baseAlpha, 0.72); }
      skinState[i * 4] = Math.round(c.r * 255);
      skinState[i * 4 + 1] = Math.round(c.g * 255);
      skinState[i * 4 + 2] = Math.round(c.b * 255);
      skinState[i * 4 + 3] = Math.round(Math.min(1, a) * 255);
    }
    skinTex.needsUpdate = true;
  }

  function setBoneHighlights(partIndices = []) {
    const ivory = new THREE.Color('#eadcc5'); // warmer bisque so skeleton pops cleanly against cream bg
    const gold = new THREE.Color('#f59e0b');  // rich honey-gold active landmark bone
    const hi = new Set(partIndices);
    for (let i = 0; i < boneParts.length; i++) {
      const c = hi.has(i) ? gold : ivory;
      boneState[i * 4] = Math.round(c.r * 255);
      boneState[i * 4 + 1] = Math.round(c.g * 255);
      boneState[i * 4 + 2] = Math.round(c.b * 255);
      boneState[i * 4 + 3] = 255;
    }
    boneTex.needsUpdate = true;
  }

  function setMuscleFocus(focusPartIdx, mode) {
    const hideAll = mode === 'hidden';
    muscles.visible = !hideAll;
    musclesGhost.visible = mode === 'focus';
    if (hideAll) return;

    const focusSet = new Set(Array.isArray(focusPartIdx) ? focusPartIdx : [focusPartIdx]);
    const teal = new THREE.Color('#34c3a4'); // cheerful kawaii mint-teal
    const ghost = new THREE.Color('#cbd5e1');
    for (let i = 0; i < muscleParts.length; i++) {
      const isFocus = focusSet.has(i);
      const c = isFocus ? teal : ghost;
      muscleState[i * 4] = Math.round(c.r * 255);
      muscleState[i * 4 + 1] = Math.round(c.g * 255);
      muscleState[i * 4 + 2] = Math.round(c.b * 255);
      muscleState[i * 4 + 3] = isFocus ? 255 : 128;
    }
    muscleTex.needsUpdate = true;
  }

  function setSafetyHighlight(safetyIds, show) {
    safety.visible = show && safetyIds.length > 0;
    safetyState.fill(0);
    if (!safety.visible) { safetyTex.needsUpdate = true; return; }
    const COLORS = { artery: '#f43f5e', vein: '#38bdf8', nerve: '#facc15', organ: '#fb923c' };
    for (const id of safetyIds) {
      const s = safetyById.get(id);
      if (!s) continue;
      const c = new THREE.Color(COLORS[s.kind] || '#facc15');
      safetyState[s.partIndex * 4] = Math.round(c.r * 255);
      safetyState[s.partIndex * 4 + 1] = Math.round(c.g * 255);
      safetyState[s.partIndex * 4 + 2] = Math.round(c.b * 255);
      safetyState[s.partIndex * 4 + 3] = 255;
    }
    safetyTex.needsUpdate = true;
  }

  function stepFrame(tSec) {
    uTime.value = tSec;
    if (camAnim) {
      const p = Math.min(1, (performance.now() - camAnim.t0) / camAnim.dur);
      const e = 1 - Math.pow(1 - p, 3);
      camera.position.lerpVectors(camAnim.p0, camAnim.p1, e);
      controls.target.lerpVectors(camAnim.k0, camAnim.k1, e);
      if (p >= 1) camAnim = null;
    }
    controls.update();
    renderer.render(scene, camera);
  }

  function projectToScreen(vec3) {
    const v = vec3.clone().project(camera);
    const w = stageEl.clientWidth || window.innerWidth;
    const h = stageEl.clientHeight || window.innerHeight;
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, visible: v.z < 1 };
  }

  return {
    renderer, scene, camera, controls, skin, bones, muscles, safety,
    getMuscleAnchors, getSkinAnchor, flyTo, setSkinColors, setBoneHighlights,
    setMuscleFocus, setSafetyHighlight, stepFrame, projectToScreen,
  };
}
