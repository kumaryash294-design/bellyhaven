(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const calc = require('./calculations');
    module.exports = factory(calc);
  } else {
    root.BellyHavenBpTracker = factory(root.PregnancyCalc);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (calc) {
  'use strict';

  function formatBpInputValue(rawValue, options = {}) {
    const raw = String(rawValue == null ? '' : rawValue);
    const isDeleting = Boolean(options.isDeleting);

    if (raw.includes('/')) {
      const slashIdx = raw.indexOf('/');
      const leftDigits = raw.slice(0, slashIdx).replace(/\D/g, '').slice(0, 3);
      const rightDigits = raw.slice(slashIdx + 1).replace(/\D/g, '').slice(0, 3);
      if (!leftDigits && !rightDigits) return '';
      if (!rightDigits) return `${leftDigits}/`;
      return `${leftDigits}/${rightDigits}`;
    }

    const digits = raw.replace(/\D/g, '').slice(0, 6);
    if (!digits) return '';

    // Systolic values starting 3–9 represent 2-digit pressures (e.g. 95/65), while 1–2 allow 3 digits (120/80).
    const startsLowTwoDigit = digits[0] >= '3' && digits[0] <= '9';
    const sysLen = startsLowTwoDigit ? 2 : 3;

    if (digits.length < sysLen) {
      return digits;
    }
    if (digits.length === sysLen) {
      return isDeleting ? digits : `${digits}/`;
    }
    return `${digits.slice(0, sysLen)}/${digits.slice(sysLen, sysLen + 3)}`;
  }

  function parseBpReading(bpText) {
    if (typeof bpText !== 'string' || !bpText.trim()) return null;
    const match = /(\d{2,3})\s*\/\s*(\d{2,3})/.exec(bpText.trim());
    if (!match) return null;
    const systolic = parseInt(match[1], 10);
    const diastolic = parseInt(match[2], 10);
    if (
      !Number.isFinite(systolic) ||
      !Number.isFinite(diastolic) ||
      systolic < 60 ||
      systolic > 250 ||
      diastolic < 35 ||
      diastolic > 160 ||
      diastolic >= systolic
    ) {
      return null;
    }
    return { systolic, diastolic };
  }

  function classifyBpReading(systolic, diastolic) {
    if (systolic >= 160 || diastolic >= 110) {
      return {
        level: 'severe',
        shortBadge: 'Urgent BP',
        label: 'Severe Range (≥160/110)',
        advice: 'Urgent: Contact your OB-GYN or Labor & Delivery immediately for evaluation.'
      };
    }
    if (systolic >= 140 || diastolic >= 90) {
      return {
        level: 'high',
        shortBadge: 'High BP',
        label: 'High BP Alert (≥140/90)',
        advice: 'High reading (≥140/90). Rest quietly for 15 min, re-check, and call your OB-GYN / Care Team.'
      };
    }
    if (systolic >= 130 || diastolic >= 80) {
      const lowBottomNote = diastolic < 60
        ? ` Upper ${systolic} is in Watch Range (above ideal <120/80), while lower ${diastolic} is below 60 — mention both at your next visit.`
        : ' Watch range above the ideal <120/80 level. Keep tracking daily and mention at your next prenatal visit.';
      return {
        level: 'borderline',
        shortBadge: 'Watch Range',
        label: 'Watch Range (130–139 / 80–89)',
        advice: lowBottomNote.trim()
      };
    }
    if (systolic < 90 || diastolic < 60) {
      return {
        level: 'low',
        shortBadge: 'Low BP',
        label: 'Low (<90/60)',
        advice: 'Lower than usual (<90/60). Drink water, stand up slowly, and call your provider if dizzy.'
      };
    }
    if (systolic >= 120) {
      return {
        level: 'mild',
        shortBadge: 'Mildly Elevated',
        label: 'Above Ideal (120–129 / <80)',
        advice: 'Upper number (120–129) is slightly above ideal (<120/80 mmHg), still well below high-BP alert (140/90). Keep tracking.'
      };
    }
    return {
      level: 'normal',
      shortBadge: 'Normal',
      label: 'Normal (<120/80 mmHg)',
      advice: 'Best & normal range — staying under 120/80 mmHg (and above 90/60) is healthy.'
    };
  }

  function buildBpChartModel(options = {}) {
    const entries = Array.isArray(options.journalEntries) ? options.journalEntries : [];
    const points = [];

    entries.forEach((entry) => {
      if (!entry || !entry.bp) return;
      const parsed = parseBpReading(entry.bp);
      if (!parsed) return;
      const dateStr = entry.dateStr || '';
      const dateObj = calc && typeof calc.parseLocalDate === 'function'
        ? calc.parseLocalDate(dateStr)
        : new Date(`${dateStr}T00:00:00`);
      const sortTs = dateObj && !isNaN(dateObj.getTime())
        ? dateObj.getTime()
        : (Number.isFinite(entry.createdAtMs) ? entry.createdAtMs : 0);

      points.push({
        dateStr,
        sortTs,
        createdAtMs: Number.isFinite(entry.createdAtMs) ? entry.createdAtMs : 0,
        systolic: parsed.systolic,
        diastolic: parsed.diastolic,
        classification: classifyBpReading(parsed.systolic, parsed.diastolic)
      });
    });

    points.sort((a, b) => (a.sortTs - b.sortTs) || (a.createdAtMs - b.createdAtMs));
    const recent = points.slice(-14);
    const latest = recent.length > 0 ? recent[recent.length - 1] : null;
    const peakSystolic = recent.length > 0 ? Math.max(...recent.map((p) => p.systolic)) : null;
    const peakDiastolic = recent.length > 0 ? Math.max(...recent.map((p) => p.diastolic)) : null;
    const hasHighAlert = Boolean(
      latest && (latest.classification.level === 'high' || latest.classification.level === 'severe')
    );

    const width = 320;
    const height = 178;
    const pad = { left: 34, right: 16, top: 18, bottom: 26 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const allVals = recent.reduce((acc, p) => {
      acc.push(p.systolic, p.diastolic);
      return acc;
    }, [55, 150]);
    const minY = Math.max(40, Math.floor((Math.min(...allVals) - 8) / 10) * 10);
    const maxY = Math.min(200, Math.ceil((Math.max(...allVals) + 10) / 10) * 10);
    const spanY = Math.max(40, maxY - minY);

    const toY = (val) => pad.top + ((maxY - val) / spanY) * plotH;
    const toX = (idx, total) => {
      if (total <= 1) return pad.left + plotW / 2;
      return pad.left + (idx / (total - 1)) * plotW;
    };

    const plotted = recent.map((p, idx) => {
      const prev = idx > 0 ? recent[idx - 1] : null;
      return {
        ...p,
        deltaSys: prev ? p.systolic - prev.systolic : null,
        deltaDia: prev ? p.diastolic - prev.diastolic : null,
        x: Math.round(toX(idx, recent.length) * 10) / 10,
        ySys: Math.round(toY(p.systolic) * 10) / 10,
        yDia: Math.round(toY(p.diastolic) * 10) / 10
      };
    });

    const buildPath = (coords, yKey) => {
      if (coords.length === 0) return '';
      if (coords.length === 1) return `M ${coords[0].x} ${coords[0][yKey]}`;
      return coords
        .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c[yKey]}`)
        .join(' ');
    };

    return {
      width,
      height,
      pad,
      minY,
      maxY,
      threshold140Y: Math.round(toY(140) * 10) / 10,
      threshold120Y: Math.round(toY(120) * 10) / 10,
      threshold90Y: Math.round(toY(90) * 10) / 10,
      threshold80Y: Math.round(toY(80) * 10) / 10,
      points: plotted,
      sysPathD: buildPath(plotted, 'ySys'),
      diaPathD: buildPath(plotted, 'yDia'),
      latest,
      peakSystolic,
      peakDiastolic,
      hasHighAlert
    };
  }

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs).forEach((k) => {
      el.setAttribute(k, String(attrs[k]));
    });
    return el;
  }

  function renderBpChartSvg(container, model) {
    if (!container || !model) return;
    container.innerHTML = '';

    if (!model.points || model.points.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = 'Log Blood Pressure (e.g. 118/76) in Daily Check-In above to view your trend & preeclampsia safety check.';
      container.appendChild(empty);
      return;
    }

    const svg = svgEl('svg', {
      viewBox: `0 0 ${model.width} ${model.height}`,
      class: 'weight-chart-svg',
      role: 'img',
      'aria-label': 'Maternal blood pressure trend chart in mmHg'
    });

    // Horizontal threshold & baseline grid lines
    const plotRight = model.width - model.pad.right;
    [
      { y: model.threshold140Y, label: '140', tag: 'High alert (140)', color: 'var(--accent, #C95A78)', dash: '4 3' },
      { y: model.threshold120Y, label: '120', tag: 'Ideal top (<120)', color: 'var(--chart-safe, #4d8a5b)', dash: '2 3' },
      { y: model.threshold80Y, label: '80', tag: 'Ideal bottom (<80)', color: 'var(--chart-dia-stroke, #5f6780)', dash: '2 3' }
    ].forEach((refLine) => {
      if (refLine.y < model.pad.top || refLine.y > model.height - model.pad.bottom) return;
      svg.appendChild(
        svgEl('line', {
          x1: model.pad.left,
          x2: plotRight,
          y1: refLine.y,
          y2: refLine.y,
          stroke: refLine.color,
          'stroke-width': 1,
          'stroke-dasharray': refLine.dash,
          opacity: 0.55
        })
      );
      const lbl = svgEl('text', {
        x: model.pad.left - 5,
        y: refLine.y + 3,
        'text-anchor': 'end',
        'font-size': 9.5,
        fill: refLine.color,
        'font-weight': 700
      });
      lbl.textContent = refLine.label;
      svg.appendChild(lbl);

      const rightTag = svgEl('text', {
        x: plotRight,
        y: refLine.y - 3,
        'text-anchor': 'end',
        'font-size': 8.2,
        fill: refLine.color,
        opacity: 0.85,
        'font-weight': 600
      });
      rightTag.textContent = refLine.tag;
      svg.appendChild(rightTag);
    });

    // Systolic & Diastolic paths
    if (model.points.length > 1) {
      svg.appendChild(
        svgEl('path', {
          d: model.diaPathD,
          fill: 'none',
          stroke: 'var(--chart-dia-stroke, #7b8098)',
          'stroke-width': 2.1,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round'
        })
      );
      svg.appendChild(
        svgEl('path', {
          d: model.sysPathD,
          fill: 'none',
          stroke: 'var(--accent, #C95A78)',
          'stroke-width': 2.6,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round'
        })
      );
    }

    // Plot points + readable inline numbers
    const labelStep = model.points.length <= 6 ? 1 : 2;
    model.points.forEach((pt, idx) => {
      const isAlert = pt.classification.level === 'high' || pt.classification.level === 'severe';
      const isLast = idx === model.points.length - 1;
      const showNumbers = idx % labelStep === 0 || isLast;
      const textAnchor = model.points.length > 1 && idx === 0
        ? 'start'
        : model.points.length > 1 && isLast
          ? 'end'
          : 'middle';

      svg.appendChild(
        svgEl('circle', {
          cx: pt.x,
          cy: pt.yDia,
          r: isLast ? 4 : 3.4,
          fill: isAlert ? 'var(--chart-alert, #d9534f)' : 'var(--chart-dia-stroke, #7b8098)',
          stroke: 'var(--chart-dot-bg, #ffffff)',
          'stroke-width': 1.2
        })
      );
      svg.appendChild(
        svgEl('circle', {
          cx: pt.x,
          cy: pt.ySys,
          r: isLast ? 4.8 : 3.6,
          fill: isAlert ? 'var(--chart-alert, #c94652)' : 'var(--accent, #C95A78)',
          stroke: 'var(--chart-dot-bg, #ffffff)',
          'stroke-width': 1.4
        })
      );

      if (showNumbers) {
        const sysNum = svgEl('text', {
          x: pt.x,
          y: Math.max(model.pad.top + 8, pt.ySys - 7),
          'text-anchor': textAnchor,
          'font-size': 9.5,
          'font-weight': 700,
          fill: isAlert ? 'var(--chart-alert-text, #b92e3b)' : 'var(--chart-sys-num, #8f2d49)'
        });
        sysNum.textContent = String(pt.systolic);
        svg.appendChild(sysNum);

        const diaNum = svgEl('text', {
          x: pt.x,
          y: Math.min(model.height - model.pad.bottom - 2, pt.yDia + 12),
          'text-anchor': textAnchor,
          'font-size': 9.5,
          'font-weight': 700,
          fill: isAlert ? 'var(--chart-alert-text, #b92e3b)' : 'var(--chart-dia-num, #555a72)'
        });
        diaNum.textContent = String(pt.diastolic);
        svg.appendChild(diaNum);
      }
    });

    // First & latest date labels along bottom axis
    const firstPt = model.points[0];
    const lastPt = model.points[model.points.length - 1];
    const footerY = model.height - 6;
    const firstLbl = svgEl('text', {
      x: model.pad.left,
      y: footerY,
      'font-size': 9.5,
      fill: 'var(--chart-footer, #7c7f94)'
    });
    firstLbl.textContent = firstPt.dateStr.slice(5);
    svg.appendChild(firstLbl);

    if (model.points.length > 1) {
      const lastLbl = svgEl('text', {
        x: plotRight,
        y: footerY,
        'text-anchor': 'end',
        'font-size': 9.5,
        fill: 'var(--chart-footer, #7c7f94)'
      });
      lastLbl.textContent = lastPt.dateStr.slice(5);
      svg.appendChild(lastLbl);
    }

    container.appendChild(svg);
  }

  return {
    formatBpInputValue,
    parseBpReading,
    classifyBpReading,
    buildBpChartModel,
    renderBpChartSvg
  };
});
