import * as THREE from 'three';

const Z_UP = new THREE.Vector3(0, 0, 1);
const Y_UP = new THREE.Vector3(0, 1, 0);

function orientOnSurface(obj, pos, normal, offset = 0.004) {
  obj.position.copy(pos).addScaledVector(normal, offset);
  obj.quaternion.setFromUnitVectors(Z_UP, normal.clone().normalize());
}

// Build a crisp 3D directional arrow pointing along +Y (tip at y=0, tail extending toward -Y)
// Rendered with depthTest:false & crisp white collar so it's ALWAYS readable from any camera angle (even side view or 100% solid skin!)
function make3DArrow({ color = 0x0d9488, emissive = 0x14b8a6, len = 0.042, shaftR = 0.0038, headR = 0.0095, headLen = 0.015 } = {}) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color, emissive, emissiveIntensity: 0.38, roughness: 0.3, transparent: true, opacity: 0.99, depthTest: false, depthWrite: false,
  });
  const rimMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.96, depthTest: false, depthWrite: false, side: THREE.BackSide,
  });

  const shaftLen = Math.max(0.006, len - headLen);
  const head = new THREE.Mesh(new THREE.ConeGeometry(headR, headLen, 16), mat);
  head.position.y = -headLen * 0.5;
  head.renderOrder = 21;
  const headRim = new THREE.Mesh(new THREE.ConeGeometry(headR * 1.18, headLen * 1.12, 16), rimMat);
  headRim.position.y = -headLen * 0.5;
  headRim.renderOrder = 20;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(shaftR, shaftR, shaftLen, 12), mat);
  shaft.position.y = -headLen - shaftLen * 0.5;
  shaft.renderOrder = 21;
  const shaftRim = new THREE.Mesh(new THREE.CylinderGeometry(shaftR * 1.32, shaftR * 1.32, shaftLen, 12), rimMat);
  shaftRim.position.y = -headLen - shaftLen * 0.5;
  shaftRim.renderOrder = 20;

  g.add(headRim, shaftRim, head, shaft);
  return g;
}

// Orient arrow so its tip sits at `tipPos` and it points along `dir` (normalized)
function placeArrow(arrow, tipPos, dir) {
  arrow.position.copy(tipPos);
  arrow.quaternion.setFromUnitVectors(Y_UP, dir.clone().normalize());
}

