// MVP1 is a body workspace. This entry point never imports the LLM module.
import { readChecks, saveCheck } from './map-store.js';
import { readSessions, downloadBackup } from './records.js';
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const frame = $('#body-map');
const sideName = { L:'左側', R:'右側', M:'中線' };
const regionFilters = {
  all: /.*/, tmj:/masseter|temporalis/, neck:/trapezius|levator scapulae|splenius|sternocleidomastoid|scalen|capitis|cervicis/,
  'upper-back':/trapezius|rhomboid|latissimus|infraspinatus|supraspinatus|teres|serratus posterior/,
  'low-back':/quadratus lumborum|iliocostalis lumborum|longissimus thoracis|multifidus|latissimus/,
  hips:/gluteus|piriformis|psoas|iliacus|gemellus|obturator|quadratus femoris|tensor fasciae/,
  legs:/femoris|vastus|sartorius|gracilis|pectineus|adductor|gastrocnemius|soleus|tibialis|fibularis|peroneus|popliteus|hallucis|digitorum longus/,
  arms:/deltoid|brachii|brachialis|coraco|carpi|palmaris|pronator|supinator|anconeus/,
};
const translations = { 'quadratus lumborum':'腰方肌', multifidus:'多裂肌', 'latissimus dorsi':'背闊肌', 'iliocostalis lumborum':'腰髂肋肌',
  'longissimus thoracis':'胸最長肌', 'gluteus medius':'臀中肌', 'gluteus maximus':'臀大肌', 'gluteus minimus':'臀小肌', piriformis:'梨狀肌',
  'psoas major':'腰大肌', iliacus:'髂肌', temporalis:'顳肌', 'superficial part of masseter':'咬肌淺部', 'deep part of masseter':'咬肌深部',
  'gastrocnemius, medial head':'腓腸肌內側頭', 'gastrocnemius, lateral head':'腓腸肌外側頭', soleus:'比目魚肌', 'tibialis anterior':'脛前肌',
  infraspinatus:'棘下肌', 'teres minor':'小圓肌', 'teres major':'大圓肌', 'serratus anterior':'前鋸肌' };
