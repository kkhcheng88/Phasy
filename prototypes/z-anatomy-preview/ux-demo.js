import * as THREE from 'three';
import { PAIN_AREAS, MUSCLES_DATA, ILLUSTRATION_CARDS } from './ux-demo-data.js';
import { createAnatomyScene } from './ux-demo-scene.js';
import { createMarkerRig } from './ux-demo-markers.js';

const stageEl = document.getElementById('stage');
const overlayEl = document.getElementById('overlay');
const sheetEl = document.getElementById('sheet');
const hudToolsEl = document.getElementById('hudTools');
const stageCaptionEl = document.getElementById('stageCaption');
const loadingEl = document.getElementById('loading');
const btnSide = document.getElementById('btnSide');
const btnCommon = document.getElementById('btnCommon');
const commonMenu = document.getElementById('commonMenu');
const cornerCard = document.getElementById('cornerCard');
const ccTitle = document.getElementById('ccTitle');
const ccToggle = document.getElementById('ccToggle');
const ccSvg = document.getElementById('ccSvg');
const ccDesc = document.getElementById('ccDesc');

const api = await createAnatomyScene(stageEl);
const rig = createMarkerRig(api.scene);
loadingEl.style.display = 'none';

const state = {
  step: 1,
  side: 'R',
  painId: 'shoulder',
  muscleId: 'm-trap-upper',
  trpId: 'trp1',
  examStage: 1,
  camFocus: 'trp',          // 'trp' | 'side' | 'referral'
  showExtraReferral: false,
  skinAlphaStep1: 0.88,
  skinAlphaFocus: 0.28,
  solidCompare: false,
  detailsOpen: false,
  treatTab: 'massage',
  massageMode: 'hold',
  cupMode: 'static',
  timerSec: 60,
  timerRunning: false,
};

let timerHandle = null;
let anchors = api.getMuscleAnchors(state.muscleId, state.side);

const getPain = () => PAIN_AREAS.find(p => p.id === state.painId) || PAIN_AREAS[0];
const getMuscle = () => MUSCLES_DATA[state.muscleId] || MUSCLES_DATA['m-trap-upper'];
const getTrp = () => getMuscle().trps.find(t => t.id === state.trpId) || getMuscle().trps[0];
const getActiveSkinAlpha = () => (state.step === 1 ? state.skinAlphaStep1 : (state.solidCompare ? 1.0 : state.skinAlphaFocus));

function getDistantArcSkinName() {
  const trp = getTrp();
  if (trp.distantTargetByPain && trp.distantTargetByPain[state.painId]) return trp.distantTargetByPain[state.painId];
  if (state.showExtraReferral && trp.defaultDistantSkin) return trp.defaultDistantSkin;
  return null;
}

function stopTimer() {
  if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
  state.timerRunning = false;
}

function resetTimer() {
  stopTimer();
  const m = getMuscle();
  if (state.treatTab === 'massage') state.timerSec = m.massage[state.massageMode].seconds;
  else if (state.treatTab === 'cupping') state.timerSec = m.cupping[state.cupMode].seconds;
  else state.timerSec = m.stretch.seconds;
}

function fmtTime(sec) {
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
}

function rebuildRig() {
  anchors = api.getMuscleAnchors(state.muscleId, state.side);
  const trp = getTrp();
  const trpAnchor = anchors.trps[trp.id];
  const lm = anchors.landmarks[trp.landmarkId];
  const arcSkin = getDistantArcSkinName();
  if (arcSkin) {
    const refTarget = api.getSkinAnchor(arcSkin, state.side);
    rig.rebuildArc(trpAnchor.pos, refTarget.pos, anchors.sign);
  }
  rig.rebuildGuide(lm.pos, trpAnchor.pos, trpAnchor.normal);
  rig.rebuildPath(anchors.pathPts, 0x0d9488, 'glide');
  rig.rebuildPath(anchors.pathPts.slice(1, 6), 0xd97706, 'cup');
}