export function createMarkerRig(scene) {
  const group = new THREE.Group();
  scene.add(group);

  // 1. Search circle (outer ring + pulsing disc + expanding ripple)
  const searchGroup = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x0d9488, side: THREE.DoubleSide, transparent: true, opacity: 0.96, depthTest: false });
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(0.0115, 0.0155, 40), ringMat);
  const innerDiscMat = new THREE.MeshBasicMaterial({ color: 0x14b8a6, side: THREE.DoubleSide, transparent: true, opacity: 0.28, depthTest: false });
  const innerDisc = new THREE.Mesh(new THREE.CircleGeometry(0.0112, 32), innerDiscMat);
  const rippleMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf, side: THREE.DoubleSide, transparent: true, opacity: 0.65, depthTest: false });
  const rippleRing = new THREE.Mesh(new THREE.RingGeometry(0.014, 0.017, 40), rippleMat);
  const dashedGroup = new THREE.Group();
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthTest: false });
  for (let i = 0; i < 12; i++) {
    const seg = new THREE.Mesh(new THREE.RingGeometry(0.0115, 0.0155, 6, 1, (i * Math.PI * 2) / 12, Math.PI / 11), dashMat);
    dashedGroup.add(seg);
  }
  searchGroup.add(outerRing, innerDisc, rippleRing, dashedGroup);
  searchGroup.traverse(c => { c.renderOrder = 14; });
  group.add(searchGroup);

  // 2. Referral connector arc (dashed curve + 3 traveling coral arrows)
  const arcGroup = new THREE.Group();
  const arcLineMat = new THREE.LineDashedMaterial({ color: 0xe11d48, dashSize: 0.008, gapSize: 0.006, transparent: true, opacity: 0.85, depthTest: false });
  let arcLine = null;
  let arcCurve = null;
  const arcArrows = [0, 1, 2].map(() => {
    const a = make3DArrow({ color: 0xe11d48, emissive: 0xfb7185, len: 0.018, shaftR: 0.0022, headR: 0.0055, headLen: 0.011 });
    arcGroup.add(a);
    return a;
  });
  group.add(arcGroup);

  // 3. Stage-1 bony-landmark raised guide curve + traveling directional arrow
  const guideGroup = new THREE.Group();
  let guideTube = null;
  let guideCurve = null;
  const landmarkRing = new THREE.Mesh(
    new THREE.RingGeometry(0.007, 0.011, 28),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.95 })
  );
  landmarkRing.renderOrder = 15;
  const guideArrow = make3DArrow({ color: 0xd97706, emissive: 0xfbbf24, len: 0.032, shaftR: 0.0032, headR: 0.0085, headLen: 0.014 });
  guideGroup.add(landmarkRing, guideArrow);
  group.add(guideGroup);

  // 4. Primary & secondary 3D action arrows (pinch pair / press arrow / glide arrow / stretch opposing pair)
  const arrowA = make3DArrow({ color: 0x0f766e, emissive: 0x14b8a6, len: 0.044, shaftR: 0.004, headR: 0.010, headLen: 0.016 });
  const arrowB = make3DArrow({ color: 0x0f766e, emissive: 0x2dd4bf, len: 0.044, shaftR: 0.004, headR: 0.010, headLen: 0.016 });
  const arrowGentle = make3DArrow({ color: 0xd97706, emissive: 0xfbbf24, len: 0.038, shaftR: 0.0035, headR: 0.009, headLen: 0.014 });
  group.add(arrowA, arrowB, arrowGentle);

  // 5. Massage glide / stretch fiber track + static directional chevrons
  const glideGroup = new THREE.Group();
  let glideTube = null;
  let glideCurve = null;
  const glideChevrons = [0.22, 0.50, 0.78].map(() => {
    const a = make3DArrow({ color: 0x0d9488, emissive: 0x2dd4bf, len: 0.018, shaftR: 0.0022, headR: 0.006, headLen: 0.011 });
    glideGroup.add(a);
    return a;
  });
  group.add(glideGroup);

  // 6. Cupping zone: multi-cup support (2–3 realistic 4cm amber rings + translucent 3D vacuum cups) + sliding track
  const cupGroup = new THREE.Group();
  function makeSingleCupUnit() {
    const unit = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.017, 0.021, 40),
      new THREE.MeshBasicMaterial({ color: 0xd97706, side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthTest: false })
    );
    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(0.017, 36),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.22, depthTest: false })
    );
    const body = new THREE.Group();
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.0195, 0.032, 28, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.2, transparent: true, opacity: 0.42, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false })
    );
    wall.rotation.x = Math.PI / 2;
    wall.position.z = 0.016;
    const cap = new THREE.Mesh(
      new THREE.CircleGeometry(0.016, 28),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })
    );
    cap.position.z = 0.032;
    const sRingMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.75, depthTest: false });
    const sRing = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.015, 32), sRingMat);
    body.add(wall, cap, sRing);
    body.renderOrder = 16;
    const arrow = make3DArrow({ color: 0xd97706, emissive: 0xfbbf24, len: 0.026, shaftR: 0.0028, headR: 0.0072, headLen: 0.011 });
    unit.add(ring, fill, body, arrow);
    return { unit, ring, fill, body, sRing, sRingMat, arrow };
  }
  const cupUnits = [makeSingleCupUnit(), makeSingleCupUnit()];
  cupUnits.forEach(c => cupGroup.add(c.unit));

  let cupTrackTube = null;
  let cupTrackCurve = null;
  group.add(cupGroup);

  function rebuildArc(fromPos, toPos, sideSign) {
    if (arcLine) { arcGroup.remove(arcLine); arcLine.geometry.dispose(); }
    const mid = fromPos.clone().lerp(toPos, 0.5);
    mid.x += sideSign * 0.055;
    mid.y += 0.04;
    mid.z -= 0.035;
    arcCurve = new THREE.QuadraticBezierCurve3(fromPos.clone(), mid, toPos.clone());
    const geom = new THREE.BufferGeometry().setFromPoints(arcCurve.getPoints(36));
    arcLine = new THREE.Line(geom, arcLineMat);
    arcLine.computeLineDistances();
    arcLine.renderOrder = 14;
    arcGroup.add(arcLine);
  }

  function rebuildGuide(fromPos, toPos, normal) {
    if (guideTube) { guideGroup.remove(guideTube); guideTube.geometry.dispose(); }
    const nOut = normal.clone().normalize();
    // Keep guide curve elevated outside skin so it's crisp from back AND side views
    const start = fromPos.clone().addScaledVector(nOut, 0.016);
    const end = toPos.clone().addScaledVector(nOut, 0.016);
    const mid = start.clone().lerp(end, 0.5).addScaledVector(nOut, 0.026);
    guideCurve = new THREE.QuadraticBezierCurve3(start, mid, end);
    guideTube = new THREE.Mesh(
      new THREE.TubeGeometry(guideCurve, 28, 0.0022, 8, false),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.88, depthTest: false })
    );
    guideTube.renderOrder = 14;
    guideGroup.add(guideTube);
    orientOnSurface(landmarkRing, start, nOut, 0.002);
  }

  function rebuildPath(points, colorHex, target) {
    // Raise path slightly outward so it never clips under skin
    const lifted = points.map(p => p.clone().add(new THREE.Vector3(0, 0.008, -0.012)));
    const curve = new THREE.CatmullRomCurve3(lifted);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.003, 8, false),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.82, depthTest: false })
    );
    tube.renderOrder = 14;
    if (target === 'glide') {
      if (glideTube) { glideGroup.remove(glideTube); glideTube.geometry.dispose(); }
      glideTube = tube; glideCurve = curve;
      glideGroup.add(tube);
      [0.22, 0.50, 0.78].forEach((u, i) => {
        placeArrow(glideChevrons[i], curve.getPoint(u), curve.getTangent(u));
      });
    } else {
      if (cupTrackTube) { cupGroup.remove(cupTrackTube); cupTrackTube.geometry.dispose(); }
      cupTrackTube = tube; cupTrackCurve = curve;
      cupGroup.add(tube);
    }
  }

  function update(tSec, ctx) {
    const { step, anchors, trpCfg, trpAnchor, examStage, treatTab, massageMode, cupMode, showArc } = ctx;
    const active = step === 2 || step === 3;
    group.visible = active;
    if (!active) return;

    const isAttach = trpCfg.type === 'attachment';
    const showSearch = step === 2 || (step === 3 && treatTab === 'massage');
    searchGroup.visible = showSearch;
    outerRing.visible = !isAttach;
    dashedGroup.visible = isAttach;
    innerDiscMat.color.setHex(isAttach ? 0xfbbf24 : 0x14b8a6);
    rippleMat.color.setHex(isAttach ? 0xf59e0b : 0x2dd4bf);
    // Single canonical 3D anchor shared by Search circle, HTML pin, AND arrow tips (100% aligned from every angle!)
    const surfaceCenter = trpAnchor.pos.clone().addScaledVector(trpAnchor.normal, 0.005);
    orientOnSurface(searchGroup, trpAnchor.pos, trpAnchor.normal, 0.005);

    arcGroup.visible = step === 2 && !!showArc && !!arcCurve;
    if (arcGroup.visible && arcCurve) {
      arcArrows.forEach((a, i) => {
        const u = (tSec * 0.38 + i / 3) % 1;
        placeArrow(a, arcCurve.getPoint(u), arcCurve.getTangent(u));
      });
    }

    guideGroup.visible = false;
    glideGroup.visible = false;
    cupGroup.visible = false;
    arrowA.visible = false;
    arrowB.visible = false;
    arrowGentle.visible = false;

    const inwardDir = trpAnchor.normal.clone().negate().normalize();
    // Compute clean pinch axis tangent to surface so both opposing arrows converge dead-center on `surfaceCenter`!
    const pinchAxis = new THREE.Vector3(0, 0, 1).addScaledVector(trpAnchor.normal, -trpAnchor.normal.z);
    if (pinchAxis.lengthSq() < 0.05) pinchAxis.set(1, 0, 0);
    pinchAxis.normalize();

    // --- STEP 2: Two-Stage Examination Animation ---
    if (step === 2) {
      if (examStage === 1 && guideCurve) {
        guideGroup.visible = true;
        const u = Math.min(0.98, (tSec * 0.55) % 1.25);
        const ease = 1 - Math.pow(1 - u, 2);
        placeArrow(guideArrow, guideCurve.getPoint(ease), guideCurve.getTangent(ease));
        landmarkRing.scale.setScalar(1 + 0.25 * Math.sin(tSec * 5));
        rippleRing.scale.setScalar(1 + 0.18 * Math.sin(tSec * 4));
        rippleMat.opacity = 0.45;
      } else {
        const pulse = (Math.sin(tSec * 3.4) + 1) * 0.5;
        rippleRing.scale.setScalar(1 + pulse * 0.72);
        rippleMat.opacity = (1 - pulse) * 0.78;

        if (trpCfg.technique === 'pinch') {
          arrowA.visible = true;
          arrowB.visible = true;
          const gap = 0.028 - pulse * 0.012;
          const frontTip = surfaceCenter.clone().addScaledVector(pinchAxis, gap);
          const backTip = surfaceCenter.clone().addScaledVector(pinchAxis, -gap);
          placeArrow(arrowA, frontTip, pinchAxis.clone().negate());
          placeArrow(arrowB, backTip, pinchAxis);
        } else if (trpCfg.technique === 'gentle') {
          arrowGentle.visible = true;
          const gap = 0.028 - pulse * 0.012;
          placeArrow(arrowGentle, surfaceCenter.clone().addScaledVector(trpAnchor.normal, gap), inwardDir);
        } else {
          arrowA.visible = true;
          const gap = 0.032 - pulse * 0.016;
          placeArrow(arrowA, surfaceCenter.clone().addScaledVector(trpAnchor.normal, gap), inwardDir);
        }
      }
      return;
    }

    // --- STEP 3: Massage / Cupping / Stretch ---
    if (treatTab === 'massage') {
      if (massageMode === 'hold') {
        const wave = (Math.sin(tSec * 1.6) + 1) * 0.5;
        rippleRing.scale.setScalar(1 + wave * 0.6);
        rippleMat.opacity = 0.25 + (1 - wave) * 0.5;
        if (trpCfg.technique === 'pinch') {
          arrowA.visible = true;
          arrowB.visible = true;
          const gap = 0.024 - wave * 0.008;
          placeArrow(arrowA, surfaceCenter.clone().addScaledVector(pinchAxis, gap), pinchAxis.clone().negate());
          placeArrow(arrowB, surfaceCenter.clone().addScaledVector(pinchAxis, -gap), pinchAxis);
        } else {
          arrowA.visible = true;
          placeArrow(arrowA, surfaceCenter.clone().addScaledVector(trpAnchor.normal, 0.024 - wave * 0.009), inwardDir);
        }
      } else if (glideCurve) {
        glideGroup.visible = true;
        glideChevrons.forEach(c => { c.visible = true; });
        arrowA.visible = true;
        const u = (tSec * 0.28) % 0.98;
        placeArrow(arrowA, glideCurve.getPoint(u), glideCurve.getTangent(u));
        rippleRing.scale.setScalar(1.05);
        rippleMat.opacity = 0.35;
      }
    } else if (treatTab === 'cupping') {
      cupGroup.visible = true;
      const cupAnchor = anchors.cupCenter;
      if (cupMode === 'static' && cupTrackCurve) {
        if (cupTrackTube) cupTrackTube.visible = false;
        // Place 2 cups cleanly spaced along the fleshy muscle belly (matching real physio 2-4 cup practice!)
        const placements = [cupTrackCurve.getPoint(0.22), cupTrackCurve.getPoint(0.78)];
        const lift = (tSec * 0.65) % 1;
        cupUnits.forEach((cu, idx) => {
          cu.unit.visible = true;
          cu.ring.visible = true;
          cu.fill.visible = true;
          cu.arrow.visible = true;
          const pt = placements[idx];
          orientOnSurface(cu.ring, pt, cupAnchor.normal, 0.001);
          orientOnSurface(cu.fill, pt, cupAnchor.normal, 0.0005);
          orientOnSurface(cu.body, pt, cupAnchor.normal, 0.0015);
          cu.sRing.position.z = 0.005 + lift * 0.022;
          cu.sRing.scale.setScalar(1 - lift * 0.22);
          cu.sRingMat.opacity = (1 - lift) * 0.85;
          const arrowTip = pt.clone().addScaledVector(cupAnchor.normal, 0.056 + lift * 0.010);
          placeArrow(cu.arrow, arrowTip, cupAnchor.normal);
        });
      } else if (cupTrackCurve) {
        if (cupTrackTube) cupTrackTube.visible = true;
        cupUnits[1].unit.visible = false;
        const cu = cupUnits[0];
        cu.unit.visible = true;
        cu.ring.visible = false;
        cu.fill.visible = false;
        cu.arrow.visible = true;
        const raw = (tSec * 0.28) % 2;
        const forward = raw < 1;
        const u = forward ? raw : 2 - raw;
        const pos = cupTrackCurve.getPoint(Math.max(0.02, Math.min(0.98, u)));
        const tan = cupTrackCurve.getTangent(Math.max(0.02, Math.min(0.98, u))).multiplyScalar(forward ? 1 : -1);
        orientOnSurface(cu.body, pos, cupAnchor.normal, 0.002);
        placeArrow(cu.arrow, pos.clone().addScaledVector(cupAnchor.normal, 0.040), tan);
        cu.sRing.position.z = 0.012;
        cu.sRing.scale.setScalar(0.95);
        cu.sRingMat.opacity = 0.45;
      }
    } else if (treatTab === 'stretch' && glideCurve) {
      glideGroup.visible = true;
      glideChevrons.forEach(c => { c.visible = false; });
      arrowA.visible = true;
      arrowB.visible = true;
      const w = (Math.sin(tSec * 2.2) + 1) * 0.5;
      const u1 = Math.max(0.06, 0.42 - w * 0.30);
      const u2 = Math.min(0.94, 0.58 + w * 0.30);
      placeArrow(arrowA, glideCurve.getPoint(u1), glideCurve.getTangent(u1).negate());
      placeArrow(arrowB, glideCurve.getPoint(u2), glideCurve.getTangent(u2));
    }
  }

  return { rebuildArc, rebuildGuide, rebuildPath, update };
}
