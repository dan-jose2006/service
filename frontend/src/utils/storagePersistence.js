// Permanent client-side persistence helper using IndexedDB (for large media blobs)
// and localStorage (for lightweight workspace JSON state & detection history logs).

const DB_NAME = 'riceguard_media_db';
const DB_VERSION = 1;
const STORE_NAME = 'media_blobs';
const HISTORY_STORAGE_KEY = 'riceguard_persisted_history_v1';
const WORKSPACE_PREFIX = 'riceguard_workspace_v1_';
const MAX_HISTORY_ENTRIES = 100;

function openMediaDB() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB.'));
  });
}

/**
 * Save a File or Blob (supports 100MB+ videos and images) into IndexedDB.
 */
export async function saveMediaBlob(key, fileOrBlob, metadata = {}) {
  if (!key || !fileOrBlob) return false;
  try {
    const db = await openMediaDB();
    const record = {
      key,
      blob: fileOrBlob,
      name: metadata.name || (fileOrBlob.name || `${key}.bin`),
      mimeType: metadata.mimeType || fileOrBlob.type || 'application/octet-stream',
      size: fileOrBlob.size || 0,
      timestamp: metadata.timestamp || Date.now(),
      ...metadata,
    };

    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
      tx.oncomplete = () => db.close();
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    });
  } catch (err) {
    console.warn('saveMediaBlob fallback (IndexedDB unavailable):', err);
    return false;
  }
}

/**
 * Load a stored File/Blob from IndexedDB and create a fresh Object URL.
 */
export async function loadMediaBlob(key) {
  if (!key) return null;
  try {
    const db = await openMediaDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const record = req.result;
        if (record && record.blob) {
          const url = URL.createObjectURL(record.blob);
          resolve({
            ...record,
            url,
          });
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
      tx.onerror = () => {
        db.close();
        resolve(null);
      };
    });
  } catch (err) {
    console.warn('loadMediaBlob fallback:', err);
    return null;
  }
}

/**
 * Remove a stored media blob from IndexedDB.
 */
export async function clearMediaBlob(key) {
  if (!key) return false;
  try {
    const db = await openMediaDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
      tx.oncomplete = () => db.close();
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    });
  } catch (err) {
    console.warn('clearMediaBlob fallback:', err);
    return false;
  }
}

/**
 * Strip oversized data: URLs before serializing JSON state to localStorage
 * so large base64 frames or annotated canvases never blow the 5MB quota.
 */
