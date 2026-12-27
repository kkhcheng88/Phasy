/**
 * Headless mobile Edge verification of Z-Anatomy 3D GLB + three-mesh-bvh.
 * Serves repo root over localhost, loads verify/index.html on 390x844 DPR=2 mobile viewport,
 * runs raycast/FPS benchmark, and saves 6 visual QA screenshots.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const HERE = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/i, '$1');
const REPO_ROOT = path.resolve(HERE, '..', '..', '..', '..', '..');
const BP_NM = path.resolve(HERE, '..', '..', 'bodyparts3d', 'build', 'package.json');
const puppeteer = createRequire(BP_NM)('puppeteer-core');

const OUT_SHOTS = path.join(HERE, 'screenshots');
fs.mkdirSync(OUT_SHOTS, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
};

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  const filePath = path.join(REPO_ROOT, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(REPO_ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); res.end('Not found'); return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const url = `http://127.0.0.1:${port}/.scratch/phasy/data/z-anatomy/verify/index.html`;

const browser = await puppeteer.launch({
  executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  headless: true,
  args: ['--ignore-gpu-blocklist'],
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const logs = [];
  page.on('console', (m) => logs.push(m.type() + ': ' + m.text()));
  page.on('pageerror', (e) => logs.push('pageerror: ' + e.message));

  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction('window.__ready === true', { timeout: 60000 });

  const gl = await page.evaluate(() => {
    const c = document.createElement('canvas').getContext('webgl2');
    const d = c && c.getExtension('WEBGL_debug_renderer_info');
    return d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'n/a';
  });

  const bench = await page.evaluate(() => window.__api.benchmarkRaycast());

  // 1. Full body Back
  await page.evaluate(() => window.__api.showFullBody('back'));
  await page.screenshot({ path: path.join(OUT_SHOTS, '01-full-back.png') });

  // 2. Full body Front
  await page.evaluate(() => window.__api.showFullBody('front'));
  await page.screenshot({ path: path.join(OUT_SHOTS, '02-full-front.png') });

  // 3. Lower Back deep focus: Quadratus Lumborum (R) + Kidneys safety layer
  await page.evaluate(() => {
    const m = window.__api.manifest;
    const ql = m.coreRegions.lower_back.muscles.find(x => x.muscleId === 'm-quadratus-lumborum');
    window.__api.focusScenario({
      title: 'Deep Focus: Quadratus Lumborum (R) + Kidneys',
      focusMuscleIds: ql.meshes.R,
      safetyIds: ql.safetyAvoidIds.R,
      viewDir: [-0.35, 0.1, -1],
      zoom: 0.85,
    });
  });
  await page.screenshot({ path: path.join(OUT_SHOTS, '03-ql-kidney.png') });

  // 4. Hips/Glutes deep focus: Piriformis (R) + Sciatic Nerve safety layer
  await page.evaluate(() => {
    const m = window.__api.manifest;
    const pf = m.coreRegions.hips_glutes.muscles.find(x => x.muscleId === 'm-piriformis');
    window.__api.focusScenario({
      title: 'Deep Focus: Piriformis (R) + Sciatic Nerve',
      focusMuscleIds: pf.meshes.R,
      safetyIds: pf.safetyAvoidIds.R,
      viewDir: [-0.3, 0.05, -1],
      zoom: 0.78,
    });
  });
  await page.screenshot({ path: path.join(OUT_SHOTS, '04-piriformis-sciatic.png') });

  // 5. Neck/Shoulder focus: SCM + Scalenes (R) + Carotid/Jugular/Brachial Plexus safety layer
  await page.evaluate(() => {
    const m = window.__api.manifest;
    const scm = m.coreRegions.neck_shoulder.muscles.find(x => x.muscleId === 'm-scm');
    const sc = m.coreRegions.neck_shoulder.muscles.find(x => x.muscleId === 'm-scalenes');
    window.__api.focusScenario({
      title: 'Neck Focus: SCM & Scalenes (R) + Carotid/Brachial Plexus',
      focusMuscleIds: [...scm.meshes.R, ...sc.meshes.R],
      safetyIds: [...new Set([...scm.safetyAvoidIds.R, ...sc.safetyAvoidIds.R])],
      viewDir: [-0.85, 0.1, 0.55],
      zoom: 0.65,
    });
  });
  await page.screenshot({ path: path.join(OUT_SHOTS, '05-neck-carotid-plexus.png') });

  // 6. TMJ close-up: Masseter + Temporalis (R) + Facial Nerve & Superficial Temporal Artery
  await page.evaluate(() => {
    const m = window.__api.manifest;
    const ma = m.coreRegions.tmj.muscles.find(x => x.muscleId === 'm-masseter');
    const te = m.coreRegions.tmj.muscles.find(x => x.muscleId === 'm-temporalis');
    window.__api.focusScenario({
      title: 'TMJ Focus: Masseter & Temporalis (R) + Facial Nerve/Artery',
      focusMuscleIds: [...ma.meshes.R, ...te.meshes.R],
      safetyIds: [...new Set([...ma.safetyAvoidIds.R, ...te.safetyAvoidIds.R])],
      viewDir: [-0.95, 0.05, 0.3],
      zoom: 0.52,
    });
  });
  await page.screenshot({ path: path.join(OUT_SHOTS, '06-tmj-masseter-nerve.png') });

  // 7. Upper Trapezius (R) sanity check after upstream Z-Anatomy name-swap fix
  await page.evaluate(() => {
    const m = window.__api.manifest;
    const trap = m.coreRegions.neck_shoulder.muscles.find(x => x.muscleId === 'm-trap-upper');
    window.__api.focusScenario({
      title: 'Sanity Check: Upper Trapezius (R)',
      focusMuscleIds: trap.meshes.R,
      safetyIds: trap.safetyAvoidIds.R,
      viewDir: [-0.25, 0.15, -1],
      zoom: 0.72,
    });
  });
  await page.screenshot({ path: path.join(OUT_SHOTS, '07-upper-trapezius-check.png') });

  const report = { gl, viewport: '390x844 @2x', bench, logs };
  fs.writeFileSync(path.join(HERE, 'verify-report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
  server.close();
}
