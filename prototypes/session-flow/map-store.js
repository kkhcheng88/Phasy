// The map stores individual observations, including user-placed coordinates and a re-check chain.
let opening;
function db() {
  return opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('phasy-muscle-map', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('checks', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function readChecks() {
  const database = await db();
  return new Promise((resolve, reject) => {
    const request = database.transaction('checks').objectStore('checks').getAll();
    request.onsuccess = () => resolve(request.result.sort((a, b) => a.at.localeCompare(b.at)));
    request.onerror = () => reject(request.error);
  });
}
export async function saveCheck(check) {
  const database = await db();
  return new Promise((resolve, reject) => {
    const tx = database.transaction('checks', 'readwrite'); tx.objectStore('checks').put(check);
    tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
  });
}
