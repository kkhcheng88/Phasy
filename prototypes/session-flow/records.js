// Member Session records stay in this browser. No API key is ever part of a record.
const DB_NAME = 'phasy-records';
let opening;

function database() {
  return opening ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('sessions', { keyPath: 'recordId' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveSession(session) {
  const db = await database();
  await new Promise((resolve, reject) => {
    const tx = db.transaction('sessions', 'readwrite');
    tx.objectStore('sessions').put({ ...session, recordId: `${session.startedAt}|${session.receiver.slot}` });
    tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
  });
}

export async function readSessions() {
  const db = await database();
  return new Promise((resolve, reject) => {
    const req = db.transaction('sessions').objectStore('sessions').getAll();
    req.onsuccess = () => resolve(req.result.sort((a, b) => b.startedAt.localeCompare(a.startedAt)));
    req.onerror = () => reject(req.error);
  });
}

export function downloadBackup(sessions, mapChecks = []) {
  const blob = new Blob([JSON.stringify({ app: 'phasy-backup', version: mapChecks.length ? 2 : 1, exportedAt: new Date().toISOString(), sessions,
    ...(mapChecks.length ? { mapChecks } : {}) }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob), link = document.createElement('a');
  const now = new Date(), pad = n => String(n).padStart(2, '0');
  link.href = url; link.download = `phasy-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
