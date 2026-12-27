import * as THREE from 'three';
import { PAIN_AREAS, MUSCLES_DATA } from './ux-demo-data.js';
import { createCozyToonScene } from './mobile-cozy-scene.js';
import { createMarkerRig } from './ux-demo-markers.js';

const FRIENDLY_NAMES = {
  'm-trap-upper': {
    easy: '斜方肌上部', short: '斜方肌上部', medical: 'Upper Trapezius', hint: '最常見 · 肩頂表層',
    stretchSteps: ['① 痛側手扶椅邊', '② 頭輕傾向對側', '③ 深呼吸 30 秒'],
  },
  'm-levator-scapulae': {
    easy: '提肩胛肌', short: '提肩胛肌', medical: 'Levator Scapulae', hint: '轉頭卡痛 · 深層',
    stretchSteps: ['① 痛側手扶椅邊', '② 轉頭望對側腋下', '③ 深呼吸 30 秒'],
  },
  'm-supraspinatus': {
    easy: '棘上肌', short: '棘上肌', medical: 'Supraspinatus', hint: '抬手肩痛 · 深層',
    stretchSteps: ['① 痛側手自然垂低', '② 頭輕傾向對側', '③ 深呼吸 30 秒'],
  },
  'm-splenius-capitis': {
    easy: '頭夾肌', short: '頭夾肌', medical: 'Splenius Capitis', hint: '後頸痠硬 · 溫和指壓',
    noCupping: true,
    stretchSteps: ['① 坐直放鬆雙肩', '② 低頭微望對側鎖骨', '③ 深呼吸 30 秒'],
  },
};

const stageEl = document.getElementById('stage');
const overlayEl = document.getElementById('overlay');
const hudEl = document.getElementById('hud');
const bubbleEl = document.getElementById('bubble');
const stretchHeroEl = document.getElementById('stretchHero');
const stretchStepsEl = document.getElementById('stretchSteps');
const dockEl = document.getElementById('dock');
const navLeftEl = document.getElementById('navLeft');
const navTitleEl = document.getElementById('navTitle');
const btnSide = document.getElementById('btnSide');
const postureModal = document.getElementById('postureModal');
const infoModal = document.getElementById('infoModal');
const infoTitleEl = document.getElementById('infoTitle');
const infoBodyEl = document.getElementById('infoBody');
const loadingEl = document.getElementById('loading');

const api = await createCozyToonScene(stageEl);
const rig = createMarkerRig(api.scene);
loadingEl.style.display = 'none';

const state = {
  step: 0,                  // 0 = 全身選痛處, 1 = 該區點 1/2/3/4 (底部只留開始鍵), 2 = 按壓檢查, 3 = 按摩/拔罐/伸展
  side: 'R',
  painId: 'shoulder',
  muscleId: 'm-trap-upper',
  trpId: 'trp1',
  examStage: 1,
  camMode: 'back',          // 'back' | 'side' | 'referral'
  solidSkin: false,
  skinAlphaFocus: 0.18,
  treatTab: 'massage',
  massageMode: 'hold',
  cupMode: 'static',
  timerSec: 60,
  timerRunning: false,
};

let timerHandle = null;
let wakeLock = null;
let anchors = api.getMuscleAnchors(state.muscleId, state.side);

const getPain = () => PAIN_AREAS.find(p => p.id === state.painId) || PAIN_AREAS[0];
const getCandidates = () => getPain().candidates.filter(c => c.playable);
const getMuscle = () => MUSCLES_DATA[state.muscleId] || MUSCLES_DATA['m-trap-upper'];
const getFriendly = (id = state.muscleId) => FRIENDLY_NAMES[id] || { easy: getMuscle().nameZh, short: getMuscle().nameZh, medical: '', hint: '' };
const getTrp = () => getMuscle().trps.find(t => t.id === state.trpId) || getMuscle().trps[0];

