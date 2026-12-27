// THROWAWAY — ticket 13. Three teaching layouts on the existing Session route.
// ?teaching=1&variant=A uses the Session's real plan; ?demo=teaching is read-only.
// The Library supplies all instructions. The 3D view highlights muscles, never invented points.
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SIDE = { L: '左側', R: '右側' };
const GROUP = { stretch: 'stretches', manual: 'manual', cupping: 'cupping' };
const VARIANTS = { A: '逐步帶領', B: '圖文對照', C: '操作清單' };

// Use the first duration in the Library's stated range, in its original unit.
// Unknown wording leaves the clock unset instead of inventing a treatment duration.
function duration(item) {
  const match = item.rightAmount?.time?.match(/(\d+)(?:\s*(?:至|–|-)\s*\d+)?\s*(秒|分鐘)/);
  return match ? Number(match[1]) * (match[2] === '分鐘' ? 60 : 1) : null;
}

export function mountTeaching(root, { library, items, onComplete, onBack }) {
  const entries = items.flatMap(p => {
    const muscle = library.muscles.find(m => m.id === p.muscle);
    const item = muscle?.[GROUP[p.kind]]?.find(x => x.id === p.id);
    return item ? [{ ...p, item, muscle }] : [];
  });
  if (!entries.length) {
    root.innerHTML = '<p>知識庫沒有可顯示的處理步驟。</p><button data-teach="back">返回處理方案</button>';
    const back = () => onBack();
    root.querySelector('button').addEventListener('click', back);
    return () => root.querySelector('button')?.removeEventListener('click', back);
  }
  const cupping = entries[0].kind === 'cupping';
  let variant = new URL(location.href).searchParams.get('variant') || 'A';
  if (!(variant in VARIANTS)) variant = 'A';
  let current = 0, step = 0, seconds = null, remaining = null, deadline = null;
  let completed = new Set(), clockDone = false, disposed = false;
  const viewer = document.createElement('iframe');
  viewer.className = 'teach-model';
  viewer.title = '本輪處理肌肉的 3D 位置，可轉動及縮放';
  let viewerReady = false, modelMessage = '正在載入 3D 肌肉模型…';
  const active = () => entries[current];
  const targetIds = () => (cupping ? entries : [active()]).flatMap(e =>
    (e.kind === 'stretch' ? (e.item.targets ?? [e.muscle.id]) : [e.muscle.id]).flatMap(id => {
      const m = library.muscles.find(m => m.id === id);
      return e.sides.map(side => m?.bp3d?.[side]).filter(Boolean);
    }));
  viewer.src = `3d/?embed=1&targets=${encodeURIComponent(targetIds().join(','))}`;
  const clockText = () => remaining == null ? '未設定' : clockDone ? '時間到' :
    `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
  const setClock = () => {
    const durations = (cupping ? entries : [active()]).map(e => duration(e.item));
    // A shared cupping clock must fit every placement's stated duration.
    seconds = durations.every(n => n != null) && new Set(durations).size === 1 ? durations[0] : null;
    remaining = seconds; deadline = null; clockDone = false;
  };
  setClock();

  const landmark = e => {
    const point = e.muscle.triggerPoints.find(p => p.id === e.item.target);
    return point ? point.landmark + (point.noPress ? ' 只用手指輕輕認位，不要向內按。' : '') : e.muscle.attachments;
  };
  const instructions = e => e.kind === 'cupping' ? [
    { label: '放在哪裏', text: e.item.position },
    { label: '杯的大小', text: e.item.cupSize },
    { label: '方法', text: e.item.method === 'sliding' ? '走罐（杯在皮膚上慢慢滑動）' : '定罐（杯留在原位）' },
  ] : [
    ...(e.item.startPosition ? [{ label: '開始姿勢', text: e.item.startPosition }] : []),
    ...(e.kind === 'manual' && e.item.target ? [{ label: '先認位', text: landmark(e) }] : []),
    ...(e.item.steps ?? []).map((text, i) => ({ label: `步驟 ${i + 1}`, text })),
  ];
  const title = e => `${e.item.name}・${e.sides.map(s => SIDE[s]).join('、')}`;
  const source = e => `<details class="teach-source"><summary>查看來源</summary><p>${esc(library.sources[e.item.source?.ref] ?? e.item.source?.ref)}<br>${esc(e.item.source?.page)}</p></details>`;
  const amount = e => `<section class="teach-amount" aria-label="合適程度"><h3>合適程度</h3><dl>
    ${[['力度', 'strength'], ['時間', 'time'], ['正確感覺', 'right'], ['不對的感覺', 'wrong']].map(([name, key]) =>
      `<dt>${name}</dt><dd>${esc(e.item.rightAmount?.[key])}</dd>`).join('')}</dl>
    ${e.item.reps ? `<p>次數：${esc(e.item.reps)}</p>` : ''}</section>`;
  const clock = () => `<section class="teach-timer" aria-label="步驟計時器">
    <p>${cupping ? '所有杯放好後，一起計時' : '到達保持姿勢的步驟後，再開始計時'}</p>
    <output class="teach-clock" aria-label="剩餘時間">${clockText()}</output>
    ${seconds == null ? '<p class="hint">請依照上面的時間指引，本項沒有預設計時。</p>' : `<div class="choices">
      <button data-teach="clock" ${clockDone ? 'disabled' : ''}>${deadline ? '暫停' : remaining < seconds ? '繼續計時' : '開始計時'}</button>
      <button data-teach="reset">重新計時</button></div><p class="hint">預設取知識庫所列時間的下限，完成一組後可重新計時。</p>`}
    <p class="teach-clock-status" role="status">${clockDone ? '本次計時完成，請依照步驟慢慢放鬆。' : ''}</p>
  </section>`;
  const stepCard = (line, i, checkable) => `<${checkable ? 'label' : 'div'} class="teach-line ${i === step ? 'current' : ''}">
    ${checkable ? `<input type="checkbox" data-check-step="${i}" ${completed.has(`${current}|${i}`) ? 'checked' : ''}>` : ''}
    <span><strong>${esc(line.label)}</strong><span>${esc(line.text)}</span></span></${checkable ? 'label' : 'div'}>`;

  function render() {
    const e = active(), lines = instructions(e);
    const tabs = entries.length > 1 && !cupping ? `<div class="teach-item-tabs" aria-label="處理項目">${entries.map((x, i) =>
      `<button data-teach="item" data-value="${i}" aria-pressed="${i === current}">${esc(x.item.name)}・${x.sides.map(s => SIDE[s]).join('、')}</button>`).join('')}</div>` : '';
    const cards = cupping ? entries.map(x => `<article class="card" data-teaching-item="${esc(x.id)}"><h3>${esc(title(x))}</h3>
      ${instructions(x).map((line, i) => stepCard(line, i, false)).join('')}${amount(x)}${source(x)}</article>`).join('') :
      `<article class="teach-instructions" data-teaching-item="${esc(e.id)}"><h2>${esc(title(e))}</h2>
        <p class="en">${esc(e.muscle.nameZh)} · ${esc(e.muscle.nameEn)}</p>
        ${variant === 'A' ? `<p class="hint">第 ${step + 1} / ${lines.length} 段</p>${stepCard(lines[step], step, false)}
          <div class="teach-step-nav"><button data-teach="prev" ${step === 0 ? 'disabled' : ''}>上一段</button>
          <button data-teach="next" ${step === lines.length - 1 ? 'disabled' : ''}>下一段</button></div>` :
          lines.map((line, i) => stepCard(line, i, variant === 'C')).join('')}
        ${variant === 'C' ? `<p class="hint">已核對 ${lines.filter((_, i) => completed.has(`${current}|${i}`)).length} / ${lines.length} 段</p>` : ''}
        ${amount(e)}${source(e)}</article>`;
    const stateText = cupping ? `本輪共 ${entries.length} 個放杯項目，共用一個計時器。` :
      `項目 ${current + 1} / ${entries.length} · ${e.sides.map(s => SIDE[s]).join('、')} · ${variant === 'A' ? `第 ${step + 1} 段` : VARIANTS[variant]}`;
    // Keep the iframe attached: removing or reparenting it reloads its WebGL context.
    if (!root.querySelector('.teach-layout')) {
      root.innerHTML = `<div class="teach-state" role="status"></div><div class="teach-tabs-slot"></div>
        <div class="teach-layout"><section class="teach-anatomy"><div class="teach-viewer-slot"></div>
          <p class="teach-model-status hint" role="status"></p><p class="hint">青色顯示本項肌肉。請按文字認位；模型顯示肌肉範圍。</p></section>
          <div class="teach-content"></div><div class="teach-clock-panel"></div></div>
        <div class="teach-finish"><button data-teach="back">返回處理方案</button><button class="primary" data-teach="complete">本輪完成</button></div>
        <nav class="teach-switcher" aria-label="教學版面比較"><button data-teach="variant-prev" aria-label="上一個版面">←</button>
          <span></span><button data-teach="variant-next" aria-label="下一個版面">→</button></nav>`;
      root.querySelector('.teach-viewer-slot').append(viewer);
    }
    root.dataset.variant = variant;
    root.querySelector('.teach-layout').className = `teach-layout teach-${variant}`;
    root.querySelector('.teach-state').textContent = stateText;
    root.querySelector('.teach-tabs-slot').innerHTML = tabs;
    root.querySelector('.teach-content').innerHTML = cards;
    root.querySelector('.teach-clock-panel').innerHTML = clock();
    root.querySelector('.teach-switcher span').textContent = `${variant}・${VARIANTS[variant]}`;
    root.querySelector('.teach-model-status').textContent = modelMessage;
  }

  function switchVariant(delta) {
    const keys = Object.keys(VARIANTS);
    variant = keys[(keys.indexOf(variant) + delta + keys.length) % keys.length];
    const url = new URL(location.href); url.searchParams.set('variant', variant);
    history.replaceState(null, '', url);
    render();
  }
  const updateClock = () => {
    if (!deadline || disposed) return;
    remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    const el = root.querySelector('.teach-clock'); if (el) el.textContent = clockText();
    if (remaining === 0) {
      deadline = null; clockDone = true; render();
      try { navigator.vibrate?.([200, 100, 200]); } catch { /* unavailable on some phones */ }
    }
  };
  const interval = setInterval(updateClock, 200);
  const click = event => {
    const button = event.target.closest('[data-teach]');
    if (!button || button.disabled) return;
    switch (button.dataset.teach) {
      case 'back': onBack(); return;
      case 'complete': onComplete(); return;
      case 'prev': step--; break;
      case 'next': step++; break;
      case 'variant-prev': switchVariant(-1); return;
      case 'variant-next': switchVariant(1); return;
      case 'item':
        current = Number(button.dataset.value); step = 0; setClock();
        if (viewerReady) viewer.contentWindow.postMessage({ type: 'phasy:focus', ids: targetIds() }, location.origin);
        break;
      case 'clock':
        if (deadline) { updateClock(); deadline = null; }
        else if (seconds != null && remaining > 0) deadline = Date.now() + remaining * 1000;
        break;
      case 'reset': setClock(); break;
    }
    render();
  };
  const change = event => {
    const box = event.target.closest('[data-check-step]'); if (!box) return;
    const key = `${current}|${box.dataset.checkStep}`;
    box.checked ? completed.add(key) : completed.delete(key); render();
  };
  const keydown = event => {
    if (event.target.closest('input, textarea, select, [contenteditable], button, iframe') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); switchVariant(event.key === 'ArrowRight' ? 1 : -1); }
  };
  const message = event => {
    if (event.origin !== location.origin || event.source !== viewer.contentWindow || event.data?.type !== 'phasy:focused') return;
    viewerReady = true;
    modelMessage = event.data.missing?.length ? '部分肌肉未有對應模型，請按文字認位。' : '單指轉動，雙指縮放。';
    root.querySelector('.teach-model-status').textContent = modelMessage;
    // An item may have changed while the model was still loading.
    const requested = targetIds();
    const answered = [...(event.data.ids ?? []), ...(event.data.missing ?? [])];
    if (requested.some(id => !answered.includes(id)) || answered.some(id => !requested.includes(id)))
      viewer.contentWindow.postMessage({ type: 'phasy:focus', ids: requested }, location.origin);
  };
  root.addEventListener('click', click); root.addEventListener('change', change);
  addEventListener('keydown', keydown); addEventListener('message', message);
  render();
  return () => {
    disposed = true; clearInterval(interval);
    root.removeEventListener('click', click); root.removeEventListener('change', change);
    removeEventListener('keydown', keydown); removeEventListener('message', message);
    viewer.remove();
  };
}