function sanitizeForLocalStorage(value, depth = 0) {
  if (value === null || value === undefined || depth > 8) return value;
  if (typeof value === 'string') {
    if (value.startsWith('data:image/') && value.length > 150_000) {
      return '';
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForLocalStorage(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = sanitizeForLocalStorage(v, depth + 1);
    }
    return out;
  }
  return value;
}

/**
 * Save JSON state for a workspace key (e.g. 'drone_video_workspace', 'image_detection_workspace').
 */
export function saveWorkspaceState(workspaceKey, stateObj) {
  if (!workspaceKey || typeof window === 'undefined') return false;
  try {
    const payload = {
      savedAt: Date.now(),
      data: stateObj,
    };
    window.localStorage.setItem(
      `${WORKSPACE_PREFIX}${workspaceKey}`,
      JSON.stringify(payload)
    );
    return true;
  } catch (err) {
    // Retry with oversized data URLs stripped if quota was exceeded
    try {
      const sanitized = {
        savedAt: Date.now(),
        data: sanitizeForLocalStorage(stateObj),
      };
      window.localStorage.setItem(
        `${WORKSPACE_PREFIX}${workspaceKey}`,
        JSON.stringify(sanitized)
      );
      return true;
    } catch (innerErr) {
      console.warn(`saveWorkspaceState(${workspaceKey}) failed:`, innerErr);
      return false;
    }
  }
}

/**
 * Load JSON state for a workspace key.
 */
export function loadWorkspaceState(workspaceKey) {
  if (!workspaceKey || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${WORKSPACE_PREFIX}${workspaceKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.data ? parsed.data : parsed;
  } catch (err) {
    console.warn(`loadWorkspaceState(${workspaceKey}) failed:`, err);
    return null;
  }
}

/**
 * Clear JSON state for a workspace key.
 */
export function clearWorkspaceState(workspaceKey) {
  if (!workspaceKey || typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${WORKSPACE_PREFIX}${workspaceKey}`);
  } catch (err) {
    console.warn(`clearWorkspaceState(${workspaceKey}) failed:`, err);
  }
}

/**
 * Read persisted detection history entries sorted newest-first.
 */
export function getPersistedDetectionHistory() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('getPersistedDetectionHistory failed:', err);
    return [];
  }
}

/**
 * Prepend or update a detection scan entry in persisted history.
 */
export function appendDetectionHistoryLog(entry) {
  if (!entry || typeof window === 'undefined') return [];
  try {
    const current = getPersistedDetectionHistory();
    const entryId = String(entry.id || `scan_${Date.now()}`);
    const normalized = {
      ...entry,
      id: entryId,
      created_at: entry.created_at || new Date().toISOString(),
    };

    const filtered = current.filter((item) => String(item.id) !== entryId);
    let next = [normalized, ...filtered].slice(0, MAX_HISTORY_ENTRIES);

    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      return next;
    } catch (quotaErr) {
      // Strip heavy thumbnails/data URLs so history entries remain durable
      next = sanitizeForLocalStorage(next).slice(0, 40);
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
      return next;
    }
  } catch (err) {
    console.warn('appendDetectionHistoryLog failed:', err);
    return [];
  }
}

/**
 * Remove a single persisted detection history item by id.
 */
export function removePersistedDetectionHistoryItem(id) {
  if (id === undefined || id === null || typeof window === 'undefined') return [];
  try {
    const current = getPersistedDetectionHistory();
    const targetId = String(id);
    const next = current.filter((item) => String(item.id) !== targetId);
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch (err) {
    console.warn('removePersistedDetectionHistoryItem failed:', err);
    return [];
  }
}

/**
 * Clear all persisted detection history entries.
 */
export function clearPersistedDetectionHistory() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch (err) {
    console.warn('clearPersistedDetectionHistory failed:', err);
  }
}

/**
 * Merge backend /api/history items with locally persisted history entries,
 * deduplicating by id or (filename + created_at within 3s) and preserving workspace snapshots.
 */
export function mergeAndDeduplicateHistory(backendItems = [], persistedItems = []) {
  const merged = [];
  const seenIds = new Set();

  const pushUnique = (item) => {
    if (!item) return;
    const idKey = String(item.id);
    if (seenIds.has(idKey)) return;

    const itemTs = Date.parse(item.created_at || '') || 0;
    const dupIdx = merged.findIndex((existing) => {
      if (String(existing.id) === idKey) return true;
      const existingTs = Date.parse(existing.created_at || '') || 0;
      return (
        existing.filename &&
        item.filename &&
        existing.filename === item.filename &&
        Math.abs(existingTs - itemTs) < 4000 &&
        existing.analysis_type === item.analysis_type
      );
    });

    if (dupIdx >= 0) {
      // Enrich existing item with any workspaceSnapshot / annotated_url / frames it may carry
      merged[dupIdx] = {
        ...item,
        ...merged[dupIdx],
        workspaceSnapshot: merged[dupIdx].workspaceSnapshot || item.workspaceSnapshot,
      };
      return;
    }

    seenIds.add(idKey);
    merged.push(item);
  };

  persistedItems.forEach(pushUnique);
  backendItems.forEach(pushUnique);

  merged.sort((a, b) => {
    const ta = Date.parse(a.created_at || '') || 0;
    const tb = Date.parse(b.created_at || '') || 0;
    return tb - ta;
  });

  return merged;
}
