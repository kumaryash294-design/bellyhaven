(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.BellyHavenOnboarding = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const ONBOARDING_DONE_KEY = 'bellyhaven_onboarding_done_v1';
  const ONBOARDING_PREFS_KEY = 'bellyhaven_onboarding_prefs_v1';
  const TOTAL_STEPS = 5;

  const STEP_QUOTES = Object.freeze([
    {
      badge: 'Step 1 · Privacy First 🛡️',
      quote: '“To carry a child is to carry a quiet universe within — you deserve a companion just as gentle, calm, and fiercely private.”'
    },
    {
      badge: 'Step 2 · Your Stage & Name 🌸',
      quote: '“Every family story begins softly — share your name and chapter so BellyHaven feels made just for you.”'
    },
    {
      badge: 'Step 3 · Important Date 📅',
      quote: '“Even a gentle estimate gives your weeks a steady compass — you can refine any date whenever you wish.”'
    },
    {
      badge: 'Step 4 · Your Rhythm 🌿',
      quote: '“You do not need every answer today — take each week one steady, loving breath at a time.”'
    },
    {
      badge: 'Step 5 · Ready for You ✨',
      quote: '“Tiny heartbeats, quiet mornings, brave beginnings — may every milestone remind you how wonderfully you are doing.”'
    }
  ]);

  const GOAL_OPTIONS = Object.freeze([
    { id: 'growth', label: '🍓 Baby Growth & Letters' },
    { id: 'kicks', label: '👣 Kicks & Contractions' },
    { id: 'vitals', label: '🩺 Weight & BP Safety' },
    { id: 'birthplan', label: '🎒 Birth Plan & Bag' },
    { id: 'names', label: '👶 A–Z Baby Names' }
  ]);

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
      if (storage) storage.setItem(key, String(val));
    } catch (_) {}
  }

  function safeRemove(storage, key) {
    try {
      if (storage) storage.removeItem(key);
    } catch (_) {}
  }

  function createDefaultPrefs() {
    return {
      privacyAccepted: true,
      stage: 'pregnant',
      firstName: '',
      dateMode: 'lmp',
      dateStr: '',
      babyName: '',
      birthDateIso: '',
      journeyType: 'first',
      ageGroup: '26-34',
      goals: ['growth', 'vitals'],
      updatedAtIso: ''
    };
  }

  function sanitizePrefs(raw) {
    const def = createDefaultPrefs();
    if (!raw || typeof raw !== 'object') return def;
    const validGoalIds = new Set(GOAL_OPTIONS.map((g) => g.id));
    const goals = Array.isArray(raw.goals)
      ? raw.goals.filter((g) => validGoalIds.has(g))
      : def.goals.slice();
    return {
      privacyAccepted: raw.privacyAccepted !== false,
      stage: raw.stage === 'postpartum' ? 'postpartum' : 'pregnant',
      firstName: typeof raw.firstName === 'string' ? raw.firstName.trim().slice(0, 40) : '',
      dateMode: raw.dateMode === 'edd' ? 'edd' : 'lmp',
      dateStr: typeof raw.dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.dateStr) ? raw.dateStr : '',
      babyName: typeof raw.babyName === 'string' ? raw.babyName.trim().slice(0, 40) : '',
      birthDateIso: typeof raw.birthDateIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.birthDateIso) ? raw.birthDateIso : '',
      journeyType: raw.journeyType === 'experienced' ? 'experienced' : 'first',
      ageGroup: ['under25', '26-34', '35+', 'skip'].includes(raw.ageGroup) ? raw.ageGroup : '26-34',
      goals: goals.length > 0 ? goals : def.goals.slice(),
      updatedAtIso: typeof raw.updatedAtIso === 'string' ? raw.updatedAtIso : ''
    };
  }

  function hasCompletedOnboarding(storage = getDefaultStorage()) {
    return safeGet(storage, ONBOARDING_DONE_KEY) === 'true';
  }

  function markOnboardingDone(done = true, storage = getDefaultStorage()) {
    if (done) {
      safeSet(storage, ONBOARDING_DONE_KEY, 'true');
    } else {
      safeRemove(storage, ONBOARDING_DONE_KEY);
    }
    return hasCompletedOnboarding(storage);
  }

  function loadOnboardingPrefs(storage = getDefaultStorage()) {
    const raw = safeGet(storage, ONBOARDING_PREFS_KEY);
    if (!raw) return createDefaultPrefs();
    try {
      return sanitizePrefs(JSON.parse(raw));
    } catch (_) {
      return createDefaultPrefs();
    }
  }

  function saveOnboardingPrefs(prefs, storage = getDefaultStorage()) {
    const clean = sanitizePrefs(Object.assign({}, prefs || {}, { updatedAtIso: new Date().toISOString() }));
    safeSet(storage, ONBOARDING_PREFS_KEY, JSON.stringify(clean));
    return clean;
  }

  function clearOnboardingStorage(storage = getDefaultStorage()) {
    safeRemove(storage, ONBOARDING_DONE_KEY);
    safeRemove(storage, ONBOARDING_PREFS_KEY);
  }

  function shouldAutoOpenOnboarding(ctx = {}, storage = getDefaultStorage()) {
    if (hasCompletedOnboarding(storage)) return false;
    if (ctx.pinEnabled) return false;
    if (ctx.profileDateStr) return false;
    if (ctx.postpartumEnabled) return false;
    return true;
  }

  return {
    ONBOARDING_DONE_KEY,
    ONBOARDING_PREFS_KEY,
    TOTAL_STEPS,
    STEP_QUOTES,
    GOAL_OPTIONS,
    createDefaultPrefs,
    sanitizePrefs,
    hasCompletedOnboarding,
    markOnboardingDone,
    loadOnboardingPrefs,
    saveOnboardingPrefs,
    clearOnboardingStorage,
    shouldAutoOpenOnboarding
  };
});
