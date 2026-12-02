const DB_NAME = 'cursed-cassette-audio';
const DB_VERSION = 1;
const STORE = 'blobs';

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

export async function putAudioBlob(id, blob) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(blob, id);
    tx.oncomplete = () => { db.close(); resolve(id); };
    tx.onerror = () => { const err = tx.error; db.close(); reject(err || new Error('IndexedDB put failed')); };
    tx.onabort = () => { const err = tx.error; db.close(); reject(err || new Error('IndexedDB put aborted')); };
  });
}

export async function getAudioBlob(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(id);
    let value = null;
    req.onsuccess = () => { value = req.result ?? null; };
    tx.oncomplete = () => { db.close(); resolve(value); };
    tx.onerror = () => { const err = tx.error; db.close(); reject(err || new Error('IndexedDB get failed')); };
    tx.onabort = () => { const err = tx.error; db.close(); reject(err || new Error('IndexedDB get aborted')); };
  });
}

export async function deleteAudioBlob(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { const err = tx.error; db.close(); reject(err || new Error('IndexedDB delete failed')); };
    tx.onabort = () => { const err = tx.error; db.close(); reject(err || new Error('IndexedDB delete aborted')); };
  });
}