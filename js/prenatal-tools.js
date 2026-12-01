(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const calc = require('./calculations');
    module.exports = factory(calc);
  } else {
    root.BellyHavenPrenatalTools = factory(root.PregnancyCalc);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (calc) {
  'use strict';

  const WELLNESS_STORAGE_KEY = 'bellyhaven_daily_wellness_v1';
  const SCANS_STORAGE_KEY = 'bellyhaven_prenatal_scans_v1';
  const DEFAULT_WATER_GOAL = 8;
  const MIN_WATER_GOAL = 4;
  const MAX_WATER_GOAL = 16;

  const DEFAULT_VITAMINS = [
    { id: 'folic-prenatal', label: 'Prenatal / Folic Acid' },
    { id: 'iron', label: 'Iron' },
    { id: 'calcium-vitd', label: 'Calcium + Vit D' },
    { id: 'dha-omega3', label: 'DHA / Omega-3' }
  ];

  const PRENATAL_SCAN_SCHEDULE = [
    {
      id: 'scan-viability',
      minWeek: 6,
      maxWeek: 9,
      targetWeek: 8,
      trimester: 1,
      category: 'Ultrasound',
      title: 'Viability & Dating Ultrasound',
      summary: 'Confirms gestational sac location, early fetal heartbeat, and accurate due date.'
    },
    {
      id: 'lab-first-trimester',
      minWeek: 8,
      maxWeek: 12,
      targetWeek: 10,
      trimester: 1,
      category: 'Labs',
      title: '1st Trimester Blood Panel & Urine Culture',
      summary: 'Checks CBC/hemoglobin, blood type & Rh factor, thyroid (TSH), rubella/viral screen, and UTI check.'
    },
    {
      id: 'scan-nt-nipt',
      minWeek: 11,
      maxWeek: 13,
      targetWeek: 12,
      trimester: 1,
      category: 'Screening',
      title: 'NT Scan & Double Marker / NIPT Screening',
      summary: 'Measures nuchal translucency thickness and optional chromosomal risk screening.'
    },
    {
      id: 'scan-anomaly-tiffa',
      minWeek: 18,
      maxWeek: 22,
      targetWeek: 20,
      trimester: 2,
      category: 'Ultrasound',
      title: 'Level-2 Anatomy (TIFFA / Anomaly) Scan',
      summary: 'Detailed look at fetal heart chambers, brain, spine, limbs, amniotic fluid, and placenta position.'
    },
    {
      id: 'lab-gtt-glucose',
      minWeek: 24,
      maxWeek: 28,
      targetWeek: 26,
      trimester: 2,
      category: 'Labs',
      title: 'Glucose Tolerance Test (GTT) & Hemoglobin',
      summary: 'Screens for gestational diabetes and checks mid-pregnancy iron levels.'
    },
    {
      id: 'vaccine-tdap-antid',
      minWeek: 27,
      maxWeek: 32,
      targetWeek: 28,
      trimester: 3,
      category: 'Vaccine',
      title: 'Tdap Booster & Anti-D (if Rh-Negative)',
      summary: 'Passes protective pertussis (whooping cough) antibodies to baby before birth.'
    },
    {
      id: 'scan-growth-doppler',
      minWeek: 32,
      maxWeek: 36,
      targetWeek: 34,
      trimester: 3,
      category: 'Ultrasound',
      title: '3rd Trimester Growth & Doppler Scan',
      summary: 'Evaluates estimated fetal weight, presentation (head-down), placenta maturity, and fluid.'
    },
    {
      id: 'lab-gbs-birth-prep',
      minWeek: 35,
      maxWeek: 37,
      targetWeek: 36,
      trimester: 3,
      category: 'Screening',
      title: 'GBS Screening & Pelvic Presentation Review',
      summary: 'Quick Group B Strep swab and final delivery readiness discussion with your care team.'
    }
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
      // Ignore restricted storage errors
    }
  }

  function getLocalDateKey(dateInput) {
    if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
      return dateInput;
    }
    if (calc && typeof calc.formatLocalDateISO === 'function') {
      return calc.formatLocalDateISO(dateInput instanceof Date ? dateInput : new Date());
    }
    const d = dateInput instanceof Date ? dateInput : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function clampInt(val, min, max, fallback) {
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(min, Math.min(max, Math.round(num)));
  }

  /* ---------------- DAILY HYDRATION & PRENATAL VITAMINS ---------------- */

  function createDefaultWellnessState() {
    return {
      waterGoal: DEFAULT_WATER_GOAL,
      customVitamins: [],
      days: {}
    };
  }

  function sanitizeCustomVitamins(rawList) {
    if (!Array.isArray(rawList)) return [];
    const seen = new Set(DEFAULT_VITAMINS.map((v) => v.id));
    const clean = [];
    rawList.forEach((item) => {
      if (!item || typeof item !== 'object') return;
      const label = typeof item.label === 'string' ? item.label.replace(/\s+/g, ' ').trim().slice(0, 48) : '';
      if (!label) return;
      const rawId = typeof item.id === 'string' && item.id.trim()
        ? item.id.trim().slice(0, 40)
        : `custom_${label.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24)}`;
      if (seen.has(rawId)) return;
      seen.add(rawId);
      clean.push({ id: rawId, label, isCustom: true });
    });
    return clean.slice(0, 8);
  }

  function sanitizeWellnessState(raw) {
    const base = createDefaultWellnessState();
    if (!raw || typeof raw !== 'object') return base;

    base.waterGoal = clampInt(raw.waterGoal, MIN_WATER_GOAL, MAX_WATER_GOAL, DEFAULT_WATER_GOAL);
    base.customVitamins = sanitizeCustomVitamins(raw.customVitamins);

    if (raw.days && typeof raw.days === 'object') {
      const dateKeys = Object.keys(raw.days)
        .filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k))
        .sort()
        .slice(-45);
      dateKeys.forEach((dateKey) => {
        const day = raw.days[dateKey];
        if (!day || typeof day !== 'object') return;
        const glasses = clampInt(day.glasses, 0, MAX_WATER_GOAL, 0);
        const takenIds = Array.isArray(day.takenIds)
          ? Array.from(
              new Set(
                day.takenIds
                  .filter((id) => typeof id === 'string' && id.trim())
                  .map((id) => id.trim().slice(0, 40))
              )
            ).slice(0, 16)
          : [];
        base.days[dateKey] = { glasses, takenIds };
      });
    }

    return base;
  }

  function loadWellnessState(storage = getDefaultStorage()) {
    const raw = safeGet(storage, WELLNESS_STORAGE_KEY);
    if (!raw) return createDefaultWellnessState();
    try {
      return sanitizeWellnessState(JSON.parse(raw));
    } catch (_) {
      return createDefaultWellnessState();
    }
  }

  function saveWellnessState(state, storage = getDefaultStorage()) {
    const clean = sanitizeWellnessState(state);
    safeSet(storage, WELLNESS_STORAGE_KEY, JSON.stringify(clean));
    return clean;
  }

  function getWellnessDay(state, dateKey = getLocalDateKey()) {
    const clean = sanitizeWellnessState(state);
    const key = getLocalDateKey(dateKey);
    const day = clean.days[key] || { glasses: 0, takenIds: [] };
    const catalog = [
      ...DEFAULT_VITAMINS.map((v) => ({ ...v, isCustom: false })),
      ...clean.customVitamins
    ];
    const takenSet = new Set(day.takenIds);
    const items = catalog.map((v) => ({
      id: v.id,
      label: v.label,
      isCustom: Boolean(v.isCustom),
      taken: takenSet.has(v.id)
    }));
    const takenCount = items.filter((i) => i.taken).length;
    return {
      dateKey: key,
      glasses: day.glasses,
      waterGoal: clean.waterGoal,
      litersLabel: `${(day.glasses * 0.25).toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')} L`,
      goalMet: day.glasses >= clean.waterGoal,
      takenIds: day.takenIds.slice(),
      items,
      takenCount,
      totalCount: items.length,
      allVitaminsTaken: items.length > 0 && takenCount === items.length
    };
  }

  function setWaterGlasses(state, count, dateKey = getLocalDateKey()) {
    const next = sanitizeWellnessState(state);
    const key = getLocalDateKey(dateKey);
    const existing = next.days[key] || { glasses: 0, takenIds: [] };
    next.days[key] = {
      glasses: clampInt(count, 0, MAX_WATER_GOAL, 0),
      takenIds: existing.takenIds.slice()
    };
    return next;
  }

  function toggleVitaminTaken(state, vitaminId, dateKey = getLocalDateKey()) {
    const cleanId = typeof vitaminId === 'string' ? vitaminId.trim().slice(0, 40) : '';
    const next = sanitizeWellnessState(state);
    if (!cleanId) return next;
    const key = getLocalDateKey(dateKey);
    const existing = next.days[key] || { glasses: 0, takenIds: [] };
    const set = new Set(existing.takenIds);
    if (set.has(cleanId)) {
      set.delete(cleanId);
    } else {
      set.add(cleanId);
    }
    next.days[key] = {
      glasses: existing.glasses,
      takenIds: Array.from(set)
    };
    return next;
  }

  function addCustomVitamin(state, rawLabel, dateKey = getLocalDateKey()) {
    const next = sanitizeWellnessState(state);
    const label = typeof rawLabel === 'string' ? rawLabel.replace(/\s+/g, ' ').trim().slice(0, 48) : '';
    if (!label) return { state: next, added: false };
    const allExisting = [...DEFAULT_VITAMINS, ...next.customVitamins];
    if (allExisting.some((v) => v.label.toLowerCase() === label.toLowerCase())) {
      return { state: next, added: false, reason: 'duplicate' };
    }
    if (next.customVitamins.length >= 8) {
      return { state: next, added: false, reason: 'limit' };
    }
    const id = `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    next.customVitamins.push({ id, label, isCustom: true });
    return { state: sanitizeWellnessState(next), added: true, id, dateKey: getLocalDateKey(dateKey) };
  }

  function removeCustomVitamin(state, vitaminId) {
    const next = sanitizeWellnessState(state);
    const cleanId = typeof vitaminId === 'string' ? vitaminId.trim() : '';
    next.customVitamins = next.customVitamins.filter((v) => v.id !== cleanId);
    Object.keys(next.days).forEach((dateKey) => {
      next.days[dateKey].takenIds = next.days[dateKey].takenIds.filter((id) => id !== cleanId);
    });
    return next;
  }

  function computeWellnessStreak(state, referenceDateKey = getLocalDateKey()) {
    const clean = sanitizeWellnessState(state);
    const refDate = calc && typeof calc.parseLocalDate === 'function'
      ? calc.parseLocalDate(referenceDateKey)
      : new Date(`${referenceDateKey}T00:00:00`);
    if (!refDate) return 0;

    let streak = 0;
    for (let offset = 0; offset < 45; offset += 1) {
      const checkDate = new Date(refDate.getTime());
      checkDate.setDate(checkDate.getDate() - offset);
      const key = getLocalDateKey(checkDate);
      const day = clean.days[key];
      const activeToday = Boolean(day && (day.glasses > 0 || (day.takenIds && day.takenIds.length > 0)));
      if (activeToday) {
        streak += 1;
      } else if (offset === 0) {
        // Allow yesterday's ongoing streak to display before today's first tap
        continue;
      } else {
        break;
      }
    }
    return streak;
  }

  /* ---------------- PRENATAL SCANS, VACCINES & SCREENING TIMELINE ---------------- */

  function createDefaultScansState() {
    return {};
  }

  function sanitizeScansState(raw) {
    if (!raw || typeof raw !== 'object') return {};
    const validIds = new Set(PRENATAL_SCAN_SCHEDULE.map((s) => s.id));
    const clean = {};
    Object.keys(raw).forEach((scanId) => {
      if (!validIds.has(scanId)) return;
      const entry = raw[scanId];
      if (!entry || typeof entry !== 'object') return;
      const dateStr = entry.dateStr && calc && calc.parseLocalDate(entry.dateStr) ? entry.dateStr : '';
      const notes = typeof entry.notes === 'string' ? entry.notes.trim().slice(0, 300) : '';
      clean[scanId] = {
        completed: Boolean(entry.completed),
        dateStr,
        notes
      };
    });
    return clean;
  }

  function loadScansState(storage = getDefaultStorage()) {
    const raw = safeGet(storage, SCANS_STORAGE_KEY);
    if (!raw) return createDefaultScansState();
    try {
      return sanitizeScansState(JSON.parse(raw));
    } catch (_) {
      return createDefaultScansState();
    }
  }

  function saveScansState(scansState, storage = getDefaultStorage()) {
    const clean = sanitizeScansState(scansState);
    safeSet(storage, SCANS_STORAGE_KEY, JSON.stringify(clean));
    return clean;
  }

  function addDaysToDate(baseDate, days) {
    const next = new Date(baseDate.getTime());
    next.setDate(next.getDate() + days);
    return next;
  }

  function buildPrenatalScansTimeline(scansState = {}, stats = null) {
    const clean = sanitizeScansState(scansState);
    const hasStats = Boolean(stats && stats.valid);
    const currentWeek = hasStats && Number.isFinite(stats.weeks) ? stats.weeks : null;
    const lmpDate = hasStats && stats.lmp instanceof Date ? stats.lmp : null;

    return PRENATAL_SCAN_SCHEDULE.map((item) => {
      const saved = clean[item.id] || { completed: false, dateStr: '', notes: '' };
      let targetDateIso = saved.dateStr || '';
      let windowLabel = `Weeks ${item.minWeek}–${item.maxWeek}`;
      let estimatedDateLabel = '';

      if (lmpDate && calc && typeof calc.formatLocalDateISO === 'function') {
        const startWin = addDaysToDate(lmpDate, item.minWeek * 7);
        const endWin = addDaysToDate(lmpDate, item.maxWeek * 7);
        const midTarget = addDaysToDate(lmpDate, item.targetWeek * 7);
        if (!targetDateIso) {
          targetDateIso = calc.formatLocalDateISO(midTarget);
        }
        estimatedDateLabel = `${calc.formatReadableDate(startWin)} – ${calc.formatReadableDate(endWin)}`;
      }

      let status = 'scheduled';
      let statusLabel = windowLabel;
      if (saved.completed) {
        status = 'done';
        statusLabel = 'Completed';
      } else if (currentWeek !== null) {
        if (currentWeek >= item.minWeek && currentWeek <= item.maxWeek) {
          status = 'due';
          statusLabel = 'Due Now';
        } else if (currentWeek > item.maxWeek) {
          status = 'past';
          statusLabel = 'Window Passed';
        } else {
          status = 'upcoming';
          statusLabel = `In ~${item.minWeek - currentWeek}w`;
        }
      }

      return {
        ...item,
        completed: Boolean(saved.completed),
        dateStr: saved.dateStr || '',
        notes: saved.notes || '',
        targetDateIso,
        windowLabel,
        estimatedDateLabel,
        status,
        statusLabel
      };
    });
  }

  /* ---------------- RFC 5545 CALENDAR (.ICS) EXPORT ---------------- */

  function sanitizeIcsText(value) {
    return String(value == null ? '' : value)
      .replace(/\\/g, '\\\\')
      .replace(/\r\n|\r|\n/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');
  }

  function foldIcsLine(line) {
    const str = String(line || '');
    if (str.length <= 73) return str;
    const parts = [];
    parts.push(str.slice(0, 73));
    let idx = 73;
    while (idx < str.length) {
      parts.push(` ${str.slice(idx, idx + 72)}`);
      idx += 72;
    }
    return parts.join('\r\n');
  }

  function formatUtcStamp(date = new Date()) {
    const d = date instanceof Date ? date : new Date();
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    const ss = String(d.getUTCSeconds()).padStart(2, '0');
    return `${y}${m}${day}T${hh}${mm}${ss}Z`;
  }

  function buildVEventLines(ev, dtStamp) {
    if (!ev || !ev.title || !ev.dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(ev.dateStr)) {
      return null;
    }
    const parsedDate = calc && typeof calc.parseLocalDate === 'function'
      ? calc.parseLocalDate(ev.dateStr)
      : new Date(`${ev.dateStr}T00:00:00`);
    if (!parsedDate || isNaN(parsedDate.getTime())) return null;

    const compactDate = ev.dateStr.replace(/-/g, '');
    const timeMatch = /^(\d{2}):(\d{2})$/.exec(String(ev.timeStr || '').trim());
    const durationMin = clampInt(ev.durationMinutes, 15, 480, 60);

    let dtStartLine;
    let dtEndLine;
    let alarmTrigger = '-P1D';

    if (timeMatch) {
      const hh = Number(timeMatch[1]);
      const mm = Number(timeMatch[2]);
      if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
        const startDt = new Date(
          parsedDate.getFullYear(),
          parsedDate.getMonth(),
          parsedDate.getDate(),
          hh,
          mm,
          0
        );
        const endDt = new Date(startDt.getTime() + durationMin * 60 * 1000);
        const fmtLocal = (d) =>
          `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;
        dtStartLine = `DTSTART:${fmtLocal(startDt)}`;
        dtEndLine = `DTEND:${fmtLocal(endDt)}`;
        alarmTrigger = '-PT60M';
      }
    }

    if (!dtStartLine) {
      const nextDay = addDaysToDate(parsedDate, 1);
      const nextCompact = getLocalDateKey(nextDay).replace(/-/g, '');
      dtStartLine = `DTSTART;VALUE=DATE:${compactDate}`;
      dtEndLine = `DTEND;VALUE=DATE:${nextCompact}`;
    }

    const uidBase = String(ev.id || `${compactDate}-${ev.title.slice(0, 20)}`)
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .slice(0, 60);

    const lines = [
      'BEGIN:VEVENT',
      foldIcsLine(`UID:${uidBase}@bellyhaven.local`),
      `DTSTAMP:${dtStamp}`,
      dtStartLine,
      dtEndLine,
      foldIcsLine(`SUMMARY:${sanitizeIcsText(ev.title)}`)
    ];

    if (ev.description) {
      lines.push(foldIcsLine(`DESCRIPTION:${sanitizeIcsText(ev.description)}`));
    }
    if (ev.location) {
      lines.push(foldIcsLine(`LOCATION:${sanitizeIcsText(ev.location)}`));
    }

    lines.push(
      'STATUS:CONFIRMED',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      foldIcsLine(`DESCRIPTION:Reminder: ${sanitizeIcsText(ev.title)}`),
      `TRIGGER:${alarmTrigger}`,
      'END:VALARM',
      'END:VEVENT'
    );

    return lines;
  }

  function buildIcsCalendar(events, options = {}) {
    const list = Array.isArray(events) ? events : [events];
    const dtStamp = formatUtcStamp(options.now instanceof Date ? options.now : new Date());
    const calName = options.calName || 'BellyHaven Prenatal Schedule';

    const eventBlocks = [];
    list.forEach((ev) => {
      const lines = buildVEventLines(ev, dtStamp);
      if (lines) {
        eventBlocks.push(...lines);
      }
    });

    if (eventBlocks.length === 0) {
      return '';
    }

    const header = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//BellyHaven//Prenatal Companion//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      foldIcsLine(`X-WR-CALNAME:${sanitizeIcsText(calName)}`)
    ];

    return `${[...header, ...eventBlocks, 'END:VCALENDAR'].join('\r\n')}\r\n`;
  }

  function clearPrenatalToolsStorage(storage = getDefaultStorage()) {
    safeRemove(storage, WELLNESS_STORAGE_KEY);
    safeRemove(storage, SCANS_STORAGE_KEY);
  }

  return {
    WELLNESS_STORAGE_KEY,
    SCANS_STORAGE_KEY,
    DEFAULT_WATER_GOAL,
    DEFAULT_VITAMINS,
    PRENATAL_SCAN_SCHEDULE,
    getLocalDateKey,
    createDefaultWellnessState,
    sanitizeWellnessState,
    loadWellnessState,
    saveWellnessState,
    getWellnessDay,
    setWaterGlasses,
    toggleVitaminTaken,
    addCustomVitamin,
    removeCustomVitamin,
    computeWellnessStreak,
    createDefaultScansState,
    sanitizeScansState,
    loadScansState,
    saveScansState,
    buildPrenatalScansTimeline,
    sanitizeIcsText,
    buildIcsCalendar,
    clearPrenatalToolsStorage
  };
});
