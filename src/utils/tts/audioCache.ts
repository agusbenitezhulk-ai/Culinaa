const DB_NAME = 'culina_tts_audio_cache_v1';
const STORE_NAME = 'clips';
const MAX_DB_ITEMS = 80;
const MAX_MEMORY_URLS = 60;

interface CachedClipRecord {
  key: string;
  mimeType: string;
  buffer: ArrayBuffer;
  lastUsedAt: number;
}

const memoryObjectUrls = new Map<string, string>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          store.createIndex('lastUsedAt', 'lastUsedAt', { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

function rememberMemoryUrl(key: string, url: string) {
  if (memoryObjectUrls.has(key)) {
    memoryObjectUrls.delete(key);
  } else if (memoryObjectUrls.size >= MAX_MEMORY_URLS) {
    const oldestKey = memoryObjectUrls.keys().next().value;
    if (oldestKey) {
      const oldUrl = memoryObjectUrls.get(oldestKey);
      memoryObjectUrls.delete(oldestKey);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
    }
  }
  memoryObjectUrls.set(key, url);
}

export function getCachedMemoryUrl(key: string): string | null {
  const existing = memoryObjectUrls.get(key);
  if (!existing) return null;
  // Refresh LRU position
  memoryObjectUrls.delete(key);
  memoryObjectUrls.set(key, existing);
  return existing;
}

export async function getCachedAudioUrl(key: string): Promise<string | null> {
  const inMemory = getCachedMemoryUrl(key);
  if (inMemory) return inMemory;

  const db = await openCacheDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);

      req.onsuccess = () => {
        const record = req.result as CachedClipRecord | undefined;
        if (!record || !record.buffer) {
          resolve(null);
          return;
        }
        // Touch LRU timestamp
        record.lastUsedAt = Date.now();
        store.put(record);

        const blob = new Blob([record.buffer], {
          type: record.mimeType || 'audio/wav',
        });
        const url = URL.createObjectURL(blob);
        rememberMemoryUrl(key, url);
        resolve(url);
      };

      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function storeCachedAudioFromBase64(
  key: string,
  base64: string,
  mimeType = 'audio/wav'
): Promise<string> {
  const binaryStr = atob(base64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }

  const blob = new Blob([bytes], { type: mimeType });
  const url = URL.createObjectURL(blob);
  rememberMemoryUrl(key, url);

  const db = await openCacheDb();
  if (!db) return url;

  // Persist asynchronously without blocking playback
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const record: CachedClipRecord = {
      key,
      mimeType,
      buffer: bytes.buffer.slice(0),
      lastUsedAt: Date.now(),
    };
    store.put(record);

    const countReq = store.count();
    countReq.onsuccess = () => {
      if (countReq.result > MAX_DB_ITEMS) {
        const index = store.index('lastUsedAt');
        let toDelete = countReq.result - MAX_DB_ITEMS;
        const cursorReq = index.openCursor();
        cursorReq.onsuccess = () => {
          const cursor = cursorReq.result;
          if (cursor && toDelete > 0) {
            cursor.delete();
            toDelete -= 1;
            cursor.continue();
          }
        };
      }
    };
  } catch {
    // Ignore IndexedDB quota/transaction errors cleanly
  }

  return url;
}