function moveCamera(mode = state.camFocus) {
  const s = anchors.sign;
  const isPortrait = (stageEl.clientWidth || window.innerWidth) < (stageEl.clientHeight || window.innerHeight) * 0.85;
  const yShift = isPortrait ? -0.075 : 0; // slim bottom sheet leaves 70% screen for 3D body!
  const distMul = isPortrait ? 1.24 : 1.0;

  if (state.step === 1) {
    const target = new THREE.Vector3(s * 0.03, 1.49 + yShift * 1.1, -0.02);
    const offset = new THREE.Vector3(s * 0.50, 0.12, -0.64).multiplyScalar(distMul);
    api.flyTo(target.clone().add(offset), target);
    return;
  }
  const c = anchors.center;
  if (mode === 'referral') {
    const target = new THREE.Vector3(s * 0.05, 1.55 + yShift, 0.01);
    const offset = new THREE.Vector3(s * 0.54, 0.07, 0.22).multiplyScalar(distMul);
    api.flyTo(target.clone().add(offset), target);
  } else if (mode === 'side') {
    const target = new THREE.Vector3(s * 0.06, 1.50 + yShift, -0.03);
    const offset = new THREE.Vector3(s * 0.54, 0.08, -0.06).multiplyScalar(distMul);
    api.flyTo(target.clone().add(offset), target);
  } else {
    const target = new THREE.Vector3(c.x * 0.85, c.y + 0.02 + yShift, c.z);
    const offset = new THREE.Vector3(s * 0.22, 0.13, -0.54).multiplyScalar(distMul);
    api.flyTo(target.clone().add(offset), target);
  }
}

function syncVisualLayers() {
  const trp = getTrp();
  const lm = anchors.landmarks[trp.landmarkId];
  const skinAlpha = getActiveSkinAlpha();

  if (state.step === 1) {
    const pain = getPain();
    const tapIdx = api.getSkinAnchor(pain.skinName, state.side)?.partIndex;
    api.setMuscleFocus(anchors.partIdx, 'overview');
    api.setSkinColors({ baseAlpha: skinAlpha, tapped: tapIdx != null && tapIdx >= 0 ? [tapIdx] : [] });
    api.setBoneHighlights([]);
    api.setSafetyHighlight([], false);
  } else if (state.step === 2) {
    const hasArc = !!getDistantArcSkinName();
    api.setMuscleFocus(anchors.partIdx, 'focus');
    api.setSkinColors({
      baseAlpha: skinAlpha,
      essential: hasArc ? anchors.essentialParts : anchors.localParts,
      spillover: hasArc ? anchors.spilloverParts : [],
    });
    api.setBoneHighlights(state.examStage === 1 ? [lm.bonePart] : []);
    // Avoid zones (vessels/nerves) ALWAYS shown automatically in Step 2 & 3
    api.setSafetyHighlight(anchors.safetyIds, true);
  } else {
    api.setMuscleFocus(anchors.partIdx, 'focus');
    api.setSkinColors({ baseAlpha: skinAlpha });
    api.setBoneHighlights(state.treatTab === 'cupping' ? [235, anchors.landmarks.acromion.bonePart, anchors.landmarks.scapulaTop.bonePart] : []);
    api.setSafetyHighlight(anchors.safetyIds, true);
  }
}

function syncStageCaption() {
  if (state.step === 1) {
    stageCaptionEl.classList.remove('show');
    return;
  }
  const trp = getTrp();
  const lm = anchors.landmarks[trp.landmarkId];
  let txt = '';
  if (state.step === 2) {
    txt = state.examStage === 1
      ? `① 由「${lm.label}」沿黃箭咀滑入點 ${trp.num}`
      : `② 沿綠箭咀${trp.techniqueLabel} 5 秒`;
  } else if (state.treatTab === 'massage') {
    txt = state.massageMode === 'hold' ? `沿箭咀穩按 60 秒` : `順綠色箭咀慢推`;
  } else if (state.treatTab === 'cupping') {
    txt = state.cupMode === 'static' ? `定罐 3 分鐘 · 避開骨與黃藍線` : `塗油沿金色軌道慢滑`;
  } else {
    txt = `向兩側箭咀方向溫和拉長 30 秒`;
  }
  stageCaptionEl.textContent = txt;
  stageCaptionEl.classList.add('show');
}

