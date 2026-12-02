(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.BellyHavenReferral = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const REFERRAL_STORAGE_KEY = 'bellyhaven_referral_v1';
  const DEFAULT_APP_URL = 'https://kumaryash294-design.github.io/bellyhaven/';
  const FULL_JOURNEY_DAYS = 280;

  const HEARTFELT_QUOTES = Object.freeze({
    hero: '“Motherhood feels lighter when walked beside someone you love — share your calm haven with another mama-to-be.”',
    buddyShare: '“A gentle word shared with a friend today becomes strength for a sleepless morning tomorrow.”',
    onePaidFriend: '“Because sharing hope with just one fellow mama multiplies the calm for both of you.”',
    threePaidFriends: '“Lift three expecting hearts on their journey, and let yours be our heartfelt gift to you.”',
    shareInviteLine: '“Every tiny heartbeat deserves a calm, loving beginning — I wanted you to have the same gentle haven for your journey.”'
  });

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
      if (storage) storage.setItem(key, val);
    } catch (_) {}
  }

  function safeRemove(storage, key) {
    try {
      if (storage) storage.removeItem(key);
    } catch (_) {}
  }

  function normalizeCode(raw) {
    if (typeof raw !== 'string') return '';
    return raw.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 18);
  }

  function generateReferralCode(userName = '') {
    const cleanPrefix = typeof userName === 'string'
      ? userName.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6)
      : '';
    const prefix = cleanPrefix.length >= 2 ? cleanPrefix : 'MAMA';
    const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
    }
    return `${prefix}-${suffix}`;
  }

  function sanitizeReferralState(raw, userName = '') {
    const src = raw && typeof raw === 'object' ? raw : {};
    const myCode = normalizeCode(src.myCode) || generateReferralCode(userName);
    const referredByCodeRaw = normalizeCode(src.referredByCode);
    const referredByCode = referredByCodeRaw && referredByCodeRaw !== myCode ? referredByCodeRaw : '';
    const buddyShareCount = Math.max(0, Math.floor(Number(src.buddyShareCount) || 0));
    const buddyShareUnlocked = Boolean(src.buddyShareUnlocked) || buddyShareCount >= 1;
    const paidReferrals = Math.max(0, Math.floor(Number(src.paidReferrals) || 0));
    const lastSharedAtIso = typeof src.lastSharedAtIso === 'string' ? src.lastSharedAtIso : '';
    return {
      myCode,
      referredByCode,
      buddyShareCount,
      buddyShareUnlocked,
      paidReferrals,
      lastSharedAtIso
    };
  }

  function loadReferralState(storage = getDefaultStorage(), userName = '') {
    const raw = safeGet(storage, REFERRAL_STORAGE_KEY);
    if (!raw) {
      const fresh = sanitizeReferralState({}, userName);
      safeSet(storage, REFERRAL_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    try {
      return sanitizeReferralState(JSON.parse(raw), userName);
    } catch (_) {
      const fresh = sanitizeReferralState({}, userName);
      safeSet(storage, REFERRAL_STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
  }

  function saveReferralState(nextState, storage = getDefaultStorage()) {
    const clean = sanitizeReferralState(nextState);
    safeSet(storage, REFERRAL_STORAGE_KEY, JSON.stringify(clean));
    return clean;
  }

  function clearReferralStorage(storage = getDefaultStorage()) {
    safeRemove(storage, REFERRAL_STORAGE_KEY);
  }

  function applyInboundReferralFromSearch(searchStr, storage = getDefaultStorage(), userName = '') {
    const current = loadReferralState(storage, userName);
    if (typeof searchStr !== 'string' || !searchStr) {
      return { state: current, applied: false };
    }
    const cleanQuery = searchStr.startsWith('?') ? searchStr.slice(1) : searchStr;
    const params = new URLSearchParams(cleanQuery);
    const candidate = normalizeCode(params.get('ref') || '');
    if (!candidate || candidate === current.myCode) {
      return { state: current, applied: false };
    }
    if (current.referredByCode === candidate) {
      return { state: current, applied: false };
    }
    const updated = saveReferralState(Object.assign({}, current, { referredByCode: candidate }), storage);
    return { state: updated, applied: true, code: candidate };
  }

  function recordShareAction(storage = getDefaultStorage(), userName = '') {
    const current = loadReferralState(storage, userName);
    const updated = saveReferralState(
      Object.assign({}, current, {
        buddyShareCount: current.buddyShareCount + 1,
        buddyShareUnlocked: true,
        lastSharedAtIso: new Date().toISOString()
      }),
      storage
    );
    return updated;
  }

  function syncPaidReferrals(paidCount, storage = getDefaultStorage()) {
    const current = loadReferralState(storage);
    const cleanCount = Math.max(0, Math.floor(Number(paidCount) || 0));
    return saveReferralState(Object.assign({}, current, { paidReferrals: cleanCount }), storage);
  }

  function buildShareUrl(code, currentLocationHref) {
    const cleanCode = normalizeCode(code) || 'MAMA-2026';
    let base = DEFAULT_APP_URL;
    if (typeof currentLocationHref === 'string' && /^https?:\/\//i.test(currentLocationHref)) {
      try {
        const parsed = new URL(currentLocationHref);
        base = `${parsed.origin}${parsed.pathname}`;
      } catch (_) {
        base = DEFAULT_APP_URL;
      }
    }
    return `${base}?ref=${encodeURIComponent(cleanCode)}`;
  }

  function buildReferralShareMessage(refState, currentLocationHref, userName = '') {
    const st = sanitizeReferralState(refState, userName);
    const url = buildShareUrl(st.myCode, currentLocationHref);
    const sender = typeof userName === 'string' && userName.trim() ? ` — ${userName.trim()}` : '';
    return [
      `${HEARTFELT_QUOTES.shareInviteLine}${sender}`,
      '',
      'I use BellyHaven — a calm, 100% private pregnancy & newborn companion (kick counter, baby letters, A–Z baby names & doctor reports).',
      `🎁 Join with my code ${st.myCode} to get $5 off the Full Journey Pass ($14.99 instead of $19.99):`,
      url
    ].join('\n');
  }

  function getEffectiveFullPassOffer(refState) {
    const st = sanitizeReferralState(refState);
    if (st.paidReferrals >= 3) {
      return {
        tier: 'free_3_paid',
        amount: '0.00',
        savings: '19.99',
        dailyRate: '0.00',
        isFree: true,
        badge: '3 Paid Friends • FREE Gift 🎉',
        headline: 'Full Journey Pass Unlocked FREE!',
        subline: '3 friends joined Blossom PRO — your Full Journey Pass is our gift.',
        quote: HEARTFELT_QUOTES.threePaidFriends
      };
    }
    if (st.paidReferrals >= 1 || st.referredByCode) {
      const fromPaid = st.paidReferrals >= 1;
      const amt = 14.99;
      return {
        tier: fromPaid ? 'paid_1_friend' : 'friend_invite',
        amount: amt.toFixed(2),
        savings: '5.00',
        dailyRate: (amt / FULL_JOURNEY_DAYS).toFixed(2),
        isFree: false,
        badge: fromPaid ? '1 Paid Friend • $5 Off' : `Code ${st.referredByCode} • $5 Off`,
        headline: fromPaid ? '1 Paid Friend Reward — $14.99 ($5 Off)' : 'Friend Invite Applied — $14.99 ($5 Off)',
        subline: '40w Pregnancy + Postpartum · Keep Forever · Zero recurring traps.',
        quote: HEARTFELT_QUOTES.onePaidFriend
      };
    }
    if (st.buddyShareUnlocked) {
      const amt = 17.99;
      return {
        tier: 'buddy_share',
        amount: amt.toFixed(2),
        savings: '2.00',
        dailyRate: (amt / FULL_JOURNEY_DAYS).toFixed(2),
        isFree: false,
        badge: 'Buddy Share • $2 Off',
        headline: 'Buddy Share Unlocked — $17.99 ($2 Off)',
        subline: 'Thank you for sharing BellyHaven! Pay once, keep forever.',
        quote: HEARTFELT_QUOTES.buddyShare
      };
    }
    const baseAmt = 19.99;
    return {
      tier: 'standard',
      amount: baseAmt.toFixed(2),
      savings: '0.00',
      dailyRate: (baseAmt / FULL_JOURNEY_DAYS).toFixed(2),
      isFree: false,
      badge: 'Save 55% • Best Value',
      headline: 'Full Journey Pass — $19.99',
      subline: '40w Pregnancy + Postpartum · Keep Forever · Zero recurring charges.',
      quote: HEARTFELT_QUOTES.hero
    };
  }

  function getShortDiscountHint(refState) {
    const offer = getEffectiveFullPassOffer(refState);
    if (offer.isFree) {
      return '✨ Full Journey Pass unlocked FREE via 3 Paid Friends!';
    }
    if (offer.tier === 'paid_1_friend' || offer.tier === 'friend_invite') {
      return '✨ $14.99 ($5 off) unlocked! 3 Paid Friends = FREE Forever';
    }
    if (offer.tier === 'buddy_share') {
      return '✨ Buddy Share active: $17.99 ($2 off) · 1 Paid Friend = $14.99 · 3 Paid = FREE';
    }
    return '✨ Share app = $17.99 ($2 off) · 1 Paid Friend = $14.99 · 3 Paid = FREE';
  }

  return {
    REFERRAL_STORAGE_KEY,
    DEFAULT_APP_URL,
    HEARTFELT_QUOTES,
    normalizeCode,
    generateReferralCode,
    sanitizeReferralState,
    loadReferralState,
    saveReferralState,
    clearReferralStorage,
    applyInboundReferralFromSearch,
    recordShareAction,
    syncPaidReferrals,
    buildShareUrl,
    buildReferralShareMessage,
    getEffectiveFullPassOffer,
    getShortDiscountHint
  };
});