let library, supplement, catalog, parts = [], checks = [], selected = null, region = 'all', active = null, referralMode = false;
let storageAvailable = true, noticeTimer;
const context = new Map();
const member = () => $('#member').value;
const helper = () => $('#helper').checked;
const mine = () => checks.filter(c => c.member === member());
const selectedChecks = () => mine().filter(c => c.meshId === selected?.id);
const entryFor = part => catalog.find(m => m.meshes.includes(part.id));
const nameFor = part => entryFor(part)?.nameZh ?? translations[part.name] ?? part.name;
const post = data => frame.contentWindow.postMessage(data, location.origin);
const myContext = () => {
  const key = `${member()}|${selected.id}`;
  if (!context.has(key)) context.set(key, { complaint:'', movement:'', movementScore:'' });
  return context.get(key);
};
function announce(message) {
  clearTimeout(noticeTimer); $('#storage-status').textContent = message;
  noticeTimer = setTimeout(() => { $('#storage-status').textContent = ''; }, 4500);
}
function sourceHtml(source) {
  if (!source) return '';
  const ref = supplement.sources[source.ref ?? source];
  if (ref) return `<details class="source"><summary>檢查依據</summary><a href="${esc(ref.url)}" target="_blank" rel="noopener">${esc(ref.title)}</a><p>本頁提供觀察及記錄，不作診斷。</p></details>`;
  return `<p class="source">來源：${esc(source.ref === 'travell3' ? 'Travell 第 3 版' : source.ref)}${source.page ? `，頁 ${esc(source.page)}` : ''}</p>`;
}
function bodyState() {
  const latest = new Map();
  for (const check of mine()) latest.set(check.pointKey, check);
  const scores = {}, markers = [];
  for (const check of latest.values()) {
    if (check.kind === 'press') scores[check.meshId] = Math.max(scores[check.meshId] ?? 0, check.score);
    if (check.position) markers.push({ id:check.pointKey, meshId:check.meshId, position:check.position, score:check.score });
    for (const point of check.referralPoints ?? []) markers.push({ meshId:point.meshId, position:point.position, referral:true, score:check.score });
  }
  post({ type:'phasy:workspace-state', scores, markers });
  $('#record-count').dataset.count = String(mine().length); $('#record-count').textContent = mine().length;
}
function renderResults() {
  const term = $('#muscle-search').value.trim().toLowerCase();
  const filtered = parts.filter(part => regionFilters[region].test(part.name) && (!term || `${nameFor(part)} ${part.name} ${part.id}`.toLowerCase().includes(term)));
  // Region shortcuts and search change only the list/camera, never which model parts are selectable.
  $('#muscle-results').innerHTML = region === 'all' && !term ? '' : filtered.map(part =>
    `<button data-mesh="${esc(part.id)}" aria-pressed="${selected?.id === part.id}">${esc(nameFor(part))} · ${sideName[part.side] ?? ''}<br><span class="muted">${esc(part.name)}</span></button>`).join('');
  if (region === 'tmj' && (!term || /tmj|關節|temporomandibular/.test(term)))
    $('#muscle-results').insertAdjacentHTML('afterbegin', ['R','L'].map(side => `<button data-joint="${side}">${sideName[side]}顳顎關節 · 耳前</button>`).join(''));
}
function setRegion(next) {
  region = next; $('#muscle-search').value = ''; renderResults();
  $('#regions').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.region === region)));
  const ids = region === 'all' ? [] : parts.filter(p => regionFilters[region].test(p.name)).map(p => p.id);
  post({ type:'phasy:workspace-focus', ids, view:region === 'tmj' ? 'right' : 'back' });
  $('#map-intro').hidden = region !== 'all' || !!selected;
  if (region === 'tmj' && !selected) $('#detail').innerHTML = '<h1>顳顎區 TMJ</h1><p>耳前的顳顎關節、面頰的咬肌及太陽穴的顳肌，一起參與下顎活動。</p><p>先點選咬肌或顳肌。把張口、咀嚼時的不適與觸壓的反應一起比較。</p>';
}
function selectPart(part) {
  if (referralMode && active && part.position) {
    active.referralPoints.push({ meshId:part.id, name:nameFor(part), side:part.side, position:part.position });
    $('#referral-locations').textContent = active.referralPoints.map(p => `${sideName[p.side]}${p.name}`).join('、');
    announce('已標記牽涉位置，檢查的肌肉保持不變。'); return;
  }
  if (active && selected?.id === part.id && part.position) {
    active.position = part.position; $('#point-location').textContent = '已按你剛才在模型上點選的位置標記。'; return;
  }
  selected = part; active = null; referralMode = false;
  $('#map-intro').hidden = true; renderResults(); renderDetail();
}
function selectJoint(side) {
  post({ type:'phasy:workspace-focus', ids:side === 'R' ? ['FMA49001','FMA49007'] : ['FMA49002','FMA49008'], view:side === 'R' ? 'right' : 'left' });
  selectPart({ id:`j-tmj-${side}`, name:'temporomandibular joint', side, isJoint:true, position:null });
}
function renderDetail() {
  if (!selected) return;
  const entry = entryFor(selected), past = selectedChecks(), last = past.at(-1), notes = myContext();
  const movement = entry?.movement;
  $('#detail').innerHTML = `<div class="selected-heading"><span class="side-tag">${sideName[selected.side] ?? '身體'}</span>
    <h1>${esc(nameFor(selected))}</h1><p class="en">${esc(selected.name)}</p>${entry?.action ? `<p>${esc(entry.action)}</p>` : ''}</div>
    ${last ? `<div class="result"><span>最近一次${last.kind === 'press' ? '觸壓' : '觀察'} · ${esc(last.siteName)}</span><br>
      <strong>${last.recheckOf ? `${checks.find(c => c.id === last.recheckOf)?.score ?? '—'} → ` : ''}${last.score}</strong> / 10
      <p>${last.familiar === true ? '重現平時那種痛' : last.familiar === false ? '不是平時那種痛' : '熟悉痛尚未確定'}${last.referralNote ? ` · ${esc(last.referralNote)}` : ''}</p>
      <button data-action="recheck">在同一位置再檢查</button></div>` : ''}
    <section class="observation"><h2>先看看甚麼會引起不適</h2>
      <label for="complaint-note">你的感覺與位置</label><textarea id="complaint-note" data-context="complaint" placeholder="例如：右邊下背緊，站起來時最明顯">${esc(notes.complaint)}</textarea>
      ${movement ? `<div class="site-card" data-assessment="movement"><h3>${esc(movement.name)}</h3><p>${esc(movement.how)}</p>${sourceHtml(movement.source)}</div>` : ''}
      <label for="movement-note">用來比較的動作／姿勢</label><input id="movement-note" data-context="movement" value="${esc(notes.movement)}" placeholder="寫下原來會不舒服、現在可重複比較的動作">
      <label for="movement-score">做這個動作時的不適（0–10，選填）</label><input id="movement-score" data-context="movementScore" type="number" min="0" max="10" value="${esc(notes.movementScore)}">
    </section>
    <h2>${selected.isJoint ? '關節觸壓與動作觀察' : '激痛點與觸壓檢查'}</h2>
    ${entry?.sites.length ? entry.sites.map(site => `<article class="site-card" data-assessment="${site.noPress ? 'locate' : 'press'}"><h3>${esc(site.name)}</h3>
      <p>${esc(site.landmark)}</p>${site.noPress ? '<p class="callout">只用手指輕輕認位，不要向內按。</p>' : ''}
      ${site.referral ? `<p class="muted">${esc(site.referral)}</p>` : ''}
      <button data-action="begin-check" data-site="${esc(site.id)}" ${!helper() && !site.alone ? 'disabled' : ''}>${site.noPress ? '認位及觀察' : '帶領觸壓檢查'}</button>
      ${!helper() && !site.alone ? '<p class="muted">這個位置需要幫手，自己做時先記錄動作感覺。</p>' : ''}${sourceHtml(site.source)}</article>`).join('') :
      '<p class="muted">這條肌肉可以選取及記錄。知識庫尚未提供它的標準按壓方法，不會自行產生按壓位置或力度。</p>'}
    <button class="wide" data-action="custom-point">記錄我在圖上找到的敏感點</button>
    <p class="muted">在模型上點選實際位置後，記號會跟着你的紀錄保存；壓痛點不會自動被判定為激痛點。</p>
    ${past.length ? `<details><summary>此肌肉的 ${past.length} 次觀察</summary>${past.slice().reverse().map(c => `<div class="record-card"><strong>${c.score} / 10 · ${esc(c.siteName)}</strong>${esc(new Date(c.at).toLocaleString('zh-HK'))}<br>${esc(c.referralNote || c.notes || '')}</div>`).join('')}</details>` : ''}`;
}
function beginCheck(site, previous = null) {
  active = { site, previous, position:previous?.position ?? selected.position ?? null, referralPoints:[], pointKey:previous?.pointKey ?? `${selected.id}|${site.id}|${Date.now()}` };
  referralMode = false;
  const noPress = !!site.noPress;
  $('#detail').innerHTML = `<span class="side-tag">${sideName[selected.side]}</span><h1>${esc(nameFor(selected))}</h1>
    <p>${previous ? '再檢查同一位置、同一做法' : '觸壓與受助者的反應'}</p>
    <article class="site-card"><h3>${esc(site.name)}</h3><p>${esc(site.landmark)}</p>
      ${site.position ? `<p><strong>受助者姿勢</strong><br>${esc(site.position)}</p>` : ''}
      ${site.method ? `<p><strong>${helper() ? '幫手的做法' : '自己做的方法'}</strong><br>${esc(!helper() && site.aloneMethod ? site.aloneMethod : site.method)}</p>` : ''}
      ${noPress ? '<p class="callout">只認位，不要向內按。</p>' : ''}
      <p class="pressure-label">${esc(site.pressure || '只記錄實際觀察，不自行加上按壓指引。')}</p>${sourceHtml(site.source)}</article>
    <p class="muted" id="point-location">${active.position ? '會按你在模型上點選的位置保存記號。' : '可在模型上點一下這條肌肉，標記你實際找到的位置。'}</p>
    <form id="palpation-form"><label for="pressure-note">這次的力度／做法（供再檢查時重複）</label><input id="pressure-note" value="${esc(previous?.pressureNote ?? '')}" placeholder="例如：輕觸、指腹平按、同一位幫手">
      <div class="score-readout"><label for="tenderness">${noPress ? '不適分數' : '受助者報告的壓痛分'}</label><output id="score-output">未評分</output></div>
      <input type="range" id="tenderness" min="0" max="10" step="1" value="0"><div class="score-ends"><span>0 · 沒有痛</span><span>10 · 最強</span></div>
      <div class="form-grid"><label>是不是平時那種痛？<select id="familiar" required><option value="">請受助者確認</option><option value="yes">是，平時那種痛</option><option value="no">不是</option><option value="unsure">未能確定</option></select></label>
      <label>痛走到哪裏？<select id="pain-shape" required><option value="">請記錄</option><option value="point">只在按壓點</option><option value="area">周圍一片</option><option value="along">沿着肌肉</option><option value="elsewhere">其他位置</option></select></label></div>
      <label for="referral-note">受助者怎樣描述牽涉位置？</label><textarea id="referral-note" placeholder="例如：按肩頂時，原來頭側那種痛也出現了"></textarea>
      <button type="button" data-action="mark-referral">在 3D 圖上標記牽涉位置</button><p class="muted" id="referral-locations"></p>
      <label for="check-notes">其他觀察</label><textarea id="check-notes" placeholder="例如：摸到硬帶、只有局部壓痛、張口幅度有改變"></textarea>
      <div class="actions"><button type="button" data-action="cancel-check">返回肌肉</button><button type="submit" class="primary" data-action="save-check" disabled>保存${previous ? '再檢查' : '觸壓'}紀錄</button></div>
    </form>`;
}
async function saveObservation(event) {
  event.preventDefault(); if (!active || $('#score-output').textContent === '未評分') return;
  const site = active.site, previous = active.previous;
  const record = { id:`${Date.now()}-${Math.random().toString(36).slice(2, 9)}`, at:new Date().toISOString(), member:member(), meshId:selected.id,
    muscle:entryFor(selected)?.id ?? null, muscleName:nameFor(selected), side:selected.side, helper:helper(),
    siteId:site.id, siteName:site.name, pointKey:active.pointKey, position:active.position,
    coordinateProvenance:active.position ? 'member-selected-on-model' : null, kind:site.noPress ? 'observation' : 'press',
    score:Number($('#tenderness').value), familiar:$('#familiar').value === 'unsure' ? null : $('#familiar').value === 'yes',
    painShape:$('#pain-shape').value, referralNote:$('#referral-note').value.trim(), referralPoints:active.referralPoints,
    pressureNote:$('#pressure-note').value.trim(), notes:$('#check-notes').value.trim(), context:{ ...myContext() },
    source:site.source ?? null, recheckOf:previous?.id ?? null };
  try { await saveCheck(record); } catch { storageAvailable = false; }
  checks.push(record); active = null; referralMode = false; bodyState(); renderDetail();
  announce(storageAvailable ? '已保存，肌肉圖已更新。' : '這次只保存在畫面內，瀏覽器未能寫入紀錄。');
}
function historyView() {
  active = null; referralMode = false;
  $('#detail').innerHTML = `<h1>成員的觀察紀錄</h1><p class="muted">${mine().length} 次觀察 · 保存在這部手機</p>
    <button class="wide" data-action="backup">匯出全部備份</button>${mine().slice().reverse().map(c =>
      `<button class="record-card wide" data-history-id="${esc(c.id)}"><strong>${sideName[c.side]}${esc(c.muscleName)} · ${c.score} / 10</strong>${esc(c.siteName)}<br><span class="muted">${esc(new Date(c.at).toLocaleString('zh-HK'))}</span></button>`).join('') || '<p>還沒有檢查紀錄。可先在 3D 圖上點選肌肉。</p>'}`;
}
document.addEventListener('click', async event => {
  const regionButton = event.target.closest('[data-region]'); if (regionButton) { setRegion(regionButton.dataset.region); return; }
  const muscleButton = event.target.closest('[data-mesh]');
  if (muscleButton) { post({ type:'phasy:workspace-select', id:muscleButton.dataset.mesh }); return; }
  const jointButton = event.target.closest('[data-joint]');
  if (jointButton) {
    selectJoint(jointButton.dataset.joint); return;
  }
  const historyButton = event.target.closest('[data-history-id]');
  if (historyButton) {
    const c = checks.find(c => c.id === historyButton.dataset.historyId);
    if (c.meshId.startsWith('j-tmj-')) selectJoint(c.side);
    else post({ type:'phasy:workspace-select', id:c.meshId }); return;
  }
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'save-check') return; // handled by the form submit event
  if (action === 'begin-check') beginCheck(entryFor(selected).sites.find(s => s.id === event.target.closest('[data-site]').dataset.site));
  if (action === 'custom-point') beginCheck({ id:'member-point', name:'自己找到的敏感點', landmark:'按你在模型上選取的位置，記錄實際觀察。', noPress:entryFor(selected)?.sites.every(site => site.noPress) === true });
  if (action === 'cancel-check') { active = null; referralMode = false; renderDetail(); }
  if (action === 'recheck') {
    const last = selectedChecks().at(-1), site = entryFor(selected)?.sites.find(s => s.id === last.siteId) ?? { id:last.siteId, name:last.siteName, noPress:last.kind !== 'press' };
    beginCheck(site, last);
  }
  if (action === 'mark-referral') { referralMode = !referralMode; event.target.textContent = referralMode ? '正在標記：在身體上點選，再按這裏結束' : '在 3D 圖上標記牽涉位置'; }
  if (action === 'backup') { let sessions = []; try { sessions = await readSessions(); } catch {} downloadBackup(sessions, checks); }
});
document.addEventListener('submit', event => { if (event.target.id === 'palpation-form') saveObservation(event); });
document.addEventListener('input', event => {
  if (event.target.id === 'tenderness') { $('#score-output').textContent = event.target.value; $('[data-action="save-check"]').disabled = false; }
  if (event.target.dataset.context && selected) myContext()[event.target.dataset.context] = event.target.value;
});
$('#muscle-search').addEventListener('input', renderResults);
$('#member').addEventListener('change', () => { active = null; bodyState(); selected ? renderDetail() : historyView(); });
$('#helper').addEventListener('change', () => { active = null; if (selected) renderDetail(); });
$('#history-button').addEventListener('click', historyView);
addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
  if (event.data?.type === 'phasy:workspace-ready') {
    parts = event.data.parts; document.body.dataset.ready = 'true'; bodyState(); renderResults();
  }
  if (event.data?.type === 'phasy:workspace-selected') selectPart(event.data.part);
  if (event.data?.type === 'phasy:workspace-bone-point' && selected?.isJoint) {
    selected.position = event.data.position;
    if (active) { active.position = event.data.position; $('#point-location').textContent = '已按你在模型上點選的關節位置標記。'; }
  }
});
try {
  [library, supplement] = await Promise.all(['library.json', 'assessment-library.json'].map(async file => {
    const response = await fetch(file); if (!response.ok) throw new Error(file); return response.json();
  }));
  catalog = [...library.muscles.map(m => ({ ...m, meshes:Object.values(m.bp3d).filter(Boolean), sites:m.triggerPoints.map(point => {
    const check = m.checks.find(c => c.target === point.id);
    const pressure = library.pressureLevels.find(p => p.id === check?.pressure);
    return { ...point, kind:'trigger-point', position:check?.receiverPosition, method:check?.helperMethod, alone:check?.alone ?? false,
      aloneMethod:check?.aloneMethod, pressure:pressure ? `${pressure.name} · ${pressure.force}。${pressure.howToLearn}` : '',
      referral:`知識庫的牽涉範圍：${point.referral.map(id => library.zones.find(z => z.id === id)?.name ?? id).join('、')}。仍需受助者確認是否平時那種痛。` };
  }) })), ...supplement.muscles, ...(supplement.joints ?? [])];
  try { checks = await readChecks(); } catch { storageAvailable = false; announce('此瀏覽器未能開啟本機紀錄儲存。'); }
  // Handshake works whether the model or the Library finishes first.
  post({ type:'phasy:workspace-handshake' });
} catch (error) { $('#detail').innerHTML = `<h1>未能載入檢查資料</h1><p>${esc(error.message)}</p>`; }
