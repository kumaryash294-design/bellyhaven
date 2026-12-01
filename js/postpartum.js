(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const calc = require('./calculations');
    module.exports = factory(calc);
  } else {
    root.BellyHavenPostpartum = factory(root.PregnancyCalc);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (calc) {
  'use strict';

  const POSTPARTUM_STORAGE_KEY = 'bellyhaven_postpartum_v1';

  const WEEKLY_GUIDES = [
    { minWeek: 0, maxWeek: 1, title: 'Week 0–1 · Gentle Rest & First Feeds', tip: 'Skin-to-skin warmth, frequent feeding cues, and plenty of water help your body recover and establish supply.' },
    { minWeek: 2, maxWeek: 3, title: 'Weeks 2–3 · Cluster Feeds & Healing', tip: 'Lochia bleeding gradually lightens. Keep hydrating and ask your partner for uninterrupted rest stretches.' },
    { minWeek: 4, maxWeek: 5, title: 'Weeks 4–5 · Steady Rhythms', tip: 'Watch baby’s social smiles emerging soon. Track wet diapers if feeding patterns shift.' },
    { minWeek: 6, maxWeek: 8, title: 'Weeks 6–8 · Postpartum OB Follow-Up', tip: 'Time for your 6-week medical clearance, pelvic floor check, and gentle mood & sleep reflection.' },
    { minWeek: 9, maxWeek: 52, title: 'Beyond Week 8 · Thriving Together', tip: 'Continue nourishing meals, vitamins, and joyful tummy-time milestones at your own calm pace.' }
  ];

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

  function createDefaultPostpartumState() {
    return {
      enabled: false,
      birthDateIso: '',
      babyName: '',
      activeFeed: null,
      feeds: [],
      diapers: [],
      checkins: []
    };
  }

  function sanitizeActiveFeed(raw) {
    if (!raw || typeof raw !== 'object' || !Number.isFinite(raw.startedAtMs)) return null;
    return {
      side: raw.side === 'right' ? 'right' : 'left',
      startedAtMs: raw.startedAtMs
    };
  }

  function sanitizeFeeds(list) {
    if (!Array.isArray(list)) return [];
    return list
      .filter((f) => f && typeof f === 'object' && Number.isFinite(f.timestampMs))
      .map((f) => ({
        id: typeof f.id === 'string' && f.id ? f.id : `feed_${f.timestampMs}`,
        type: f.type === 'bottle' ? 'bottle' : 'breast',
        side: f.side === 'left' || f.side === 'right' ? f.side : '',
        durationSec: calc ? calc.sanitizePositiveInt(f.durationSec, 0) : Math.max(0, Math.round(Number(f.durationSec) || 0)),
        amountMl: calc ? calc.sanitizePositiveInt(f.amountMl, 0) : Math.max(0, Math.round(Number(f.amountMl) || 0)),
        timestampMs: f.timestampMs
      }))
      .slice(0, 120);
  }

  function sanitizeDiapers(list) {
    if (!Array.isArray(list)) return [];
    return list
      .filter((d) => d && typeof d === 'object' && Number.isFinite(d.timestampMs))
      .map((d) => ({
        id: typeof d.id === 'string' && d.id ? d.id : `diaper_${d.timestampMs}`,
        kind: d.kind === 'dirty' || d.kind === 'both' ? d.kind : 'wet',
        timestampMs: d.timestampMs
      }))
      .slice(0, 120);
  }

  function sanitizeCheckins(list) {
    if (!Array.isArray(list)) return [];
    return list
      .filter((c) => c && typeof c === 'object')
      .map((c) => ({
        id: typeof c.id === 'string' && c.id ? c.id : `ppchk_${Date.now()}`,
        dateStr: typeof c.dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.dateStr) ? c.dateStr : '',
        mood: typeof c.mood === 'string' ? c.mood.slice(0, 32) : '',
        recovery: typeof c.recovery === 'string' ? c.recovery.slice(0, 48) : '',
        note: typeof c.note === 'string' ? c.note.trim().slice(0, 300) : '',
        createdAtMs: Number.isFinite(c.createdAtMs) ? c.createdAtMs : Date.now()
      }))
      .slice(0, 60);
  }

  function sanitizePostpartumState(raw) {
    const base = createDefaultPostpartumState();
    if (!raw || typeof raw !== 'object') return base;
    const validBirth = raw.birthDateIso && calc && calc.parseLocalDate(raw.birthDateIso)
      ? raw.birthDateIso
      : '';
    return {
      enabled: Boolean(raw.enabled),
      birthDateIso: validBirth,
      babyName: typeof raw.babyName === 'string' ? raw.babyName.replace(/\s+/g, ' ').trim().slice(0, 40) : '',
      activeFeed: sanitizeActiveFeed(raw.activeFeed),
      feeds: sanitizeFeeds(raw.feeds),
      diapers: sanitizeDiapers(raw.diapers),
      checkins: sanitizeCheckins(raw.checkins)
    };
  }

  function loadPostpartumState(storage = getDefaultStorage()) {
    const raw = safeGet(storage, POSTPARTUM_STORAGE_KEY);
    if (!raw) return createDefaultPostpartumState();
    try {
      return sanitizePostpartumState(JSON.parse(raw));
    } catch (_) {
      return createDefaultPostpartumState();
    }
  }

  function savePostpartumState(state, storage = getDefaultStorage()) {
    const clean = sanitizePostpartumState(state);
    safeSet(storage, POSTPARTUM_STORAGE_KEY, JSON.stringify(clean));
    return clean;
  }

  function clearPostpartumStorage(storage = getDefaultStorage()) {
    safeRemove(storage, POSTPARTUM_STORAGE_KEY);
    return createDefaultPostpartumState();
  }

  function computePostpartumAge(birthDateIso, referenceDate = new Date()) {
    const fallbackGuide = WEEKLY_GUIDES[0];
    const parsed = birthDateIso && calc ? calc.parseLocalDate(birthDateIso) : null;
    if (!parsed) {
      return {
        valid: false,
        daysOld: 0,
        weeksOld: 0,
        remainderDays: 0,
        ageLabel: 'Set birth date',
        guide: fallbackGuide
      };
    }

    const daysOld = Math.max(0, calc.diffCalendarDays(parsed, referenceDate));
    const weeksOld = Math.floor(daysOld / 7);
    const remainderDays = daysOld % 7;
    const guide =
      WEEKLY_GUIDES.find((g) => weeksOld >= g.minWeek && weeksOld <= g.maxWeek) ||
      WEEKLY_GUIDES[WEEKLY_GUIDES.length - 1];

    const ageLabel = weeksOld === 0
      ? `Day ${daysOld} postpartum`
      : `Week ${weeksOld}, Day ${remainderDays}`;

    return {
      valid: true,
      daysOld,
      weeksOld,
      remainderDays,
      ageLabel,
      guide
    };
  }

  function isSameLocalDay(tsMs, referenceDate = new Date()) {
    const d = new Date(tsMs);
    return (
      d.getFullYear() === referenceDate.getFullYear() &&
      d.getMonth() === referenceDate.getMonth() &&
      d.getDate() === referenceDate.getDate()
    );
  }

  function computeTodayFeedStats(feeds = [], referenceDate = new Date()) {
    const todayFeeds = (Array.isArray(feeds) ? feeds : []).filter((f) => isSameLocalDay(f.timestampMs, referenceDate));
    const lastFeed = Array.isArray(feeds) && feeds.length > 0 ? feeds[0] : null;
    const totalBottleMl = todayFeeds
      .filter((f) => f.type === 'bottle')
      .reduce((sum, f) => sum + (f.amountMl || 0), 0);
    return {
      todayCount: todayFeeds.length,
      totalBottleMl,
      lastFeed
    };
  }

  function computeTodayDiaperStats(diapers = [], referenceDate = new Date()) {
    const today = (Array.isArray(diapers) ? diapers : []).filter((d) => isSameLocalDay(d.timestampMs, referenceDate));
    let wet = 0;
    let dirty = 0;
    today.forEach((d) => {
      if (d.kind === 'wet' || d.kind === 'both') wet += 1;
      if (d.kind === 'dirty' || d.kind === 'both') dirty += 1;
    });
    return {
      totalToday: today.length,
      wetToday: wet,
      dirtyToday: dirty
    };
  }

  return {
    POSTPARTUM_STORAGE_KEY,
    WEEKLY_GUIDES,
    createDefaultPostpartumState,
    sanitizePostpartumState,
    loadPostpartumState,
    savePostpartumState,
    clearPostpartumStorage,
    computePostpartumAge,
    computeTodayFeedStats,
    computeTodayDiaperStats
  };
});
