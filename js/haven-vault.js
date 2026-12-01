(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BellyHavenVault = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PIN_STORAGE_KEY = 'bellyhaven_privacy_pin_v1';
  const BABY_NAMES_KEY = 'bellyhaven_baby_names_v1';
  const VAULT_DB_NAME = 'bellyhaven_vault_db';
  const VAULT_STORE_NAME = 'photos';
  const VAULT_FALLBACK_KEY = 'bellyhaven_vault_fallback_v1';
  const FREE_VAULT_PHOTO_LIMIT = 3;

  function getDefaultStorage() {
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch (_) {
      return null;
    }
  }

  function safeGet(storage, key) {
    try {
      return storage ? storage.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function safeSet(storage, key, val) {
    try {
      if (!storage) return false;
      storage.setItem(key, val);
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeRemove(storage, key) {
    try {
      if (!storage) return;
      storage.removeItem(key);
    } catch (_) {
      // Ignore storage error
    }
  }

  /* ---------------- 4-DIGIT APP PRIVACY PIN ---------------- */

  function isValidPinFormat(pin) {
    return typeof pin === 'string' && /^\d{4}$/.test(pin);
  }

  function fallbackDigest(str) {
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < str.length; i += 1) {
      const ch = str.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 = (Math.imul(h2 ^ ch, 0x85ebca6b) >>> 0);
    }
    return `fnv:${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
  }

  async function hashPinWithSalt(pin, salt) {
    const payload = `bellyhaven-pin:${salt}:${pin}`;
    if (
      typeof crypto !== 'undefined' &&
      crypto.subtle &&
      typeof crypto.subtle.digest === 'function' &&
      typeof TextEncoder !== 'undefined'
    ) {
      try {
        const bytes = new TextEncoder().encode(payload);
        const buf = await crypto.subtle.digest('SHA-256', bytes);
        const hex = Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        return `sha256:${hex}`;
      } catch (_) {
        // Fall through to deterministic digest in restricted contexts
      }
    }
    return fallbackDigest(payload);
  }

  function loadPinRecord(storage = getDefaultStorage()) {
    const raw = safeGet(storage, PIN_STORAGE_KEY);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
        return parsed;
      }
    } catch (_) {
      return null;
    }
    return null;
  }

  function hasPrivacyPin(storage = getDefaultStorage()) {
    return Boolean(loadPinRecord(storage));
  }

  async function setPrivacyPin(pin, storage = getDefaultStorage()) {
    if (!isValidPinFormat(pin)) {
      return { ok: false, error: 'Enter a 4-digit PIN (numbers 0–9 only).' };
    }
    const salt = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const hash = await hashPinWithSalt(pin, salt);
    safeSet(storage, PIN_STORAGE_KEY, JSON.stringify({ salt, hash, updatedAtMs: Date.now() }));
    return { ok: true };
  }

  async function verifyPrivacyPin(pin, storage = getDefaultStorage()) {
    const rec = loadPinRecord(storage);
    if (!rec) return true;
    if (!isValidPinFormat(pin)) return false;
    const candidateHash = await hashPinWithSalt(pin, rec.salt);
    return candidateHash === rec.hash;
  }

  function clearPrivacyPin(storage = getDefaultStorage()) {
    safeRemove(storage, PIN_STORAGE_KEY);
  }

  /* ---------------- BABY NAME SHORTLIST PAD ---------------- */

  function sanitizeBabyNames(list) {
    if (!Array.isArray(list)) return [];
    return list
      .filter((item) => item && typeof item === 'object' && typeof item.name === 'string' && item.name.trim())
      .map((item) => ({
        id: typeof item.id === 'string' && item.id ? item.id : `bname_${Date.now()}`,
        name: item.name.replace(/\s+/g, ' ').trim().slice(0, 40),
        category:
          item.category === 'girl' || item.category === 'boy' || item.category === 'neutral'
            ? item.category
            : 'neutral',
        meaning: typeof item.meaning === 'string' ? item.meaning.trim().slice(0, 120) : '',
        favorite: Boolean(item.favorite),
        partnerLoved: Boolean(item.partnerLoved),
        createdAtMs: Number.isFinite(item.createdAtMs) ? item.createdAtMs : Date.now()
      }))
      .slice(0, 120);
  }

  function loadBabyNames(storage = getDefaultStorage()) {
    const raw = safeGet(storage, BABY_NAMES_KEY);
    if (!raw) return [];
    try {
      return sanitizeBabyNames(JSON.parse(raw));
    } catch (_) {
      return [];
    }
  }

  function saveBabyNames(list, storage = getDefaultStorage()) {
    const clean = sanitizeBabyNames(list);
    safeSet(storage, BABY_NAMES_KEY, JSON.stringify(clean));
    return clean;
  }

  function addBabyName(list, entry = {}) {
    const current = sanitizeBabyNames(list);
    const cleanName = typeof entry.name === 'string' ? entry.name.replace(/\s+/g, ' ').trim().slice(0, 40) : '';
    if (!cleanName) return { list: current, added: false, reason: 'empty' };
    if (current.some((i) => i.name.toLowerCase() === cleanName.toLowerCase())) {
      return { list: current, added: false, reason: 'duplicate' };
    }
    const nextItem = {
      id: `bname_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      category:
        entry.category === 'girl' || entry.category === 'boy' || entry.category === 'neutral'
          ? entry.category
          : 'neutral',
      meaning: typeof entry.meaning === 'string' ? entry.meaning.trim().slice(0, 120) : '',
      favorite: Boolean(entry.favorite),
      partnerLoved: Boolean(entry.partnerLoved),
      createdAtMs: Date.now()
    };
    return { list: [nextItem, ...current].slice(0, 120), added: true, item: nextItem };
  }

  function filterBabyNames(list, filter = 'all') {
    const clean = sanitizeBabyNames(list);
    if (filter === 'favorites') return clean.filter((i) => i.favorite);
    if (filter === 'girl' || filter === 'boy' || filter === 'neutral') {
      return clean.filter((i) => i.category === filter);
    }
    return clean;
  }

  function clearBabyNamesStorage(storage = getDefaultStorage()) {
    safeRemove(storage, BABY_NAMES_KEY);
    return [];
  }

  /* ---------------- PRIVATE BUMP & ULTRASOUND PHOTO VAULT (INDEXEDDB + FALLBACK) ---------------- */

  function shouldUseFallbackVault() {
    if (typeof indexedDB === 'undefined') return true;
    try {
      if (typeof location !== 'undefined' && location.protocol === 'file:') {
        return true;
      }
    } catch (_) {}
    return false;
  }

  function loadFallbackPhotos(storage = getDefaultStorage()) {
    const raw = safeGet(storage, VAULT_FALLBACK_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveFallbackPhotos(list, storage = getDefaultStorage()) {
    safeSet(storage, VAULT_FALLBACK_KEY, JSON.stringify(list));
  }

  function openPhotoDb() {
    if (shouldUseFallbackVault()) {
      return Promise.reject(new Error('IndexedDB unavailable'));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('IndexedDB open timeout'));
        }
      }, 1500);
      try {
        const req = indexedDB.open(VAULT_DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(VAULT_STORE_NAME)) {
            db.createObjectStore(VAULT_STORE_NAME, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => {
          if (settled) {
            try { req.result.close(); } catch (_) {}
            return;
          }
          settled = true;
          clearTimeout(timer);
          resolve(req.result);
        };
        req.onerror = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(req.error || new Error('Failed opening Vault DB'));
        };
      } catch (err) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(err);
        }
      }
    });
  }

  async function listVaultPhotos() {
    try {
      const db = await openPhotoDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(VAULT_STORE_NAME, 'readonly');
        const req = tx.objectStore(VAULT_STORE_NAME).getAll();
        req.onsuccess = () => {
          const rows = Array.isArray(req.result) ? req.result : [];
          rows.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
          db.close();
          resolve(rows);
        };
        req.onerror = () => {
          db.close();
          reject(req.error || new Error('Failed reading photos'));
        };
      });
    } catch (_) {
      const fallback = loadFallbackPhotos();
      fallback.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      return fallback;
    }
  }

  async function saveVaultPhoto(photoInput) {
    const record = {
      id: `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      dataUrl: String((photoInput && photoInput.dataUrl) || ''),
      week: Math.max(0, Math.min(42, Math.round(Number(photoInput && photoInput.week) || 0))),
      tag: photoInput && photoInput.tag === 'ultrasound' ? 'ultrasound' : 'bump',
      caption: String((photoInput && photoInput.caption) || '').trim().slice(0, 120),
      createdAtMs: Date.now()
    };
    try {
      const db = await openPhotoDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
        tx.objectStore(VAULT_STORE_NAME).put(record);
        tx.oncomplete = () => {
          db.close();
          resolve(record);
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error || new Error('Failed saving photo'));
        };
      });
    } catch (_) {
      const next = [record, ...loadFallbackPhotos()].slice(0, 20);
      saveFallbackPhotos(next);
      return record;
    }
  }

  async function deleteVaultPhoto(photoId) {
    try {
      const db = await openPhotoDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
        tx.objectStore(VAULT_STORE_NAME).delete(photoId);
        tx.oncomplete = () => {
          db.close();
          resolve(true);
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error || new Error('Failed deleting photo'));
        };
      });
    } catch (_) {
      const next = loadFallbackPhotos().filter((p) => p.id !== photoId);
      saveFallbackPhotos(next);
      return true;
    }
  }

  async function clearVaultPhotos() {
    safeRemove(getDefaultStorage(), VAULT_FALLBACK_KEY);
    try {
      const db = await openPhotoDb();
      return await new Promise((resolve) => {
        const tx = db.transaction(VAULT_STORE_NAME, 'readwrite');
        tx.objectStore(VAULT_STORE_NAME).clear();
        tx.oncomplete = () => {
          db.close();
          resolve(true);
        };
        tx.onerror = () => {
          db.close();
          resolve(false);
        };
      });
    } catch (_) {
      return true;
    }
  }

  function resizeImageFileToDataUrl(file, maxDimension = 960, quality = 0.84) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error('No image selected'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read selected file'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image file'));
        img.onload = () => {
          const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round((img.width || maxDimension) * scale));
          const h = Math.max(1, Math.round((img.height || maxDimension) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          try {
            resolve(canvas.toDataURL('image/jpeg', quality));
          } catch (_) {
            resolve(String(reader.result || ''));
          }
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(file);
    });
  }

  function exportStampedMilestoneCard(photo, milestoneName) {
    return new Promise((resolve, reject) => {
      if (!photo || !photo.dataUrl) {
        reject(new Error('Missing photo'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Unable to render image'));
      img.onload = () => {
        const footerH = 74;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(480, img.width);
        canvas.height = Math.round((img.height / img.width) * canvas.width) + footerH;
        const ctx = canvas.getContext('2d');
        const photoH = canvas.height - footerH;

        ctx.fillStyle = '#fff9f8';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, photoH);

        const grad = ctx.createLinearGradient(0, photoH, canvas.width, canvas.height);
        grad.addColorStop(0, '#C95A78');
        grad.addColorStop(1, '#D86B85');
        ctx.fillStyle = grad;
        ctx.fillRect(0, photoH, canvas.width, footerH);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';
        const badgeText = photo.tag === 'ultrasound' ? 'Ultrasound Keepsake' : 'Bump Milestone';
        ctx.fillText(`Week ${photo.week} · ${milestoneName || badgeText}`, 24, photoH + 34);

        ctx.font = '15px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        const subText = photo.caption || `${badgeText} · Saved privately on BellyHaven`;
        ctx.fillText(subText.slice(0, 70), 24, photoH + 58);

        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed exporting image'));
          }
        }, 'image/png');
      };
      img.src = photo.dataUrl;
    });
  }

  return {
    PIN_STORAGE_KEY,
    BABY_NAMES_KEY,
    FREE_VAULT_PHOTO_LIMIT,
    isValidPinFormat,
    hasPrivacyPin,
    setPrivacyPin,
    verifyPrivacyPin,
    clearPrivacyPin,
    loadBabyNames,
    saveBabyNames,
    addBabyName,
    filterBabyNames,
    clearBabyNamesStorage,
    listVaultPhotos,
    saveVaultPhoto,
    deleteVaultPhoto,
    clearVaultPhotos,
    resizeImageFileToDataUrl,
    exportStampedMilestoneCard
  };
});