function renderHudTools() {
  if (state.step === 1) {
    hudToolsEl.innerHTML = `<button class="hud-btn ${state.skinAlphaStep1 >= 0.96 ? 'active' : ''}" id="hudSolid1">${state.skinAlphaStep1 >= 0.96 ? '👁 透視' : '👁 實皮'}</button>`;
    hudToolsEl.querySelector('#hudSolid1').onclick = () => {
      state.skinAlphaStep1 = state.skinAlphaStep1 >= 0.96 ? 0.35 : 1.0;
      syncVisualLayers(); renderHudTools(); renderSheet();
    };
    return;
  }
  const hasArc = !!getDistantArcSkinName();
  hudToolsEl.innerHTML = `
    <button class="hud-btn ${state.solidCompare ? 'active' : ''}" id="hudSolid">${state.solidCompare ? '👁 透視' : '👁 實皮'}</button>
    <button class="hud-btn ${state.camFocus === 'side' ? 'active' : ''}" id="hudSide">${state.camFocus === 'side' ? '↺ 背面' : '↻ 側面'}</button>
    ${state.step === 2 && hasArc ? `<button class="hud-btn ${state.camFocus === 'referral' ? 'active' : ''}" id="hudRef">${state.camFocus === 'referral' ? '◎ 回點' : '📍 痛區'}</button>` : ''}
  `;
  hudToolsEl.querySelector('#hudSolid').onclick = () => {
    state.solidCompare = !state.solidCompare;
    syncVisualLayers(); renderHudTools(); renderSheet();
  };
  hudToolsEl.querySelector('#hudSide').onclick = () => {
    state.camFocus = state.camFocus === 'side' ? 'trp' : 'side';
    moveCamera(state.camFocus); renderHudTools();
  };
  const hudRef = hudToolsEl.querySelector('#hudRef');
  if (hudRef) hudRef.onclick = () => {
    state.camFocus = state.camFocus === 'referral' ? 'trp' : 'referral';
    moveCamera(state.camFocus); renderHudTools();
  };
}

function syncCornerCard() {
  if (state.step === 1) {
    cornerCard.classList.remove('show', 'expanded');
    return;
  }
  const key = (state.step === 3 && state.treatTab === 'stretch') ? getMuscle().stretch.cardKey : 'posture';
  const card = ILLUSTRATION_CARDS[key] || ILLUSTRATION_CARDS.posture;
  ccTitle.textContent = card.title;
  ccSvg.innerHTML = `<img src="${card.img}" alt="${card.title}" loading="eager">`;
  ccDesc.textContent = card.desc;
  cornerCard.classList.add('show');
  if (state.step === 3 && state.treatTab === 'stretch') cornerCard.classList.add('expanded');
  ccToggle.textContent = cornerCard.classList.contains('expanded') ? '縮小 ⤡' : '放大 ⤢';
}

function renderOverlayPins() {
  overlayEl.innerHTML = '';
  if (state.step === 1) {
    for (const p of PAIN_AREAS) {
      const target = api.getSkinAnchor(p.skinName, state.side);
      const el = document.createElement('button');
      el.className = 'pin hotspot';
      el.textContent = (p.id === state.painId ? '● ' : '') + p.label;
      el.dataset.world = JSON.stringify(target.pos.toArray());
      el.onclick = () => { state.painId = p.id; state.showExtraReferral = false; refreshAll(false); };
      overlayEl.appendChild(el);
    }
    return;
  }
  if (state.step === 2) {
    const m = getMuscle();
    for (const t of m.trps) {
      const pt = anchors.trps[t.id].pos;
      const el = document.createElement('button');
      el.className = `pin trp ${t.id === state.trpId ? 'active' : ''} ${t.type === 'attachment' ? 'attach' : ''}`;
      el.textContent = t.num;
      el.title = t.nameZh;
      el.dataset.world = JSON.stringify(pt.toArray());
      el.onclick = () => { state.trpId = t.id; refreshAll(false); };
      overlayEl.appendChild(el);
    }
    const lm = anchors.landmarks[getTrp().landmarkId];
    const lmEl = document.createElement('div');
    lmEl.className = 'pin landmark';
    lmEl.id = 'pinLandmark';
    lmEl.textContent = '🦴 ' + lm.label;
    lmEl.dataset.world = JSON.stringify(lm.pos.toArray());
    overlayEl.appendChild(lmEl);
  }
}

function updateOverlayPositions() {
  const w = stageEl.clientWidth || window.innerWidth;
  for (const el of overlayEl.children) {
    const arr = JSON.parse(el.dataset.world);
    const p = api.projectToScreen(new THREE.Vector3(...arr));
    const pad = el.classList.contains('trp') ? 16 : 64;
    el.style.left = `${Math.max(pad, Math.min(w - pad, p.x))}px`;
    el.style.top = `${p.y}px`;
    const hideLm = el.id === 'pinLandmark' && state.examStage !== 1;
    el.style.opacity = (p.visible && !hideLm) ? '1' : '0';
  }
}