function ensureValidMuscleForPain() {
  const cands = getCandidates();
  if (!cands.some(c => c.muscleId === state.muscleId)) {
    state.muscleId = cands[0].muscleId;
    state.trpId = MUSCLES_DATA[state.muscleId].trps[0].id;
  }
}

function getDistantArcSkinName() {
  const trp = getTrp();
  return (trp.distantTargetByPain && trp.distantTargetByPain[state.painId]) || null;
}

function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.95);
  } catch {}
}

async function acquireWakeLock() { try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch {} }
function releaseWakeLock() { try { if (wakeLock) { wakeLock.release(); wakeLock = null; } } catch {} }

function stopTimer() {
  if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
  state.timerRunning = false;
  releaseWakeLock();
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

function openInfoModal() {
  const m = getMuscle();
  const fn = getFriendly();
  const skinPct = Math.round((state.solidSkin ? 1 : state.skinAlphaFocus) * 100);
  const skinControlHtml = (state.step === 2 || (state.step === 3 && state.treatTab !== 'stretch'))
    ? `<div class="info-box neutral">
        <label style="display:flex;align-items:center;gap:8px;font-weight:600;">外皮濃度
          <input type="range" id="modalSkinRng" min="0" max="100" value="${skinPct}" style="flex:1;">
          <span style="min-width:34px;text-align:right;">${skinPct}%</span>
        </label>
       </div>`
    : '';

  if (state.step === 0 || state.step === 1) {
    const pain = getPain();
    infoTitleEl.textContent = state.step === 0 ? '使用說明' : `${pain.label} · 位置說明`;
    infoBodyEl.innerHTML = state.step === 0
      ? `<div class="info-box neutral">直接點 3D 人偶上覺得痠痛的部位，系統會找出該區最常見的懷疑肌肉，帶你逐點按壓確認。</div>`
      : `<div class="info-box neutral"><strong>#${getCandidates().findIndex(c => c.muscleId === state.muscleId) + 1} ${fn.easy}（${fn.medical}）</strong><br>${getCandidates().find(c => c.muscleId === state.muscleId)?.reason || ''}</div>
         <div class="info-box ok">點 3D 人偶上的數字 1–${getCandidates().length} 可切換不同懷疑肌肉；按底部按鈕即可開始按壓檢查。</div>`;
  } else if (state.step === 2) {
    const t = getTrp();
    const isAttach = t.type === 'attachment';
    infoTitleEl.textContent = `${fn.easy}（${fn.medical}）· 點 ${t.num}`;
    infoBodyEl.innerHTML = `
      <div class="info-box neutral"><strong>1. 摸骨定位：</strong>${t.landmarkHint}</div>
      <div class="info-box neutral"><strong>2. 按壓確認：</strong>${t.pressCueByPain[state.painId] || ''}</div>
      ${isAttach ? `<div class="info-box warn"><strong>為何點 ${t.num} 是虛線圈？</strong><br>此點屬於「肌腱附著點（接骨處）」，較容易發炎，切勿大力猛按或拔罐；通常先鬆開實線主點（點 1、點 2）便會自然緩解。</div>` : ''}
      <div class="info-box ${isAttach ? 'warn' : 'ok'}"><strong>合適程度：</strong>${t.rightAmount}</div>
      <div class="info-box warn"><strong>敏感避開區（已自動顯示）：</strong>${m.avoidSummary}</div>
      ${skinControlHtml}
    `;
  } else {
    const isCup = state.treatTab === 'cupping';
    const info = state.treatTab === 'massage' ? m.massage[state.massageMode]
      : isCup ? m.cupping[state.cupMode] : m.stretch;
    infoTitleEl.textContent = `${fn.easy} · ${info.title}`;
    infoBodyEl.innerHTML = `
      <div class="info-box neutral"><strong>操作步驟：</strong>${info.cue}</div>
      <div class="info-box ok"><strong>合適程度：</strong>${info.rightAmount}</div>
      <div class="info-box warn"><strong>敏感避開區：</strong>${m.avoidSummary}</div>
      ${skinControlHtml}
    `;
  }

  const rng = infoBodyEl.querySelector('#modalSkinRng');
  if (rng) {
    rng.oninput = () => {
      const v = Number(rng.value) / 100;
      state.solidSkin = v >= 0.99;
      state.skinAlphaFocus = v;
      rng.nextElementSibling.textContent = `${rng.value}%`;
      syncVisuals(); renderHud();
    };
  }
  infoModal.classList.add('show');
}

function rebuildRig() {
  ensureValidMuscleForPain();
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

function moveCamera(mode = state.camMode) {
  const s = anchors.sign;
  if (state.step === 0) {
    const target = new THREE.Vector3(0, 1.41, -0.02);
    const offset = mode === 'side'
      ? new THREE.Vector3(s * 1.45, 0.06, 0.30)
      : new THREE.Vector3(s * 0.36, 0.08, -1.48);
    api.flyTo(target.clone().add(offset), target);
    return;
  }
  if (state.step === 1) {
    const target = new THREE.Vector3(s * 0.04, 1.44, -0.02);
    const offset = mode === 'side'
      ? new THREE.Vector3(s * 1.05, 0.08, 0.20)
      : new THREE.Vector3(s * 0.22, 0.12, -1.08);
    api.flyTo(target.clone().add(offset), target);
    return;
  }
  const c = anchors.center;
  if (mode === 'referral') {
    const target = new THREE.Vector3(s * 0.04, 1.52, 0.01);
    api.flyTo(target.clone().add(new THREE.Vector3(s * 0.92, 0.08, 0.34)), target);
  } else if (mode === 'side') {
    const target = new THREE.Vector3(s * 0.05, 1.47, -0.02);
    api.flyTo(target.clone().add(new THREE.Vector3(s * 0.88, 0.08, -0.06)), target);
  } else {
    const target = new THREE.Vector3(c.x * 0.68, c.y - 0.01, c.z);
    api.flyTo(target.clone().add(new THREE.Vector3(s * 0.22, 0.14, -0.84)), target);
  }
}

function syncVisuals() {
  const isStretch = state.step === 3 && state.treatTab === 'stretch';
  stretchHeroEl.classList.toggle('show', isStretch);
  if (isStretch) {
    stretchStepsEl.innerHTML = getFriendly().stretchSteps.map(s => `<span class="s-chip">${s}</span>`).join('');
  }

  const trp = getTrp();
  const lm = anchors.landmarks[trp.landmarkId];
  if (state.step === 0) {
    api.setMuscleFocus(anchors.partIdx, 'hidden');
    api.setSkinColors({ baseAlpha: 1.0 });
    api.setBoneHighlights([]);
    api.setSafetyHighlight([], false);
  } else if (state.step === 1) {
    const pain = getPain();
    const tapIdx = api.getSkinAnchor(pain.skinName, state.side)?.partIndex;
    api.setMuscleFocus(anchors.partIdx, 'hidden');
    api.setSkinColors({ baseAlpha: 1.0, tapped: tapIdx != null && tapIdx >= 0 ? [tapIdx] : [] });
    api.setBoneHighlights([]);
    api.setSafetyHighlight([], false);
  } else if (state.step === 2) {
    const hasArc = !!getDistantArcSkinName();
    api.setMuscleFocus(anchors.partIdx, 'focus');
    api.setSkinColors({
      baseAlpha: state.solidSkin ? 1.0 : state.skinAlphaFocus,
      essential: hasArc ? anchors.essentialParts : anchors.localParts,
      spillover: hasArc ? anchors.spilloverParts : [],
    });
    api.setBoneHighlights(state.examStage === 1 ? [lm.bonePart] : []);
    api.setSafetyHighlight(anchors.safetyIds, true);
  } else {
    api.setMuscleFocus(anchors.partIdx, 'focus');
    api.setSkinColors({ baseAlpha: state.solidSkin ? 1.0 : state.skinAlphaFocus });
    api.setBoneHighlights(state.treatTab === 'cupping' ? [235, anchors.landmarks.acromion.bonePart, anchors.landmarks.scapulaTop.bonePart] : []);
    api.setSafetyHighlight(anchors.safetyIds, true);
  }
}

function syncBubble() {
  if (state.step === 0 || state.step === 1 || (state.step === 3 && state.treatTab === 'stretch')) {
    bubbleEl.classList.remove('show');
    return;
  }
  const trp = getTrp();
  const lm = anchors.landmarks[trp.landmarkId];
  let txt = '';
  if (state.step === 2) {
    txt = state.examStage === 1
      ? `① 先摸「${lm.label}」，沿黃箭咀找點 ${trp.num}`
      : `② 照箭咀方向${trp.techniqueLabel} 5 秒`;
  } else if (state.treatTab === 'massage') {
    txt = state.massageMode === 'hold' ? `穩穩按住 ${getMuscle().massage.hold.seconds} 秒 · 微痠即可` : `順著綠色箭咀慢慢推開`;
  } else if (getFriendly().noCupping) {
    txt = `⚠️ 頸側血管神經密集，切勿拔罐！`;
  } else {
    txt = state.cupMode === 'static' ? `定罐 3 分鐘 · 避開黃藍線與骨頭` : `塗油沿金色軌道輕輕滑動`;
  }
  bubbleEl.textContent = txt;
  bubbleEl.classList.add('show');
}

function renderHeader() {
  btnSide.textContent = state.side === 'R' ? '右側 ⇄' : '左側 ⇄';
  if (state.step === 0) {
    navLeftEl.innerHTML = `<span class="brand">Phasy</span>`;
    navTitleEl.textContent = '點一下哪裡痛？';
  } else if (state.step === 1) {
    navLeftEl.innerHTML = `<button class="pill-btn" id="btnBack">← 重選</button>`;
    navTitleEl.textContent = getPain().label;
    navLeftEl.querySelector('#btnBack').onclick = () => { state.step = 0; state.camMode = 'back'; refreshAll(true); };
  } else if (state.step === 2) {
    navLeftEl.innerHTML = `<button class="pill-btn" id="btnBack">← 換位置</button>`;
    navTitleEl.textContent = getFriendly().easy;
    navLeftEl.querySelector('#btnBack').onclick = () => { state.step = 1; state.camMode = 'back'; refreshAll(true); };
  } else {
    navLeftEl.innerHTML = `<button class="pill-btn" id="btnBack">← 返回</button>`;
    navTitleEl.textContent = `放鬆：${getFriendly().short}`;
    navLeftEl.querySelector('#btnBack').onclick = () => { stopTimer(); state.step = 2; state.camMode = 'back'; refreshAll(true); };
  }
}

function renderHud() {
  if (state.step === 3 && state.treatTab === 'stretch') {
    hudEl.innerHTML = `<button class="fab" id="fabInfo"><span class="ic">❓</span><span class="lb">說明</span></button>`;
    hudEl.querySelector('#fabInfo').onclick = openInfoModal;
    return;
  }
  if (state.step === 0 || state.step === 1) {
    hudEl.innerHTML = `
      <button class="fab ${state.camMode === 'side' ? 'active' : ''}" id="fabTurn"><span class="ic">↻</span><span class="lb">${state.camMode === 'side' ? '背面' : '側面'}</span></button>
      <button class="fab" id="fabInfo"><span class="ic">❓</span><span class="lb">說明</span></button>
    `;
    hudEl.querySelector('#fabTurn').onclick = () => {
      state.camMode = state.camMode === 'side' ? 'back' : 'side';
      moveCamera(state.camMode); renderHud();
    };
    hudEl.querySelector('#fabInfo').onclick = openInfoModal;
    return;
  }
  const hasArc = !!getDistantArcSkinName();
  hudEl.innerHTML = `
    <button class="fab ${state.solidSkin ? 'active' : ''}" id="fabSolid"><span class="ic">👁</span><span class="lb">${state.solidSkin ? '透視' : '實皮'}</span></button>
    <button class="fab ${state.camMode === 'side' ? 'active' : ''}" id="fabSide"><span class="ic">↻</span><span class="lb">${state.camMode === 'side' ? '背面' : '側面'}</span></button>
    <button class="fab" id="fabPosture"><span class="ic">🪑</span><span class="lb">姿勢</span></button>
    <button class="fab" id="fabInfo"><span class="ic">❓</span><span class="lb">說明</span></button>
    ${state.step === 2 && hasArc ? `<button class="fab ${state.camMode === 'referral' ? 'active' : ''}" id="fabRef"><span class="ic">📍</span><span class="lb">${state.camMode === 'referral' ? '回點' : '痛處'}</span></button>` : ''}
  `;
  hudEl.querySelector('#fabSolid').onclick = () => { state.solidSkin = !state.solidSkin; syncVisuals(); renderHud(); };
  hudEl.querySelector('#fabSide').onclick = () => {
    state.camMode = state.camMode === 'side' ? 'back' : 'side';
    moveCamera(state.camMode); renderHud();
  };
  hudEl.querySelector('#fabPosture').onclick = () => postureModal.classList.add('show');
  hudEl.querySelector('#fabInfo').onclick = openInfoModal;
  const fabRef = hudEl.querySelector('#fabRef');
  if (fabRef) fabRef.onclick = () => {
    state.camMode = state.camMode === 'referral' ? 'back' : 'referral';
    moveCamera(state.camMode); renderHud();
  };
}

function renderOverlay() {
  overlayEl.innerHTML = '';
  if (state.step === 0) {
    for (const p of PAIN_AREAS) {
      const target = api.getSkinAnchor(p.skinName, state.side);
      const el = document.createElement('button');
      el.className = 'pin hotspot';
      el.textContent = p.label;
      el.dataset.world = JSON.stringify(target.pos.toArray());
      el.onclick = () => {
        state.painId = p.id;
        ensureValidMuscleForPain();
        state.step = 1;
        state.camMode = 'back';
        refreshAll(true);
      };
      overlayEl.appendChild(el);
    }
    return;
  }
  if (state.step === 1) {
    const cands = getCandidates();
    cands.forEach((c, i) => {
      const mAnc = api.getMuscleAnchors(c.muscleId, state.side);
      const isAct = c.muscleId === state.muscleId;
      const el = document.createElement('button');
      el.className = `pin cand ${isAct ? 'active' : ''}`;
      el.textContent = String(i + 1);
      el.dataset.world = JSON.stringify(mAnc.badgePos.toArray());
      el.onclick = () => {
        if (isAct) { enterExam(c.muscleId); return; }
        state.muscleId = c.muscleId;
        state.trpId = MUSCLES_DATA[c.muscleId].trps[0].id;
        refreshAll(false);
      };
      overlayEl.appendChild(el);

      if (isAct) {
        const tag = document.createElement('div');
        tag.className = 'pin cand-tag';
        tag.textContent = `#${i + 1} ${getFriendly(c.muscleId).easy}`;
        tag.dataset.world = JSON.stringify(mAnc.badgePos.toArray());
        overlayEl.appendChild(tag);
      }
    });
    return;
  }
  if (state.step === 2) {
    const m = getMuscle();
    for (const t of m.trps) {
      const anc = anchors.trps[t.id];
      // Project HTML circle from exact same `surfaceCenter` (+ normal * 0.005) as 3D Search circle & arrows!
      const exactCenter = anc.pos.clone().addScaledVector(anc.normal, 0.005);
      const el = document.createElement('button');
      el.className = `pin trp ${t.id === state.trpId ? 'active' : ''} ${t.type === 'attachment' ? 'attach' : ''}`;
      el.textContent = t.num;
      el.dataset.world = JSON.stringify(exactCenter.toArray());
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
    const p = api.projectToScreen(new THREE.Vector3(...JSON.parse(el.dataset.world)));
    const isCircle = el.classList.contains('trp') || el.classList.contains('cand');
    const pad = isCircle ? 20 : 72;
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
  state.camMode = muscleId === 'm-scalenes' ? 'side' : 'back';
  state.solidSkin = false;
  refreshAll(true);
}

function renderDock() {
  const cands = getCandidates();
  const activeIdx = Math.max(0, cands.findIndex(c => c.muscleId === state.muscleId));

  if (state.step === 0) {
    dockEl.innerHTML = `<p class="q-title">直接點一下身體覺得痛的位置</p>`;
  } else if (state.step === 1) {
    const fn = getFriendly();
    dockEl.innerHTML = `
      <button class="btn primary" id="btnGoExam" style="width:100%;">
        開始檢查 #${activeIdx + 1} ${fn.easy} →
      </button>
      <div class="sub">點 3D 人偶上的數字 1–${cands.length} 切換位置（${fn.hint}）</div>
    `;
    dockEl.querySelector('#btnGoExam').onclick = () => enterExam(state.muscleId);
  } else if (state.step === 2) {
    const pain = getPain();
    const m = getMuscle();
    const t = getTrp();
    const nextTrpIdx = m.trps.findIndex(x => x.id === state.trpId) + 1;
    const nextCand = cands[(activeIdx + 1) % cands.length];
    const nextBtnLabel = nextTrpIdx < m.trps.length
      ? `不太像 · 試點 ${m.trps[nextTrpIdx].num}`
      : (cands.length > 1 ? `換查 #${((activeIdx + 1) % cands.length) + 1} ${getFriendly(nextCand.muscleId).short}` : '試回點 1');

    dockEl.innerHTML = `
      <p class="q-title">按點 ${t.num}${t.type === 'attachment' ? '（附著點 · 輕觸）' : ''} 是不是平時「${pain.label}」那種痛？</p>
      <div class="grid2">
        <button class="btn" id="btnNext">${nextBtnLabel}</button>
        <button class="btn primary" id="btnYes">對，開始放鬆 →</button>
      </div>
    `;
    dockEl.querySelector('#btnNext').onclick = () => {
      if (nextTrpIdx < m.trps.length) { state.trpId = m.trps[nextTrpIdx].id; refreshAll(false); }
      else if (cands.length > 1) enterExam(nextCand.muscleId);
      else { state.trpId = m.trps[0].id; refreshAll(false); }
    };
    dockEl.querySelector('#btnYes').onclick = () => {
      state.step = 3; state.treatTab = 'massage'; resetTimer(); refreshAll(true);
    };
  } else {
    const m = getMuscle();
    const fn = getFriendly();
    const isCup = state.treatTab === 'cupping';
    const isStretch = state.treatTab === 'stretch';
    const noCup = isCup && fn.noCupping;

    dockEl.innerHTML = `
      <div class="seg">
        <button class="${state.treatTab === 'massage' ? 'active' : ''}" data-tab="massage">👐 按摩</button>
        <button class="${state.treatTab === 'cupping' ? 'active' : ''}" data-tab="cupping">🟠 拔罐</button>
        <button class="${state.treatTab === 'stretch' ? 'active' : ''}" data-tab="stretch">🧘 伸展</button>
      </div>
      ${state.treatTab === 'massage' ? `
        <div class="grid2">
          <button class="pill-btn ${state.massageMode === 'hold' ? 'active' : ''}" data-mm="hold">定點按壓（${m.massage.hold.seconds}秒）</button>
          <button class="pill-btn ${state.massageMode === 'glide' ? 'active' : ''}" data-mm="glide">順著推開</button>
        </div>` : ''}
      ${isCup && !noCup ? `
        <div class="grid2">
          <button class="pill-btn ${state.cupMode === 'static' ? 'amber' : ''}" data-cm="static">定罐（3分鐘）</button>
          <button class="pill-btn ${state.cupMode === 'sliding' ? 'amber' : ''}" data-cm="sliding">塗油走罐</button>
        </div>` : ''}
      ${noCup ? `
        <div class="info-box warn" style="text-align:center;">
          <strong>⚠️ 此區域不建議家用拔罐</strong><br>請改用「按摩」或「伸展」安全放鬆。
        </div>` : `
        <div class="sub" style="padding:4px 0 2px;font-weight:600;color:var(--ink);">
          ${isStretch ? '保持溫和拉長感，深呼吸約 30 秒即可'
            : isCup ? (state.cupMode === 'static' ? '沿安全肌腹並排定罐，建議留罐約 3–5 分鐘' : '塗油以輕吸力慢滑，約 2–3 分鐘即可')
            : (state.massageMode === 'hold' ? '穩按維持約 45–60 秒，待痠緊慢慢化開' : '沿肌纖維慢慢推按 8–10 次即可')}
        </div>`}
    `;
    dockEl.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { state.treatTab = b.dataset.tab; refreshAll(false); });
    dockEl.querySelectorAll('[data-mm]').forEach(b => b.onclick = () => { state.massageMode = b.dataset.mm; refreshAll(false); });
    dockEl.querySelectorAll('[data-cm]').forEach(b => b.onclick = () => { state.cupMode = b.dataset.cm; refreshAll(false); });
  }
}

function refreshAll(doFly = false) {
  rebuildRig();
  syncVisuals();
  syncBubble();
  renderHeader();
  renderHud();
  renderOverlay();
  renderDock();
  if (doFly) moveCamera();
}

btnSide.onclick = () => { state.side = state.side === 'R' ? 'L' : 'R'; refreshAll(true); };
document.getElementById('btnClosePosture').onclick = () => postureModal.classList.remove('show');
document.getElementById('btnClosePostureX').onclick = () => postureModal.classList.remove('show');
postureModal.onclick = (e) => { if (e.target === postureModal) postureModal.classList.remove('show'); };
document.getElementById('btnCloseInfo').onclick = () => infoModal.classList.remove('show');
document.getElementById('btnCloseInfoX').onclick = () => infoModal.classList.remove('show');
infoModal.onclick = (e) => { if (e.target === infoModal) infoModal.classList.remove('show'); };

// Direct tap on 3D body in Screen 0 selects nearest pain area and enters Screen 1
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = null;
api.renderer.domElement.addEventListener('pointerdown', e => { downPos = { x: e.clientX, y: e.clientY }; });
api.renderer.domElement.addEventListener('pointerup', e => {
  if (!downPos || state.step !== 0) return;
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;
  const rect = api.renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, api.camera);
  const hits = raycaster.intersectObject(api.skin, false);
  if (!hits.length) return;
  const pt = hits[0].point;
  state.side = pt.x < 0 ? 'R' : 'L';
  let best = PAIN_AREAS[0], bestD = Infinity;
  for (const p of PAIN_AREAS) {
    const t = api.getSkinAnchor(p.skinName, state.side);
    const d = pt.distanceTo(t.pos);
    if (d < bestD) { bestD = d; best = p; }
  }
  state.painId = best.id;
  ensureValidMuscleForPain();
  state.step = 1;
  state.camMode = 'back';
  refreshAll(true);
});

const tStart = performance.now();
function loop() {
  requestAnimationFrame(loop);
  const tSec = (performance.now() - tStart) / 1000;

  if (state.step === 2) {
    const nextStage = (Math.floor(tSec / 4.0) % 2) + 1;
    if (nextStage !== state.examStage) {
      state.examStage = nextStage;
      syncVisuals();
      syncBubble();
    }
  }

  const trp = getTrp();
  const hide3DMarkers = state.step < 2
    || (state.step === 3 && state.treatTab === 'stretch')
    || (state.step === 3 && state.treatTab === 'cupping' && getFriendly().noCupping);
  rig.update(tSec, {
    step: hide3DMarkers ? 1 : state.step,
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