function enterExam(muscleId) {
  state.muscleId = muscleId;
  state.trpId = MUSCLES_DATA[muscleId].trps[0].id;
  state.step = 2;
  state.camFocus = 'trp';
  state.showExtraReferral = false;
  state.solidCompare = false;
  state.detailsOpen = false;
  refreshAll(true);
}

function renderSheet() {
  document.querySelectorAll('.step-pill').forEach(b => b.classList.toggle('active', Number(b.dataset.step) === state.step));
  btnSide.textContent = state.side === 'R' ? '右側 ⇄' : '左側 ⇄';

  const curAlphaPct = Math.round(getActiveSkinAlpha() * 100);
  const skinSliderRow = `<label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);">
    外皮濃度 <input type="range" id="rngSkin" min="0" max="100" value="${curAlphaPct}" style="flex:1;">
    <span style="min-width:34px;text-align:right;">${curAlphaPct}%</span></label>`;

  if (state.step === 1) {
    const pain = getPain();
    const playable = pain.candidates.filter(c => c.playable);
    sheetEl.innerHTML = `
      <div class="row">
        ${PAIN_AREAS.map(p => `<button class="small ${p.id === state.painId ? 'primary' : ''}" data-pain="${p.id}">${p.label}</button>`).join('')}
      </div>
      <div class="muted">點擊下方懷疑肌肉開始檢查（點 3D 人體亦可切換痛處）：</div>
      <div class="row split">
        ${playable.map((c, idx) => {
          const m = MUSCLES_DATA[c.muscleId];
          return `<button class="${idx === 0 ? 'primary' : ''}" data-pick-m="${c.muscleId}" style="text-align:left;padding:8px 10px;">
            <div style="font-size:11px;opacity:0.85;">${idx === 0 ? '最可能 #1' : '其次 #2 · 深層'}</div>
            <div style="font-size:14px;font-weight:800;">${m.nameZh} →</div>
          </button>`;
        }).join('')}
      </div>
    `;
    sheetEl.querySelectorAll('[data-pain]').forEach(b => b.onclick = () => { state.painId = b.dataset.pain; refreshAll(false); });
    sheetEl.querySelectorAll('[data-pick-m]').forEach(b => b.onclick = () => enterExam(b.dataset.pickM));
  } else if (state.step === 2) {
    const pain = getPain();
    const m = getMuscle();
    const t = getTrp();
    const playableList = pain.candidates.filter(c => c.playable);
    const otherPlayable = playableList.find(c => c.muscleId !== state.muscleId);
    const nextTrpIdx = m.trps.findIndex(x => x.id === state.trpId) + 1;
    const notFamiliarLabel = nextTrpIdx < m.trps.length
      ? `不太像，試點 ${m.trps[nextTrpIdx].num}`
      : (otherPlayable ? `不太像，查${MUSCLES_DATA[otherPlayable.muscleId].nameZh}` : '換回點 1');
    const isLocalPain = !(t.distantTargetByPain && t.distantTargetByPain[state.painId]);
    const pressCue = (t.pressCueByPain && t.pressCueByPain[state.painId]) || '';

    sheetEl.innerHTML = `
      ${playableList.length > 1 ? `
        <div class="muscle-tabs">
          ${playableList.map((c, i) => {
            const mm = MUSCLES_DATA[c.muscleId];
            return `<button class="${c.muscleId === state.muscleId ? 'active' : ''}" data-swap-m="${c.muscleId}">
              #${i + 1} ${mm.nameZh}${c.muscleId === 'm-levator-scapulae' ? '（深層）' : ''}
            </button>`;
          }).join('')}
        </div>` : `<div class="h1">${m.nameZh}</div>`}
      <div class="box q">點 ${t.num} · ${t.techniqueLabel}：是不是平時「${pain.label}」那種痛？</div>
      <div class="row split">
        <button id="btnNotFamiliar">${notFamiliarLabel}</button>
        <button class="primary" id="btnConfirmPain">對，開始處理 →</button>
      </div>
      <details class="more" ${state.detailsOpen ? 'open' : ''}>
        <summary><span>詳情・摸骨指引與避開區</span><span>▾</span></summary>
        <div class="more-body">
          <p class="cue"><strong>摸骨：</strong>${t.landmarkHint}</p>
          <p class="cue"><strong>確認：</strong>${pressCue}</p>
          <div class="box ${t.type === 'attachment' ? 'warn' : 'right-amt'}">${t.rightAmount}</div>
          <div class="box warn">${m.avoidSummary}</div>
          ${skinSliderRow}
          ${isLocalPain && t.defaultDistantSkin ? `<button class="small ${state.showExtraReferral ? 'active' : ''}" id="btnExtraRef">${state.showExtraReferral ? '隱藏遠端牽涉線' : '顯示這條肌肉也會牽涉去哪裡'}</button>` : ''}
        </div>
      </details>
    `;
    sheetEl.querySelectorAll('[data-swap-m]').forEach(b => b.onclick = () => enterExam(b.dataset.swapM));
    sheetEl.querySelector('#btnNotFamiliar').onclick = () => {
      if (nextTrpIdx < m.trps.length) { state.trpId = m.trps[nextTrpIdx].id; refreshAll(false); }
      else if (otherPlayable) { enterExam(otherPlayable.muscleId); }
      else { state.trpId = m.trps[0].id; refreshAll(false); }
    };
    sheetEl.querySelector('#btnConfirmPain').onclick = () => {
      state.step = 3; state.treatTab = 'massage'; state.detailsOpen = false; resetTimer(); refreshAll(true);
    };
    sheetEl.querySelector('details.more').ontoggle = (e) => { state.detailsOpen = e.target.open; };
    const btnExtraRef = sheetEl.querySelector('#btnExtraRef');
    if (btnExtraRef) btnExtraRef.onclick = () => {
      state.showExtraReferral = !state.showExtraReferral;
      rebuildRig(); syncVisualLayers(); renderHudTools(); renderSheet();
    };
  } else {
    const m = getMuscle();
    const isCup = state.treatTab === 'cupping';
    const isStretch = state.treatTab === 'stretch';
    const info = state.treatTab === 'massage' ? m.massage[state.massageMode]
      : isCup ? m.cupping[state.cupMode] : m.stretch;

    sheetEl.innerHTML = `
      <div class="tabs">
        <button class="${state.treatTab === 'massage' ? 'active' : ''}" data-tab="massage">👐 按摩</button>
        <button class="${state.treatTab === 'cupping' ? 'active' : ''}" data-tab="cupping">🟠 拔罐</button>
        <button class="${state.treatTab === 'stretch' ? 'active' : ''}" data-tab="stretch">🧘 伸展</button>
      </div>
      ${state.treatTab === 'massage' ? `
        <div class="row split">
          <button class="small ${state.massageMode === 'hold' ? 'active' : ''}" data-mm="hold">持續按壓（60秒）</button>
          <button class="small ${state.massageMode === 'glide' ? 'active' : ''}" data-mm="glide">順肌纖維推按</button>
        </div>` : ''}
      ${isCup ? `
        <div class="row split">
          <button class="small ${state.cupMode === 'static' ? 'amber' : ''}" data-cm="static">定罐（3分鐘）</button>
          <button class="small ${state.cupMode === 'sliding' ? 'amber' : ''}" data-cm="sliding">走罐（塗油滑動）</button>
        </div>` : ''}
      <div class="timer">
        <div>
          <div style="font-size:11px;color:var(--muted);">${m.nameZh} · ${info.title}</div>
          <div class="timer-val" id="timerVal">${fmtTime(state.timerSec)}</div>
        </div>
        <div class="row">
          <button class="${isCup ? 'amber' : 'primary'} small" id="btnTimerToggle">${state.timerRunning ? '暫停' : '開始'}</button>
          <button class="small" id="btnTimerReset">重置</button>
        </div>
      </div>
      <details class="more" ${state.detailsOpen ? 'open' : ''}>
        <summary><span>詳情・力度與避開提示</span><span>▾</span></summary>
        <div class="more-body">
          <p class="cue">${info.cue}</p>
          <div class="box right-amt">${info.rightAmount}</div>
          <div class="box warn">${m.avoidSummary}</div>
          ${skinSliderRow}
        </div>
      </details>
    `;
    sheetEl.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { state.treatTab = b.dataset.tab; resetTimer(); refreshAll(false); });
    sheetEl.querySelectorAll('[data-mm]').forEach(b => b.onclick = () => { state.massageMode = b.dataset.mm; resetTimer(); refreshAll(false); });
    sheetEl.querySelectorAll('[data-cm]').forEach(b => b.onclick = () => { state.cupMode = b.dataset.cm; resetTimer(); refreshAll(false); });
    sheetEl.querySelector('details.more').ontoggle = (e) => { state.detailsOpen = e.target.open; };
    sheetEl.querySelector('#btnTimerToggle').onclick = () => {
      if (state.timerRunning) { stopTimer(); renderSheet(); return; }
      state.timerRunning = true;
      timerHandle = setInterval(() => {
        if (state.timerSec > 0) state.timerSec -= 1;
        else stopTimer();
        const tv = document.getElementById('timerVal');
        if (tv) tv.textContent = fmtTime(state.timerSec);
      }, 1000);
      renderSheet();
    };
    sheetEl.querySelector('#btnTimerReset').onclick = () => { resetTimer(); renderSheet(); };
  }

  const rngSkin = sheetEl.querySelector('#rngSkin');
  if (rngSkin) {
    rngSkin.oninput = () => {
      const val = Number(rngSkin.value) / 100;
      if (state.step === 1) state.skinAlphaStep1 = val;
      else { state.solidCompare = val >= 0.99; state.skinAlphaFocus = val; }
      rngSkin.nextElementSibling.textContent = `${rngSkin.value}%`;
      syncVisualLayers(); renderHudTools();
    };
  }
}

function refreshAll(doFly = false) {
  rebuildRig();
  syncVisualLayers();
  syncStageCaption();
  renderHudTools();
  syncCornerCard();
  renderOverlayPins();
  renderSheet();
  sheetEl.scrollTop = 0;
  if (doFly) moveCamera();
}

document.querySelectorAll('.step-pill').forEach(b => b.onclick = () => {
  stopTimer();
  state.step = Number(b.dataset.step);
  if (state.step === 3) resetTimer();
  refreshAll(true);
});

btnSide.onclick = () => { state.side = state.side === 'R' ? 'L' : 'R'; refreshAll(true); };
btnCommon.onclick = () => commonMenu.classList.toggle('show');
document.getElementById('jumpUpperTrap').onclick = () => { commonMenu.classList.remove('show'); enterExam('m-trap-upper'); };
document.getElementById('jumpLevator').onclick = () => { commonMenu.classList.remove('show'); enterExam('m-levator-scapulae'); };

cornerCard.onclick = () => {
  cornerCard.classList.toggle('expanded');
  ccToggle.textContent = cornerCard.classList.contains('expanded') ? '縮小 ⤡' : '放大 ⤢';
};

// Direct tap on 3D skin in Step 1 (BVH-accelerated raycast)
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;
api.renderer.domElement.addEventListener('pointerdown', e => { downPos = { x: e.clientX, y: e.clientY }; });
api.renderer.domElement.addEventListener('pointerup', e => {
  if (!downPos || state.step !== 1) return;
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
  const rect = api.renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, api.camera);
  const hits = raycaster.intersectObject(api.skin, false);
  if (!hits.length) return;
  const pt = hits[0].point;
  const tappedSide = pt.x < 0 ? 'R' : 'L';
  if (tappedSide !== state.side) state.side = tappedSide;
  let best = PAIN_AREAS[0], bestD = Infinity;
  for (const p of PAIN_AREAS) {
    const t = api.getSkinAnchor(p.skinName, state.side);
    const d = pt.distanceTo(t.pos);
    if (d < bestD) { bestD = d; best = p; }
  }
  state.painId = best.id;
  state.showExtraReferral = false;
  refreshAll(false);
});

const tStart = performance.now();
function loop() {
  requestAnimationFrame(loop);
  const tSec = (performance.now() - tStart) / 1000;

  if (state.step === 2) {
    const nextStage = (Math.floor(tSec / 4.0) % 2) + 1;
    if (nextStage !== state.examStage) {
      state.examStage = nextStage;
      syncVisualLayers();
      syncStageCaption();
    }
  }

  const trp = getTrp();
  rig.update(tSec, {
    step: state.step,
    anchors,
    trpCfg: trp,
    trpAnchor: anchors.trps[trp.id],
    examStage: state.examStage,
    treatTab: state.treatTab,
    massageMode: state.massageMode,
    cupMode: state.cupMode,
    showArc: !!getDistantArcSkinName(),
  });

  api.stepFrame(tSec);
  updateOverlayPositions();
}

refreshAll(true);
loop();
