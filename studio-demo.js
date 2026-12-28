(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const clamp01 = (x) => clamp(x, 0, 1);

  const PALETTES = {
    spectral_pro: { id: 'spectral_pro', low: '#ff2e55', mid: '#22c55e', high: '#38bdf8', peak: '#ffffff', clip: '#ff2e55' },
    thermal: { id: 'thermal', low: '#6366f1', mid: '#ec4899', high: '#fb923c', peak: '#fef3c7', clip: '#ffffff' },
    dj3: { id: 'dj3', low: '#f43f5e', mid: '#f59e0b', high: '#0ea5e9', peak: '#fef08a', clip: '#ff2e55' },
    nordic: { id: 'nordic', low: '#2563eb', mid: '#38bdf8', high: '#bae6fd', peak: '#ffffff', clip: '#fb7185' },
    phosphor: { id: 'phosphor', low: '#059669', mid: '#10b981', high: '#6ee7b7', peak: '#fbbf24', clip: '#fb7185' },
    greyscale: { id: 'greyscale', low: '#9ca3af', mid: '#d1d5db', high: '#f9fafb', peak: '#ffffff', clip: '#f87171' },
  };

  const TRANSLATION_PROFILES = {
    flat: { name: 'Flat 0 dB', filters: [] },
    ns10: { name: 'Yamaha NS-10', filters: [{ type: 'highpass', freq: 72, q: 0.71, gain: 0 }, { type: 'peaking', freq: 1800, q: 1.1, gain: 3.5 }, { type: 'highshelf', freq: 10000, q: 0.71, gain: -2.0 }] },
    car: { name: 'Car Stereo', filters: [{ type: 'lowshelf', freq: 95, q: 0.71, gain: 5.0 }, { type: 'peaking', freq: 280, q: 1.4, gain: -2.5 }, { type: 'highshelf', freq: 9000, q: 0.71, gain: 2.5 }] },
    phone: { name: 'Phone Speaker', filters: [{ type: 'highpass', freq: 340, q: 0.71, gain: 0 }, { type: 'lowpass', freq: 6800, q: 0.71, gain: 0 }, { type: 'peaking', freq: 2100, q: 1.0, gain: 4.0 }] },
    club: { name: 'Club PA', filters: [{ type: 'lowshelf', freq: 85, q: 0.71, gain: 6.5 }, { type: 'peaking', freq: 2200, q: 1.0, gain: -1.5 }, { type: 'highshelf', freq: 8500, q: 0.71, gain: 3.0 }] },
    airpods: { name: 'AirPods Pro', filters: [{ type: 'lowshelf', freq: 75, q: 0.71, gain: 2.2 }, { type: 'peaking', freq: 3000, q: 1.2, gain: 1.8 }, { type: 'highshelf', freq: 11000, q: 0.71, gain: -1.5 }] },
  };

  const RELEASE_HEADLINES = {
    'v1.4.1': 'Efficiency Patch: Lazy SQLite OPRA Index, View-Scoped Telemetry & Native Occlusion Pause',
    'v1.4.0': 'OPRA Open Database, Zero-Norm RAW IN Metering, HD 5-Mode Goniometer & Free 2D Reorder',
    'v1.3.21': 'Full-Bleed Ghost Edge Controls, 4-Edge Zero-Lag Resizing & All-17-Module Proportion Polish',
    'v1.3.20': 'Bulletproof DSP Lifecycle, Live Stereo Correlation, Zero-Alloc 60/120Hz Metering & Proportional Bento Polish',
    'v1.3.19': 'Metering Window Overhaul, Individual Resizing, Crash Fixes & Instant Now Playing',
    'v1.3.18': '2D Bento Metering Grid, Crosshair Resizer, 4-Edge Magnetic Snapping, STATS Loudness Strip & Notch Space Fix',
    'v1.3.17': 'Adaptive Metering Window & Signature DSP Suite',
    'v1.3.16': 'Dynamic Studio Island Overhaul & Album Art',
    'v1.3.15': 'Lock-Free DSP Engine & Battery Optimization',
    'v1.3.14': 'Notch Clipping Fix, Now Playing & SF Pro Menu Bar',
    'v1.3.13': 'Auto-Switch, Per-App Bypass, Hotkeys & Now Playing',
    'v1.3.12': 'FlatLine Pro Rebrand & Flatten-the-Curve Intro',
    'v1.3.11': 'Eco Mode Battery Toggle & Smoother Notch Transitions',
    'v1.3.10': 'Rounded Camera Notch & Native Volume Meter Peek',
    'v1.3.9': '60fps Vsync Engine, 50% Refactor & Resizable Goniometer',
    'v1.3.8': 'Zero Gain-Spike Lock, 5 Goniometer Modes & Notch Polish',
    'v1.3.7': 'MacBook Camera Notch Dynamic Studio Island',
    'v1.3.6': '3 Independent Native Windows & Direct Tap Output Fix',
    'v1.3.5': '8 HD Waveform Shapes, 5 FFT Styles & Option 01 Settings',
    'v1.3.4': 'Pink-Compensated RGB Waveform & Zero-Flash Resize',
    'v1.3.3': 'Spectral Core RGB, Per-Module Colors & Two-Pane Menu',
    'v1.3.2': 'True Additive RGB & 4 Studio Debug Modules',
    'v1.3.1': 'Elastic Per-Module Resizing & 8 Color Modes',
    'v1.3.0': 'Modular Pro Metering Strip Window & RMS FFT',
    'v1.2.1': 'Strip Window FFT Fix & Zero-Jitter Sliders',
    'v1.2.0': 'Floating Strip Window Mode & Smooth Sliders',
    'v1.1.0': 'Horizon Canvas Full-Bleed Redesign',
    'v1.0.0': 'Initial FlatLine Reference Release',
  };

  // =========================================================================
  // Authentic Headphone AutoEq Profiles & Exact Vicanek/RBJ DSP Engine
  // =========================================================================
  const CAL_PLOT_N = 256;
  const CAL_FREQS = new Float64Array(CAL_PLOT_N);
  const CAL_LOG_MIN = Math.log10(20), CAL_LOG_MAX = Math.log10(20000);
  for (let i = 0; i < CAL_PLOT_N; i++) {
    CAL_FREQS[i] = Math.pow(10, CAL_LOG_MIN + (i / (CAL_PLOT_N - 1)) * (CAL_LOG_MAX - CAL_LOG_MIN));
  }
  const MUSIC_ENV_HZ = [20, 35, 60, 250, 600, 1500, 3500, 6000, 9000, 14000, 20000];
  const MUSIC_ENV_DB = [-3.5, -1.0, 0.0, 0.0, -1.5, -3.5, -6.5, -9.0, -11.5, -14.5, -18.0];
  const CAL_MUSIC_ENV = new Float64Array(CAL_PLOT_N);
  for (let i = 0; i < CAL_PLOT_N; i++) {
    const lf = Math.log10(CAL_FREQS[i]);
    let v = MUSIC_ENV_DB[MUSIC_ENV_DB.length - 1];
    for (let k = 0; k < MUSIC_ENV_HZ.length - 1; k++) {
      const a = Math.log10(MUSIC_ENV_HZ[k]), b = Math.log10(MUSIC_ENV_HZ[k + 1]);
      if (lf <= b) { v = MUSIC_ENV_DB[k] + ((lf - a) / Math.max(1e-9, b - a)) * (MUSIC_ENV_DB[k + 1] - MUSIC_ENV_DB[k]); break; }
    }
    CAL_MUSIC_ENV[i] = v;
  }

  const CAL_HEADPHONES = {
    m50x: {
      name: 'Audio-Technica ATH-M50x',
      filters: [
        { type: 'low_shelf', freq: 105, gain: -2.8, q: 0.71 },
        { type: 'bell', freq: 190, gain: -3.2, q: 1.15 },
        { type: 'bell', freq: 1050, gain: 2.1, q: 1.40 },
        { type: 'bell', freq: 3800, gain: 3.4, q: 1.65 },
        { type: 'bell', freq: 8600, gain: -4.6, q: 3.20 },
        { type: 'high_shelf', freq: 11500, gain: 2.0, q: 0.71 },
      ],
    },
    hd650: {
      name: 'Sennheiser HD 650',
      filters: [
        { type: 'low_shelf', freq: 95, gain: 5.2, q: 0.71 },
        { type: 'bell', freq: 210, gain: -2.6, q: 1.05 },
        { type: 'bell', freq: 1450, gain: -1.4, q: 1.20 },
        { type: 'bell', freq: 3100, gain: 1.8, q: 1.50 },
        { type: 'bell', freq: 6400, gain: 2.6, q: 2.20 },
        { type: 'high_shelf', freq: 10500, gain: 2.2, q: 0.71 },
      ],
    },
    airpods_max: {
      name: 'Apple AirPods Max',
      filters: [
        { type: 'low_shelf', freq: 85, gain: -1.8, q: 0.71 },
        { type: 'bell', freq: 260, gain: -2.1, q: 1.25 },
        { type: 'bell', freq: 2900, gain: 3.1, q: 1.80 },
        { type: 'bell', freq: 5600, gain: -2.8, q: 2.60 },
        { type: 'bell', freq: 9200, gain: 2.9, q: 2.10 },
      ],
    },
    dt990: {
      name: 'Beyerdynamic DT 990 Pro',
      filters: [
        { type: 'low_shelf', freq: 100, gain: 3.0, q: 0.71 },
        { type: 'bell', freq: 165, gain: -3.5, q: 1.20 },
        { type: 'bell', freq: 1950, gain: 2.5, q: 1.40 },
        { type: 'bell', freq: 6100, gain: -4.2, q: 2.80 },
        { type: 'bell', freq: 8400, gain: -7.8, q: 3.60 },
        { type: 'high_shelf', freq: 12000, gain: -2.2, q: 0.71 },
      ],
    },
    xm5: {
      name: 'Sony WH-1000XM5',
      filters: [
        { type: 'low_shelf', freq: 120, gain: -6.2, q: 0.68 },
        { type: 'bell', freq: 240, gain: -3.0, q: 1.10 },
        { type: 'bell', freq: 1150, gain: 1.8, q: 1.50 },
        { type: 'bell', freq: 3400, gain: 3.6, q: 1.45 },
        { type: 'bell', freq: 7200, gain: -3.2, q: 2.40 },
        { type: 'high_shelf', freq: 10500, gain: 2.5, q: 0.71 },
      ],
    },
  };

  const CAL_SIM_LCD2 = [
    { type: 'low_shelf', freq: 95, gain: -1.6, q: 0.71 },
    { type: 'bell', freq: 1100, gain: -1.8, q: 1.15 },
    { type: 'bell', freq: 3500, gain: 5.4, q: 1.45 },
    { type: 'bell', freq: 5800, gain: 2.8, q: 2.00 },
    { type: 'high_shelf', freq: 10500, gain: 1.8, q: 0.71 },
  ];

  const CAL_TARGET_PRESETS = {
    flat: [],
    harman: [
      { type: 'low_shelf', freq: 105, gain: 3.5, q: 0.70 },
      { type: 'high_shelf', freq: 10000, gain: -1.5, q: 0.70 },
    ],
    warm: [{ type: 'tilt', freq: 1000, gain: -2.5, q: 0.60 }],
    bright: [{ type: 'tilt', freq: 1000, gain: 2.0, q: 0.60 }],
    sim_lcd2: CAL_SIM_LCD2.map((f) => ({ ...f, gain: -f.gain })),
  };

  const BAND_COLORS = ['#fbbf24', '#38bdf8', '#2dd4bf', '#a78bfa', '#fb7185', '#4ade80', '#f97316', '#e879f9'];
  const NO_GAIN_TYPES = ['low_cut', 'high_cut', 'notch', 'band_pass'];

  const normSos = (b0, b1, b2, a0, a1, a2) => [b0 / a0, b1 / a0, b2 / a0, 1, a1 / a0, a2 / a0];

  function vicanekBellBoost(fc, gainDb, qVal, fs) {
    const w0 = (2 * Math.PI * fc) / fs;
    const G = Math.pow(10, gainDb / 20);
    const sqrtG = Math.sqrt(G);
    const qp = 1 / (2 * qVal * sqrtG);
    const a2 = Math.exp(-2 * qp * w0);
    const trig = qp <= 1
      ? Math.cos(w0 * Math.sqrt(Math.max(0, 1 - qp * qp)))
      : Math.cosh(w0 * Math.sqrt(Math.max(0, qp * qp - 1)));
    const a1 = -2 * Math.exp(-qp * w0) * trig;
    const uNyq = Math.PI / Math.max(w0, 1e-9);
    const u2 = Math.pow(1 - uNyq * uNyq, 2);
    const gNyqSq = (u2 + Math.pow((uNyq * sqrtG) / qVal, 2)) / Math.max(u2 + Math.pow(uNyq / (qVal * sqrtG), 2), 1e-18);
    const sh = Math.sin(0.5 * w0), phi1 = sh * sh, phi0 = 1 - phi1, phi2 = 4 * phi0 * phi1;
    const A0 = Math.pow(1 + a1 + a2, 2), A1 = Math.pow(1 - a1 + a2, 2), A2 = -4 * a2;
    const B0 = A0, B1 = A1 * gNyqSq;
    const B2 = (G * G * (A0 * phi0 + A1 * phi1 + A2 * phi2) - B0 * phi0 - B1 * phi1) / Math.max(phi2, 1e-18);
    const sB0 = Math.sqrt(Math.max(B0, 0)), sB1 = Math.sqrt(Math.max(B1, 0));
    const W = 0.5 * (sB0 + sB1);
    const b0 = 0.5 * (W + Math.sqrt(Math.max(0, W * W + B2)));
    const b1 = 0.5 * (sB0 - sB1);
    const b2 = Math.abs(b0) > 1e-12 ? -B2 / (4 * b0) : 0;
    return [b0, b1, b2, 1, a1, a2];
  }

  function designSosSections(type, freq, gainDb, q, fs = 96000, slope = 12) {
    const fc = clamp(freq, 10, fs * 0.48);
    const qv = clamp(q || 1.0, 0.05, 30);
    const w0 = (2 * Math.PI * fc) / fs;
    const cw = Math.cos(w0), sw = Math.sin(w0), al = sw / (2 * qv);
    const t = (type || 'bell').toLowerCase();
    if (t === 'tilt') {
      const half = gainDb * 0.5, tq = clamp(qv, 0.35, 1.2);
      return [...designSosSections('low_shelf', fc, -half, tq, fs), ...designSosSections('high_shelf', fc, half, tq, fs)];
    }
    if (t === 'bell' || t === 'pk' || t === 'peaking') {
      if (Math.abs(gainDb) < 1e-5) return [];
      if (gainDb > 0) return [vicanekBellBoost(fc, gainDb, qv, fs)];
      const [b0, b1, b2, , a1, a2] = vicanekBellBoost(fc, -gainDb, qv, fs);
      return Math.abs(b0) < 1e-12 ? [] : [[1 / b0, a1 / b0, a2 / b0, 1, b1 / b0, b2 / b0]];
    }
    if (t === 'low_shelf' || t === 'high_shelf') {
      if (Math.abs(gainDb) < 1e-5) return [];
      const s = t === 'low_shelf' ? -1 : 1;
      const A = Math.pow(10, gainDb / 40), st = 2 * Math.sqrt(A) * al;
      return [normSos(
        A * ((A + 1) + s * (A - 1) * cw + st),
        -s * 2 * A * ((A - 1) + s * (A + 1) * cw),
        A * ((A + 1) + s * (A - 1) * cw - st),
        (A + 1) - s * (A - 1) * cw + st,
        s * 2 * ((A - 1) - s * (A + 1) * cw),
        (A + 1) - s * (A - 1) * cw - st
      )];
    }
    if (t === 'low_cut' || t === 'high_cut') {
      const s = t === 'low_cut' ? 1 : -1;
      const stages = clamp(Math.round((slope || 12) / 12), 1, 4), c = 1 + s * cw;
      const out = [];
      for (let i = 0; i < stages; i++) {
        const ai = sw / (2 * (i === 0 ? qv : 0.70710678));
        out.push(normSos(c * 0.5, -s * c, c * 0.5, 1 + ai, -2 * cw, 1 - ai));
      }
      return out;
    }
    if (t === 'notch') return [normSos(1, -2 * cw, 1, 1 + al, -2 * cw, 1 - al)];
    if (t === 'band_pass') return [normSos(al, 0, -al, 1 + al, -2 * cw, 1 - al)];
    return [];
  }

  function evalSosDbAndPhase(sections, outDb, outRad, fs) {
    outDb.fill(0);
    if (outRad) outRad.fill(0);
    if (!sections.length) return;
    for (let i = 0; i < CAL_PLOT_N; i++) {
      const w = (2 * Math.PI * CAL_FREQS[i]) / fs;
      const c1 = Math.cos(w), s1 = -Math.sin(w), c2 = Math.cos(2 * w), s2 = -Math.sin(2 * w);
      let magSq = 1, ph = 0;
      for (let k = 0; k < sections.length; k++) {
        const [b0, b1, b2, , a1, a2] = sections[k];
        const nr = b0 + b1 * c1 + b2 * c2, ni = b1 * s1 + b2 * s2;
        const dr = 1 + a1 * c1 + a2 * c2, di = a1 * s1 + a2 * s2;
        const den = dr * dr + di * di + 1e-24;
        const num = nr * nr + ni * ni;
        magSq *= num / den;
        if (outRad) ph += Math.atan2(ni * dr - nr * di, nr * dr + ni * di);
      }
      outDb[i] = 10 * Math.log10(Math.max(magSq, 1e-12));
      if (outRad) outRad[i] = ph;
    }
  }

  const calCurves = {
    raw: new Float64Array(CAL_PLOT_N),
    cal: new Float64Array(CAL_PLOT_N),
    custom: new Float64Array(CAL_PLOT_N),
    final: new Float64Array(CAL_PLOT_N),
    phaseRad: new Float64Array(CAL_PLOT_N),
    sosCount: 0,
    headroomDb: 0,
    preampDb: 0,
    designFs: 96000,
    peakBoostDb: 0,
    dirty: true,
  };

  const makeDefaultBands = () => [
    { id: 1, type: 'bell', freq: 240, gain: -2.0, q: 1.4, enabled: true, solo: false, color: BAND_COLORS[0] },
  ];

  const ui = {
    palette: 'spectral_pro',
    wfShape: 'bipolar_hd',
    rtaStyle: 'bars',
    specStyle: 'hd_crisp',
    specLinkWf: false,
    gonioMode: 'classic',
    meterMode: 'vu_tp',
    phaseMode: 'natural',
    deltaTarget: 'pink_master',
    translation: 'flat',
    monoCheck: false,
    bypass: false,
    mwPreset: 'strip',
    notchExpanded: true,
    notchIdle: 'ears',
    notchRightIdle: 'status_dot',
    notchContentMode: 'both',
    notchModIdx: 0,
    deltaFixes: [],
    // Main Window Calibration Studio state
    calHp: 'm50x',
    calTarget: 'flat',
    calOn: true,
    calEqOn: true,
    calMix: 100,
    calHeadroomMode: 'smart',
    calTrimDb: 0.0,
    calDbRange: 18,
    calLayers: { raw: true, cal: true, custom: true, final: true, phase: false },
    calAbSlot: 'A',
    calBandsA: makeDefaultBands(),
    calBandsB: [
      { id: 1, type: 'low_shelf', freq: 110, gain: 2.2, q: 0.71, enabled: true, solo: false, color: BAND_COLORS[1] },
      { id: 2, type: 'high_shelf', freq: 8500, gain: 1.8, q: 0.71, enabled: true, solo: false, color: BAND_COLORS[2] },
    ],
    calSelectedId: null,
    calNextBandId: 10,
    calAnimating: false,
  };
  const getCalBands = () => (ui.calAbSlot === 'A' ? ui.calBandsA : ui.calBandsB);
  const setCalBands = (arr) => { if (ui.calAbSlot === 'A') ui.calBandsA = arr; else ui.calBandsB = arr; };

  function recomputeCalibration() {
    const fs = 48000;
    const designFs = ui.phaseMode === 'zero' ? fs : fs * 2;
    const mix = clamp01(ui.calMix / 100);
    const hp = CAL_HEADPHONES[ui.calHp] || CAL_HEADPHONES.m50x;
    const rawSos = [];
    for (const f of hp.filters) rawSos.push(...designSosSections(f.type, f.freq, -f.gain, f.q, designFs));
    evalSosDbAndPhase(rawSos, calCurves.raw, null, designFs);

    const calSos = [];
    if (ui.calOn && mix > 1e-4) {
      for (const f of hp.filters) calSos.push(...designSosSections(f.type, f.freq, f.gain * mix, f.q, designFs));
      const tgt = CAL_TARGET_PRESETS[ui.calTarget] || [];
      for (const f of tgt) calSos.push(...designSosSections(f.type, f.freq, f.gain * mix, f.q, designFs));
    }
    evalSosDbAndPhase(calSos, calCurves.cal, null, designFs);

    const bands = getCalBands();
    const soloBand = bands.find((b) => b.solo && b.enabled);
    const customSos = [];
    if (ui.calEqOn) {
      if (soloBand) {
        customSos.push(...designSosSections('band_pass', soloBand.freq, 0, Math.max(0.5, soloBand.q), designFs));
      } else {
        for (const b of bands) {
          if (!b.enabled) continue;
          customSos.push(...designSosSections(b.type, b.freq, b.gain, b.q, designFs, 12));
        }
      }
    }
    evalSosDbAndPhase(customSos, calCurves.custom, null, designFs);

    const totalSos = ui.bypass ? [] : (soloBand && ui.calEqOn ? customSos : [...calSos, ...customSos]);
    const totalMag = new Float64Array(CAL_PLOT_N);
    evalSosDbAndPhase(totalSos, totalMag, ui.phaseMode === 'linear' ? null : calCurves.phaseRad, designFs);
    if (ui.phaseMode === 'linear') calCurves.phaseRad.fill(0);

    let peakBoost = -99, effPeak = -99;
    for (let i = 0; i < CAL_PLOT_N; i++) {
      calCurves.final[i] = ui.bypass ? calCurves.raw[i] : calCurves.raw[i] + calCurves.cal[i] + calCurves.custom[i];
      if (totalMag[i] > peakBoost) peakBoost = totalMag[i];
      const ep = calCurves.cal[i] + CAL_MUSIC_ENV[i];
      if (ep > effPeak) effPeak = ep;
    }

    let hr = 0;
    if (!ui.bypass && totalSos.length > 0 && ui.calHeadroomMode !== 'manual') {
      if (ui.calHeadroomMode === 'safe') hr = peakBoost > 0.05 ? -(Math.max(0, peakBoost) + 0.3) : 0;
      else if (calSos.length > 0 && !(soloBand && ui.calEqOn)) hr = clamp(effPeak > 0.05 ? -(Math.max(0, effPeak) + 0.4) : 0, -8.5, 0);
    }

    calCurves.sosCount = totalSos.length;
    calCurves.headroomDb = hr;
    calCurves.preampDb = hr + ui.calTrimDb;
    calCurves.designFs = designFs;
    calCurves.peakBoostDb = Math.max(0, peakBoost);
    calCurves.dirty = false;
    syncCalHudUI();
  }

  function syncCalHudUI() {
    const algos = {
      natural: ['Vicanek + 2× 96 kHz Halfband', '~2.7 ms'],
      zero: ['1× Vicanek Analog-Matched', '~2.2 ms'],
      linear: ['2049-tap Kaiser Linear FIR', '~21.3 ms'],
    };
    const [algoTxt, latTxt] = algos[ui.phaseMode] || algos.natural;
    const fmtDb = (v) => `${v > 0.04 ? '+' : ''}${Math.abs(v) < 0.05 ? '0.0' : v.toFixed(1).replace('-', '−')} dB`;
    if ($('cal-algo-badge')) $('cal-algo-badge').textContent = algoTxt;
    if ($('cal-lat-badge')) $('cal-lat-badge').textContent = latTxt;
    if ($('cal-sos-badge')) $('cal-sos-badge').textContent = `${calCurves.sosCount} SOS`;
    if ($('cal-hr-badge')) $('cal-hr-badge').textContent = `Headroom ${fmtDb(calCurves.headroomDb)}`;
    if ($('cal-headroom-val')) $('cal-headroom-val').textContent = fmtDb(calCurves.headroomDb);
    if ($('cal-preamp-val')) $('cal-preamp-val').textContent = fmtDb(calCurves.preampDb);
    if ($('cal-mix-val')) $('cal-mix-val').textContent = `${Math.round(ui.calMix)}%`;
    if ($('cal-trim-val')) $('cal-trim-val').textContent = fmtDb(ui.calTrimDb);
    if ($('cal-bands-pill')) {
      const n = getCalBands().length;
      $('cal-bands-pill').textContent = `${n} ${n === 1 ? 'Band' : 'Bands'}`;
    }
    if ($('cal-ab-btn')) $('cal-ab-btn').textContent = ui.calAbSlot;
    if ($('cal-master-btn')) {
      $('cal-master-btn').classList.toggle('is-active', !ui.bypass);
      $('cal-master-btn').classList.toggle('is-bypass', ui.bypass);
      $('cal-master-btn').textContent = ui.bypass ? 'BYPASS' : 'ACTIVE';
    }
    if ($('cal-stage-btn')) $('cal-stage-btn').classList.toggle('is-on', ui.calOn);
    if ($('cal-eq-btn')) $('cal-eq-btn').classList.toggle('is-on', ui.calEqOn);
    if ($('cal-engine-pill')) $('cal-engine-pill').textContent = ui.phaseMode === 'linear' ? '2049-tap FIR' : `64-bit · ${calCurves.designFs / 1000} kHz`;
    if ($('dock-bypass-btn')) {
      $('dock-bypass-btn').classList.toggle('active-green', !ui.bypass);
      $('dock-bypass-btn').textContent = ui.bypass ? 'BYPASSED' : 'ACTIVE';
    }
    document.querySelectorAll('[data-cal-phase]').forEach((x) => x.classList.toggle('active', x.dataset.calPhase === ui.phaseMode));
    document.querySelectorAll('[data-phase-mode]').forEach((x) => x.classList.toggle('active', x.dataset.phaseMode === ui.phaseMode));
    document.querySelectorAll('[data-cal-layer]').forEach((x) => x.classList.toggle('active', !!ui.calLayers[x.dataset.calLayer]));
    document.querySelectorAll('[data-cal-scale]').forEach((x) => x.classList.toggle('active', Number(x.dataset.calScale) === ui.calDbRange));
    if ($('cal-mix-slider') && !ui.calAnimating) $('cal-mix-slider').value = String(Math.round(ui.calMix));
    if ($('cal-headroom-mode')) $('cal-headroom-mode').value = ui.calHeadroomMode;
    if ($('cal-hp-select')) $('cal-hp-select').value = ui.calHp;
    if ($('cal-tgt-select')) $('cal-tgt-select').value = ui.calTarget;
    if ($('cal-trim-slider')) $('cal-trim-slider').value = String(ui.calTrimDb);
  }
  const NOTCH_MODS = ['wave', 'rta', 'spec', 'vu', 'eq', 'gonio'];

  const hexToRgb = (hex) => {
    const n = parseInt((hex || '#38bdf8').replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const palRgb = (pal, u) => {
    const a = hexToRgb(pal.low), b = hexToRgb(pal.mid), c = hexToRgb(pal.high);
    if (u < 0.5) {
      const k = u * 2;
      return `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`;
    }
    const k = (u - 0.5) * 2;
    return `rgb(${Math.round(b[0] + (c[0] - b[0]) * k)},${Math.round(b[1] + (c[1] - b[1]) * k)},${Math.round(b[2] + (c[2] - b[2]) * k)})`;
  };
  const formatTime = (s) => {
    if (!isFinite(s) || s < 0) return '0:00';
    const m = Math.floor(s / 60), r = Math.floor(s % 60);
    return `${m}:${String(r).padStart(2, '0')}`;
  };

  // =========================================================================
  // Real-Time Web Audio Engine (WAV / MP3 / AIFF / FLAC / M4A / OGG + Groove)
  // =========================================================================
  class SiteAudioEngine {
    constructor() {
      this.ctx = null;
      this.buffer = null;
      this.source = null;
      this.playing = false;
      this.mode = 'none'; // 'file' | 'groove' | 'none'
      this.trackName = 'Simulated Studio Signal';
      this.trackSub = 'Drop any WAV, MP3, or AIFF file to drive all meters live';
      this.startAt = 0;
      this.offset = 0;
      this.grooveTimer = null;
      this.grooveStep = 0;
      this.rta = new Float32Array(32).fill(-90);
      this.vec = Array.from({ length: 32 }, () => [0, 0]);
      this.vuL = -60; this.vuR = -60;
      this.tpL = -60; this.tpR = -60;
      this.lufs = -60; this.corr = 0.92;
      this.outL = -60; this.outR = -60;
      this.wfSlice = [0, 0, 0, 0, 0, 0];
      this.filters = [];
      this.seq = 0;
    }

    ensureCtx() {
      if (this.ctx) return this.ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.inputGain = this.ctx.createGain();
      this.filterIn = this.ctx.createGain();
      this.filterOut = this.ctx.createGain();
      this.monoMerger = this.ctx.createChannelMerger(2);
      this.monoSplit = this.ctx.createChannelSplitter(2);
      this.monoGainL = this.ctx.createGain();
      this.monoGainR = this.ctx.createGain();
      this.masterGain = this.ctx.createGain();
      this.splitter = this.ctx.createChannelSplitter(2);
      this.anL = this.ctx.createAnalyser();
      this.anR = this.ctx.createAnalyser();
      this.anL.fftSize = 2048; this.anR.fftSize = 2048;
      this.anL.smoothingTimeConstant = 0.55; this.anR.smoothingTimeConstant = 0.55;
      this.tdL = new Float32Array(this.anL.fftSize);
      this.tdR = new Float32Array(this.anR.fftSize);
      this.fdL = new Float32Array(this.anL.frequencyBinCount);
      this.fdR = new Float32Array(this.anR.frequencyBinCount);

      this.inputGain.connect(this.filterIn);
      this.filterOut.connect(this.masterGain);
      this.masterGain.connect(this.splitter);
      this.splitter.connect(this.anL, 0);
      this.splitter.connect(this.anR, 1);
      this.masterGain.connect(this.ctx.destination);
      this.rebuildFilters();
      return this.ctx;
    }

    rebuildFilters() {
      if (!this.ctx) return;
      if (calCurves.dirty) recomputeCalibration();
      this.filterIn.disconnect();
      this.filters.forEach((n) => { try { n.disconnect(); } catch {} });
      this.filters = [];
      let prev = this.filterIn;
      const pushNode = (type, freq, q, gain = 0) => {
        const b = this.ctx.createBiquadFilter();
        b.type = type;
        b.frequency.value = clamp(freq, 20, this.ctx.sampleRate * 0.48);
        b.Q.value = clamp(q || 0.71, 0.1, 18);
        if (gain) b.gain.value = clamp(gain, -24, 24);
        prev.connect(b);
        prev = b;
        this.filters.push(b);
      };
      const mapType = (t) => ({ bell: 'peaking', low_shelf: 'lowshelf', high_shelf: 'highshelf', low_cut: 'highpass', high_cut: 'lowpass', notch: 'notch', band_pass: 'bandpass' }[t] || 'peaking');

      if (!ui.bypass) {
        const bands = getCalBands();
        const solo = ui.calEqOn ? bands.find((b) => b.solo && b.enabled) : null;
        if (solo) {
          pushNode('bandpass', solo.freq, Math.max(0.5, solo.q));
        } else {
          const mix = clamp01(ui.calMix / 100);
          if (ui.calOn && mix > 1e-4) {
            const hp = CAL_HEADPHONES[ui.calHp] || CAL_HEADPHONES.m50x;
            for (const f of hp.filters) {
              if (f.type === 'tilt') {
                pushNode('lowshelf', f.freq, f.q, -f.gain * 0.5 * mix);
                pushNode('highshelf', f.freq, f.q, f.gain * 0.5 * mix);
              } else pushNode(mapType(f.type), f.freq, f.q, f.gain * mix);
            }
            for (const f of (CAL_TARGET_PRESETS[ui.calTarget] || [])) {
              if (f.type === 'tilt') {
                pushNode('lowshelf', f.freq, f.q, -f.gain * 0.5 * mix);
                pushNode('highshelf', f.freq, f.q, f.gain * 0.5 * mix);
              } else pushNode(mapType(f.type), f.freq, f.q, f.gain * mix);
            }
          }
          if (ui.calEqOn) {
            for (const b of bands) {
              if (!b.enabled) continue;
              if (b.type === 'tilt') {
                pushNode('lowshelf', b.freq, b.q, -b.gain * 0.5);
                pushNode('highshelf', b.freq, b.q, b.gain * 0.5);
              } else pushNode(mapType(b.type), b.freq, b.q, b.gain);
            }
          }
        }
        const prof = TRANSLATION_PROFILES[ui.translation] || TRANSLATION_PROFILES.flat;
        for (const f of prof.filters) pushNode(f.type, f.freq, f.q, f.gain || 0);
      }

      if (this.masterGain) {
        const lin = ui.bypass ? 1.0 : clamp(Math.pow(10, calCurves.preampDb / 20), 0.05, 4.0);
        this.masterGain.gain.setTargetAtTime(lin, this.ctx.currentTime, 0.02);
      }

      if (ui.monoCheck) {
        prev.connect(this.monoSplit);
        this.monoGainL.gain.value = 0.5;
        this.monoGainR.gain.value = 0.5;
        this.monoSplit.connect(this.monoGainL, 0);
        this.monoSplit.connect(this.monoGainR, 1);
        this.monoGainL.disconnect(); this.monoGainR.disconnect();
        this.monoGainL.connect(this.monoMerger, 0, 0);
        this.monoGainL.connect(this.monoMerger, 0, 1);
        this.monoGainR.connect(this.monoMerger, 0, 0);
        this.monoGainR.connect(this.monoMerger, 0, 1);
        this.monoMerger.connect(this.filterOut);
      } else {
        prev.connect(this.filterOut);
      }
    }

    async loadFile(file) {
      if (!file) return;
      const ctx = this.ensureCtx();
      if (ctx.state === 'suspended') await ctx.resume();
      this.stopGroove();
      this.stopFile();
      setStatus(`Decoding ${file.name}…`, 'sim');
      try {
        const buf = await file.arrayBuffer();
        this.buffer = await ctx.decodeAudioData(buf);
        this.mode = 'file';
        this.offset = 0;
        this.trackName = file.name.replace(/\.[^.]+$/, '');
        this.trackSub = `${(this.buffer.sampleRate / 1000).toFixed(1)} kHz · ${this.buffer.numberOfChannels}ch · ${formatTime(this.buffer.duration)} · Live Web Audio`;
        this.playFile(0);
      } catch (err) {
        setStatus(`Could not decode ${file.name} (try WAV, MP3, or AIFF)`, 'sim');
      }
    }

    playFile(atOffset = this.offset) {
      if (!this.buffer) return;
      const ctx = this.ensureCtx();
      if (ctx.state === 'suspended') ctx.resume();
      this.stopFile();
      const src = ctx.createBufferSource();
      src.buffer = this.buffer;
      src.loop = true;
      src.connect(this.inputGain);
      const off = clamp(atOffset, 0, Math.max(0, this.buffer.duration - 0.05));
      src.start(0, off);
      this.source = src;
      this.startAt = ctx.currentTime - off;
      this.offset = off;
      this.playing = true;
      this.mode = 'file';
      syncDockUI();
    }

    stopFile() {
      if (this.source) {
        try { this.source.stop(); this.source.disconnect(); } catch {}
        this.source = null;
      }
      if (this.mode === 'file') this.playing = false;
    }

    toggleGroove() {
      if (this.mode === 'groove' && this.playing) {
        this.stopGroove();
        this.playing = false;
        syncDockUI();
        return;
      }
      const ctx = this.ensureCtx();
      if (ctx.state === 'suspended') ctx.resume();
      this.stopFile();
      this.mode = 'groove';
      this.playing = true;
      this.trackName = 'Stereo Reference Groove (Built-In Synth)';
      this.trackSub = 'Live 48 kHz Web Audio · Cmaj9 → Am7 → Fmaj9 → G6';
      const chords = [[261.6, 329.6, 392.0, 493.9], [220.0, 261.6, 329.6, 392.0], [174.6, 220.0, 261.6, 329.6], [196.0, 246.9, 293.7, 329.6]];
      const tick = () => {
        const now = ctx.currentTime, step = this.grooveStep++, beat = step % 4;
        if (beat === 0) {
          const osc = ctx.createOscillator(), g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(132, now);
          osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
          g.gain.setValueAtTime(0.32, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          osc.connect(g); g.connect(this.inputGain);
          osc.start(now); osc.stop(now + 0.26);
        }
        const notes = chords[Math.floor(step / 8) % 4];
        if (step % 2 === 0) {
          notes.forEach((hz, i) => {
            const osc = ctx.createOscillator(), pan = ctx.createStereoPanner(), g = ctx.createGain();
            osc.type = i === 0 ? 'triangle' : 'sawtooth';
            osc.frequency.value = hz * (i === 0 ? 0.5 : 1);
            pan.pan.value = [0, -0.58, 0.58, 0.28][i];
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.042, now + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
            osc.connect(g); g.connect(pan); pan.connect(this.inputGain);
            osc.start(now); osc.stop(now + 0.44);
          });
        }
        // Crisp stereo hi-hat burst
        const nBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
        const nd = nBuf.getChannelData(0);
        for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length);
        const ns = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), pg = ctx.createGain(), sp = ctx.createStereoPanner();
        ns.buffer = nBuf; hp.type = 'highpass'; hp.frequency.value = 6800;
        pg.gain.value = beat === 2 ? 0.07 : 0.04; sp.pan.value = (step % 2 ? 0.45 : -0.45);
        ns.connect(hp); hp.connect(pg); pg.connect(sp); sp.connect(this.inputGain);
        ns.start(now);
      };
      tick();
      this.grooveTimer = setInterval(tick, 240);
      syncDockUI();
    }

    stopGroove() {
      if (this.grooveTimer) { clearInterval(this.grooveTimer); this.grooveTimer = null; }
      if (this.mode === 'groove') this.playing = false;
    }

    togglePlay() {
      if (this.mode === 'file' && this.buffer) {
        if (this.playing) {
          this.offset = (this.ctx.currentTime - this.startAt) % this.buffer.duration;
          this.stopFile();
        } else {
          this.playFile(this.offset);
        }
        syncDockUI();
        return;
      }
      this.toggleGroove();
    }

    seek(ratio) {
      if (this.mode !== 'file' || !this.buffer) return;
      const t = clamp01(ratio) * this.buffer.duration;
      this.offset = t;
      if (this.playing) this.playFile(t);
    }

    progress() {
      if (this.mode !== 'file' || !this.buffer) return { cur: 0, dur: 0, ratio: 0 };
      const dur = this.buffer.duration;
      const cur = this.playing ? (this.ctx.currentTime - this.startAt) % dur : this.offset;
      return { cur, dur, ratio: dur > 0 ? cur / dur : 0 };
    }

    sample(tSec) {
      this.seq++;
      if (this.playing && this.anL) {
        this.anL.getFloatTimeDomainData(this.tdL);
        this.anR.getFloatTimeDomainData(this.tdR);
        this.anL.getFloatFrequencyData(this.fdL);
        this.anR.getFloatFrequencyData(this.fdR);
        let mnL = 1, mxL = -1, sL = 0, mnR = 1, mxR = -1, sR = 0, dot = 0;
        const n = this.tdL.length;
        for (let i = 0; i < n; i++) {
          const l = this.tdL[i], r = this.tdR[i];
          if (l < mnL) mnL = l; if (l > mxL) mxL = l;
          if (r < mnR) mnR = r; if (r > mxR) mxR = r;
          sL += l * l; sR += r * r; dot += l * r;
        }
        const rmsL = Math.sqrt(sL / n), rmsR = Math.sqrt(sR / n);
        const pkL = Math.max(Math.abs(mnL), Math.abs(mxL)), pkR = Math.max(Math.abs(mnR), Math.abs(mxR));
        const toDb = (x) => (x <= 1e-5 ? -90 : 20 * Math.log10(x));
        this.outL = toDb(pkL); this.outR = toDb(pkR);
        this.tpL = Math.max(this.outL, this.tpL - 0.35);
        this.tpR = Math.max(this.outR, this.tpR - 0.35);
        const vuTgtL = toDb(rmsL) + 3.01, vuTgtR = toDb(rmsR) + 3.01;
        this.vuL += (vuTgtL - this.vuL) * 0.22;
        this.vuR += (vuTgtR - this.vuR) * 0.22;
        const lufsTgt = -0.691 + 10 * Math.log10(Math.max(1e-9, sL / n + sR / n));
        this.lufs += (lufsTgt - this.lufs) * 0.14;
        const cInst = sL * sR > 1e-10 ? dot / Math.sqrt(sL * sR) : 1;
        this.corr += (cInst - this.corr) * 0.22;
        this.wfSlice = [mnL, mxL, rmsL, mnR, mxR, rmsR];
        for (let i = 0; i < 32; i++) {
          const fHz = 24 * Math.pow(20000 / 24, i / 31);
          const idx = clamp(Math.round((fHz / (this.ctx.sampleRate * 0.5)) * (this.fdL.length - 1)), 0, this.fdL.length - 1);
          this.rta[i] = clamp(0.5 * (this.fdL[idx] + this.fdR[idx]), -90, 0);
        }
        for (let i = 0; i < 32; i++) {
          const k = i * 8;
          this.vec[i][0] = this.tdL[k];
          this.vec[i][1] = this.tdR[k];
        }
        return true;
      }

      // Smooth procedural preview signal when audio is stopped
      const beat = Math.pow(Math.abs(Math.sin(tSec * 2.2)), 4);
      const swell = 0.45 + 0.35 * Math.sin(tSec * 0.9);
      const stereoBias = ui.monoCheck ? 0 : 0.28 * Math.sin(tSec * 1.3);
      for (let i = 0; i < 32; i++) {
        const u = i / 31;
        const bass = Math.exp(-Math.pow((u - 0.1) / 0.14, 2)) * (0.45 + beat * 0.52);
        const mid = Math.exp(-Math.pow((u - 0.46) / 0.24, 2)) * (0.34 + 0.22 * Math.sin(tSec * 3.1 + i));
        const air = Math.exp(-Math.pow((u - 0.84) / 0.18, 2)) * (0.24 + 0.22 * Math.abs(Math.sin(tSec * 5.2 + i * 0.6)));
        this.rta[i] = clamp(-68 + (bass + mid + air) * 52, -90, -1.5);
      }
      const pk = 0.28 + beat * 0.5 + swell * 0.16;
      const mnL = -pk * (0.9 + stereoBias * 0.3), mxL = pk * (0.92 + stereoBias * 0.25);
      const mnR = -pk * (0.9 - stereoBias * 0.3), mxR = pk * (0.92 - stereoBias * 0.25);
      this.wfSlice = [mnL, mxL, pk * 0.55, mnR, mxR, pk * 0.54];
      this.outL = 20 * Math.log10(Math.max(1e-4, pk * 0.92));
      this.outR = 20 * Math.log10(Math.max(1e-4, pk * 0.88));
      this.tpL = Math.max(this.outL + 0.4, this.tpL - 0.12);
      this.tpR = Math.max(this.outR + 0.4, this.tpR - 0.12);
      this.vuL += (this.outL + 1.5 - this.vuL) * 0.12;
      this.vuR += (this.outR + 1.2 - this.vuR) * 0.12;
      this.lufs += (-15.4 + beat * 3.6 - this.lufs) * 0.08;
      this.corr = ui.monoCheck ? 1.0 : 0.72 + 0.22 * Math.sin(tSec * 0.85);
      for (let i = 0; i < 32; i++) {
        const a = tSec * 3.5 + i * 0.28;
        const m = Math.sin(a) * pk * 0.7;
        const s = ui.monoCheck ? 0 : Math.cos(a * 1.37) * pk * 0.45;
        this.vec[i][0] = m + s;
        this.vec[i][1] = m - s;
      }
      return false;
    }
  }

  const audio = new SiteAudioEngine();

  // Shared History Rings (fed every frame so every module stays synchronized)
  const WF_CAP = 512, SPEC_CAP = 240, MACRO_CAP = 180;
  const wfRing = Array.from({ length: WF_CAP }, () => ({ s: [0, 0, 0, 0, 0, 0], lo: 0.3, md: 0.4, hi: 0.3 }));
  let wfHead = 0, wfCount = 0;
  const specRing = Array.from({ length: SPEC_CAP }, () => new Float32Array(32).fill(-90));
  let specHead = 0, specCount = 0;
  const macroLufs = new Float32Array(MACRO_CAP).fill(-30);
  const macroTp = new Float32Array(MACRO_CAP).fill(-24);
  let macroHead = 0, macroCount = 0, lastMacroTs = 0;
  const hudHist = new Float32Array(60).fill(3.2);
  let hudHead = 0;
  let lastCalDbTs = 0;

  function fitCanvas(canvas) {
    if (!canvas) return null;
    const r = canvas.getBoundingClientRect();
    const w = Math.max(10, Math.round(r.width)), h = Math.max(10, Math.round(r.height));
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  // Individual Module Drawers
  function drawWave(cv, pal, shape = ui.wfShape) {
    const f = fitCanvas(cv); if (!f) return;
    const { ctx, w, h } = f;
    ctx.fillStyle = '#050608'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    const cols = Math.min(w, wfCount);
    const step = w / Math.max(1, cols);
    for (let i = 0; i < cols; i++) {
      const idx = (wfHead - cols + i + WF_CAP * 2) % WF_CAP;
      const item = wfRing[idx];
      const mn = Math.min(item.s[0], item.s[3]), mx = Math.max(item.s[1], item.s[4]);
      const rms = Math.max(item.s[2], item.s[5]);
      const u = clamp01(item.hi * 0.95 + item.md * 0.45);
      const col = palRgb(pal, u);
      const x = i * step, cy = h * 0.5, mh = h * 0.45;
      const yT = cy - mx * mh, yB = cy - mn * mh, ch = Math.max(1, yB - yT), rH = rms * mh;
      ctx.fillStyle = col;
      if (shape === 'dual_hd') {
        ctx.globalAlpha = 0.42; ctx.fillRect(x, yT, Math.max(1, step), ch);
        ctx.globalAlpha = 0.96; ctx.fillRect(x, cy - rH, Math.max(1, step), rH * 2);
      } else if (shape === 'multiband_hd') {
        for (const [c, k] of [[pal.low, 0.35 + item.lo], [pal.mid, 0.25 + item.md], [pal.high, 0.2 + item.hi]]) {
          ctx.fillStyle = c; ctx.globalAlpha = 0.72;
          const sc = Math.min(1, k);
          ctx.fillRect(x, cy - mx * mh * sc, Math.max(1, step), (mx - mn) * mh * sc);
        }
      } else if (shape === 'crest_hd') {
        const cr = 20 * Math.log10(Math.max(1e-4, Math.abs(mx)) / Math.max(1e-4, rms * 0.7));
        ctx.globalAlpha = 0.32; ctx.fillStyle = '#e2e8f0'; ctx.fillRect(x, yT, Math.max(1, step), ch);
        ctx.globalAlpha = 0.95; ctx.fillStyle = cr < 5 ? '#fb7185' : cr < 8 ? '#fbbf24' : '#34d399';
        ctx.fillRect(x, cy - rH, Math.max(1, step), rH * 2);
      } else if (shape === 'silk_hd') {
        ctx.globalAlpha = 0.5; ctx.fillRect(x, yT, Math.max(1, step), ch);
        ctx.globalAlpha = 0.95; ctx.fillRect(x, yT + ch * 0.25, Math.max(1, step), ch * 0.5);
      } else {
        ctx.globalAlpha = 0.92; ctx.fillRect(x, yT, Math.max(1, step), ch);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawRta(cv, pal, style = ui.rtaStyle) {
    const f = fitCanvas(cv); if (!f) return;
    const { ctx, w, h } = f;
    ctx.clearRect(0, 0, w, h);
    const n = 32, gap = 2, bw = Math.max(2, (w - gap * (n - 1) - 8) / n);
    if (style === 'curve' || style === 'ribbon') {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, pal.low); grad.addColorStop(0.5, pal.mid); grad.addColorStop(1, pal.high);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const norm = clamp01((audio.rta[i] + 74) / 72);
        const x = 4 + (i / (n - 1)) * (w - 8), y = h - 6 - norm * (h - 14);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = grad; ctx.lineWidth = style === 'ribbon' ? 2.4 : 1.9; ctx.stroke();
      if (style === 'curve') {
        ctx.lineTo(w - 4, h - 4); ctx.lineTo(4, h - 4); ctx.closePath();
        ctx.fillStyle = grad; ctx.globalAlpha = 0.24; ctx.fill(); ctx.globalAlpha = 1;
      }
      return;
    }
    for (let i = 0; i < n; i++) {
      const norm = clamp01((audio.rta[i] + 74) / 72);
      const bh = norm * (h - 12), x = 4 + i * (bw + gap);
      ctx.fillStyle = palRgb(pal, i / (n - 1));
      if (style === 'mirror') {
        ctx.fillRect(x, h * 0.5 - bh * 0.45, bw, bh * 0.9);
      } else if (style === 'led') {
        for (let s = 0, segs = Math.floor(bh / 4.5); s < segs; s++) ctx.fillRect(x, h - 6 - (s + 1) * 4.5, bw, 3);
      } else {
        ctx.beginPath(); ctx.roundRect(x, h - 4 - bh, bw, Math.max(1.5, bh), 1.5); ctx.fill();
      }
    }
  }

  function drawSpec(cv, pal, style = ui.specStyle) {
    const f = fitCanvas(cv); if (!f) return;
    const { ctx, w, h } = f;
    ctx.fillStyle = '#050608'; ctx.fillRect(0, 0, w, h);
    const cols = Math.min(style === 'tiled' ? 42 : 110, specCount);
    const cw = w / Math.max(1, cols), rows = style === 'tiled' ? 12 : 32, rh = h / rows;
    for (let c = 0; c < cols; c++) {
      const idx = (specHead - cols + c + SPEC_CAP * 2) % SPEC_CAP;
      const arr = specRing[idx];
      for (let ry = 0; ry < rows; ry++) {
        const r = Math.min(31, Math.round((ry / Math.max(1, rows - 1)) * 31));
        const v = clamp01((arr[r] + 74) / 68);
        if (v < 0.06) continue;
        if (style === 'contour') {
          const prev = r > 0 ? arr[r - 1] : -90;
          const ridge = arr[r] > prev + 1.5;
          ctx.fillStyle = ridge ? pal.peak : palRgb(pal, r / 31);
          ctx.globalAlpha = ridge ? 0.95 : v * 0.25;
        } else if (style === 'peak_heat') {
          ctx.fillStyle = v > 0.78 ? '#ffffff' : v > 0.6 ? pal.peak : palRgb(pal, v);
          ctx.globalAlpha = Math.pow(v, 0.9);
        } else {
          ctx.fillStyle = palRgb(pal, pal.id === 'thermal' ? v : r / 31);
          ctx.globalAlpha = style === 'soft_blur' ? v * 0.85 : Math.pow(v, 1.15);
        }
        const pad = style === 'tiled' ? 1 : 0;
        ctx.fillRect(c * cw, h - (ry + 1) * rh, cw + 0.4 - pad, rh + 0.4 - pad);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawGonio(cv, pal, mode = ui.gonioMode) {
    const f = fitCanvas(cv); if (!f) return;
    const { ctx, w, h } = f;
    const s = Math.min(w, h), cx = w * 0.5;
    const isHalf = mode === 'half_radar';
    const cy = isHalf ? h * 0.86 : h * 0.5;
    const rad = isHalf ? Math.min(w * 0.46, h * 0.78) : s * 0.44;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 1;
    ctx.beginPath();
    if (isHalf) { ctx.arc(cx, cy, rad, Math.PI, 0); ctx.moveTo(cx - rad, cy); ctx.lineTo(cx + rad, cy); }
    else { ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.moveTo(cx, cy - rad); ctx.lineTo(cx, cy + rad); ctx.moveTo(cx - rad, cy); ctx.lineTo(cx + rad, cy); }
    ctx.stroke();

    const proj = (pt, fold = false) => {
      const side = Math.tanh((pt[0] - pt[1]) * 1.1);
      const mid = fold ? Math.abs(Math.tanh((pt[0] + pt[1]) * 1.1)) : Math.tanh((pt[0] + pt[1]) * 1.1);
      return [cx + side * rad * 0.92, cy - mid * rad * 0.92];
    };
    if (mode === 'rings3') {
      [[1.25, pal.high], [0.9, pal.mid], [0.55, pal.low]].forEach(([sc, col]) => {
        ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.beginPath();
        audio.vec.forEach((pt, i) => {
          const [x, y] = proj([pt[0] * sc, pt[1] * sc]);
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        });
        ctx.stroke();
      });
    } else if (mode === 'polar_fan') {
      [[pal.high, 0.95, 0.9], [pal.mid, 0.65, 0.75], [pal.low, 0.35, 0.6]].forEach(([col, sp, lf]) => {
        ctx.fillStyle = col; ctx.globalAlpha = 0.28;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, rad * lf, -Math.PI * 0.5 - sp, -Math.PI * 0.5 + sp); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.95; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, rad * lf, -Math.PI * 0.5 - sp, -Math.PI * 0.5 + sp); ctx.stroke();
      });
    } else if (mode === 'half_radar') {
      audio.vec.forEach((pt, i) => {
        const [x, y] = proj(pt, true);
        ctx.strokeStyle = palRgb(pal, i / 31); ctx.globalAlpha = 0.75;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
      });
    } else if (mode === 'heatmap') {
      audio.vec.forEach((pt, i) => {
        const [x, y] = proj(pt);
        ctx.fillStyle = palRgb(pal, i / 31); ctx.globalAlpha = 0.45;
        ctx.beginPath(); ctx.arc(x, y, 4.2, 0, Math.PI * 2); ctx.fill();
      });
    } else {
      ctx.strokeStyle = pal.mid; ctx.lineWidth = 1.8; ctx.beginPath();
      audio.vec.forEach((pt, i) => { const [x, y] = proj(pt); i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); });
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawMacro(cv, pal) {
    const f = fitCanvas(cv); if (!f) return;
    const { ctx, w, h } = f;
    ctx.clearRect(0, 0, w, h);
    const yOf = (db) => 12 + ((0 - clamp(db, -34, 0)) / 34) * (h - 28);
    ctx.strokeStyle = 'rgba(251,191,36,0.45)'; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(0, yOf(-14)); ctx.lineTo(w, yOf(-14)); ctx.stroke(); ctx.setLineDash([]);
    const step = w / MACRO_CAP, xOff = w - macroCount * step;
    for (let i = 0; i < macroCount; i++) {
      const idx = (macroHead - macroCount + i + MACRO_CAP * 2) % MACRO_CAP;
      const lv = macroLufs[idx], tv = macroTp[idx], psr = tv - lv;
      ctx.fillStyle = tv > -0.3 ? '#fb7185' : psr < 6 ? '#fbbf24' : '#34d399';
      ctx.globalAlpha = 0.3;
      ctx.fillRect(xOff + i * step, yOf(tv), Math.max(1.2, step), Math.max(2, yOf(lv) - yOf(tv)));
    }
    ctx.globalAlpha = 1; ctx.strokeStyle = pal.high; ctx.lineWidth = 1.8; ctx.beginPath();
    for (let i = 0; i < macroCount; i++) {
      const idx = (macroHead - macroCount + i + MACRO_CAP * 2) % MACRO_CAP;
      const x = xOff + i * step, y = yOf(macroLufs[idx]);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    const psr = clamp(audio.tpL - audio.lufs, 0, 24);
    if ($('mod-macro-readout')) $('mod-macro-readout').textContent = `PSR ${psr.toFixed(1)} · ${audio.lufs.toFixed(1)} LUFS`;
  }

  function drawRadar(cv, pal) {
    const f = fitCanvas(cv); if (!f) return;
    const { ctx, w, h } = f;
    ctx.clearRect(0, 0, w, h);
    const baseW = ui.monoCheck ? 0.04 : clamp01((1 - audio.corr) * 1.1 + 0.14);
    const rows = [
      ['SUB', baseW * 0.55, Math.min(1, audio.corr + 0.06), pal.low],
      ['MID', baseW * 0.85, audio.corr, pal.mid],
      ['AIR', Math.min(1, baseW * 1.18), Math.max(-1, audio.corr - 0.08), pal.high],
    ];
    const barL = 38, barW = w - 82, cx = barL + barW * 0.5, step = (h - 20) / 3;
    rows.forEach(([lbl, wd, cr, col], i) => {
      const y = 12 + i * step + step * 0.5;
      ctx.fillStyle = '#94a3b8'; ctx.font = '700 10px -apple-system, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(lbl, 8, y + 3.5);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.roundRect(barL, y - 4, barW, 8, 4); ctx.fill();
      const hw = Math.max(4, wd * barW * 0.5);
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(cx - hw, y - 4, hw * 2, 8, 4); ctx.fill();
      ctx.textAlign = 'right'; ctx.fillStyle = cr < 0.15 ? '#fb7185' : '#cbd5e1';
      ctx.fillText(`${cr >= 0 ? '+' : ''}${cr.toFixed(1)}`, w - 8, y + 3.5);
    });
  }

  function drawPan(cv, pal, tSec) {
    const f = fitCanvas(cv); if (!f) return;
    const { ctx, w, h } = f;
    ctx.clearRect(0, 0, w, h);
    const cx = w * 0.5, pan = ui.monoCheck ? 0 : clamp((audio.outR - audio.outL) / 14, -1, 1) * 0.6 + 0.18 * Math.sin(tSec * 1.2);
    ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.beginPath(); ctx.moveTo(cx, 6); ctx.lineTo(cx, h - 6); ctx.stroke();
    ['16k', '4k', '1k', '250', '60'].forEach((lbl, i) => {
      const y = 18 + i * ((h - 32) / 4), px = cx + pan * (w * 0.3), hw = (ui.monoCheck ? 6 : 16 + (4 - i) * 10);
      ctx.fillStyle = palRgb(pal, 1 - i / 4); ctx.globalAlpha = 0.28;
      ctx.beginPath(); ctx.roundRect(px - hw, y - 4, hw * 2, 8, 4); ctx.fill();
      ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.arc(px, y, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#64748b'; ctx.font = '700 8.5px -apple-system, sans-serif'; ctx.fillText(lbl, 6, y + 3);
    });
    ctx.globalAlpha = 1;
  }

  function drawVu(cv, pal) {
    const f = fitCanvas(cv); if (!f) return;
    const { ctx, w, h } = f;
    ctx.clearRect(0, 0, w, h);
    if (ui.meterMode === 'vu_tp') {
      const dw = (w - 18) / 2, r = Math.min(dw * 0.52, h * 0.72), cy = h * 0.88;
      [audio.vuL, audio.vuR].forEach((raw, idx) => {
        const ox = 6 + idx * (dw + 6), cx = ox + dw * 0.5;
        ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.beginPath(); ctx.roundRect(ox, 8, dw, h - 16, 9); ctx.fill();
        ctx.strokeStyle = pal.mid; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(cx, cy, r, -0.76 * Math.PI, -0.37 * Math.PI); ctx.stroke();
        ctx.strokeStyle = pal.clip; ctx.lineWidth = 2.8; ctx.beginPath(); ctx.arc(cx, cy, r, -0.355 * Math.PI, -0.24 * Math.PI); ctx.stroke();
        const vu = clamp(raw + 14, -20, 3);
        const ang = (-0.76 + ((vu + 20) / 23) * 0.52) * Math.PI;
        ctx.strokeStyle = vu > 0 ? pal.clip : '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * (r + 4), cy + Math.sin(ang) * (r + 4)); ctx.stroke();
        ctx.fillStyle = '#94a3b8'; ctx.font = '700 9px -apple-system, sans-serif'; ctx.fillText(idx ? 'R' : 'L', ox + 8, h - 14);
      });
    } else {
      const vals = ui.meterMode === 'lufs' ? [audio.lufs, audio.lufs] : [audio.tpL, audio.tpR];
      const grad = ctx.createLinearGradient(0, h - 12, 0, 12);
      grad.addColorStop(0, pal.mid); grad.addColorStop(0.75, '#f59e0b'); grad.addColorStop(1, pal.clip);
      vals.forEach((v, i) => {
        const x = w * 0.5 + (i ? 10 : -44), bw = 34, ph = h - 24;
        const norm = clamp01((v + 42) / 42);
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.roundRect(x, 12, bw, ph, 5); ctx.fill();
        ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(x, 12 + ph * (1 - norm), bw, ph * norm, 5); ctx.fill();
      });
    }
  }

  function drawEq(cv, pal, showDelta = false) {
    const f = fitCanvas(cv); if (!f) return;
    const { ctx, w, h } = f;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(148,163,184,0.16)'; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke(); ctx.setLineDash([]);
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, pal.low); grad.addColorStop(0.5, pal.mid); grad.addColorStop(1, pal.high);
    // Reference curve
    ctx.strokeStyle = grad; ctx.lineWidth = 2.4; ctx.beginPath();
    for (let x = 0; x <= w; x += 3) {
      const u = x / w;
      let db = Math.sin(u * Math.PI * 2.4) * 3.5 * (ui.bypass ? 0 : 1);
      if (!ui.bypass && ui.translation === 'ns10') db += (u < 0.2 ? -6 : u > 0.45 && u < 0.7 ? 3.5 : -1.5);
      if (!ui.bypass && ui.translation === 'car') db += (u < 0.25 ? 4.5 : u > 0.78 ? 2.5 : -1.2);
      if (!ui.bypass && ui.translation === 'phone') db += (u < 0.3 || u > 0.8 ? -7 : 3.2);
      if (!ui.bypass && ui.translation === 'club') db += (u < 0.22 ? 6.0 : u > 0.8 ? 3.0 : -1.0);
      ui.deltaFixes.forEach((fx) => { db += fx.gain * Math.exp(-Math.pow((u - fx.u) / 0.08, 2)); });
      const y = h * 0.5 - clamp(db, -14, 14) * (h * 0.032);
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
    if (showDelta && ui.deltaTarget !== 'off') {
      ctx.fillStyle = '#fb7185'; ctx.strokeStyle = 'rgba(251,113,133,0.7)';
      const bx = w * 0.34, by = h * 0.28;
      ctx.beginPath(); ctx.roundRect(bx - 36, by - 9, 72, 18, 99); ctx.fillStyle = 'rgba(15,23,42,0.92)'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fda4af'; ctx.font = '700 9px -apple-system, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('240 +4.1 · Fix', bx, by + 3);
    }
  }

  function drawIr(cv, pal) {
    const f = fitCanvas(cv); if (!f) return;
    const { ctx, w, h } = f;
    ctx.clearRect(0, 0, w, h);
    const midY = h * 0.58, isLin = ui.phaseMode === 'linear', pkX = isLin ? w * 0.5 : w * 0.24;
    ctx.strokeStyle = 'rgba(148,163,184,0.2)'; ctx.beginPath(); ctx.moveTo(0, midY); ctx.lineTo(w, midY); ctx.stroke();
    ctx.strokeStyle = isLin ? pal.mid : pal.high; ctx.lineWidth = 2; ctx.beginPath();
    for (let x = 0; x <= w; x += 1.5) {
      const dx = (x - pkX) / Math.max(8, w * 0.055);
      const val = isLin ? (Math.abs(dx) < 0.001 ? 1 : (Math.sin(dx * 3.1) / (dx * 3.1)) * Math.exp(-dx * dx * 0.06))
        : dx >= 0 ? Math.max(Math.exp(-dx * 0.56) * Math.cos(dx * 2.3), dx < 0.3 ? 1 - dx : -9) : 0;
      const y = midY - val * (h * 0.42);
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function drawHud(cv, pal) {
    const f = fitCanvas(cv); if (!f) return;
    const { ctx, w, h } = f;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = pal.high; ctx.lineWidth = 1.8; ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const v = hudHist[(hudHead + i) % 60];
      const x = (i / 59) * w, y = h - 8 - clamp01(v / 14) * (h - 20);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  function drawNotchEarBars() {
    const eb = $('notch-ear-bars-demo'); if (!eb) return;
    const ctx = eb.getContext('2d');
    const cols = ['#ff4d5a', '#fbbf24', '#4ade80', '#38bdf8', '#e879f9'];
    ctx.clearRect(0, 0, eb.width, eb.height);
    for (let i = 0; i < 5; i++) {
      const db = audio.rta[Math.min(31, i * 7 + 2)];
      const bh = Math.round(clamp01((db + 64) / 56) * 13 + 1);
      ctx.fillStyle = cols[i];
      ctx.fillRect(i * 4.8 + 0.5, 14 - bh, 3.2, bh);
    }
  }

  function setStatus(msg, dotClass) {
    if ($('drop-sub-text')) $('drop-sub-text').textContent = msg;
    const d1 = $('drop-live-dot'), d2 = $('dock-live-dot');
    [d1, d2].forEach((d) => { if (d) d.className = `live-dot ${dotClass === 'live' ? 'is-live' : 'is-sim'}`; });
  }

  function syncDockUI() {
    const playLbl = audio.playing ? '❚❚ Pause' : '▶ Play';
    if ($('dock-play-btn')) $('dock-play-btn').textContent = playLbl;
    if ($('hero-groove-btn')) $('hero-groove-btn').textContent = audio.mode === 'groove' && audio.playing ? '❚❚ Stop Groove' : '▶ Play Synth Groove';
    const isLive = audio.playing;
    if ($('drop-title-text')) $('drop-title-text').textContent = isLive ? audio.trackName : (audio.mode === 'file' ? `${audio.trackName} (Paused)` : 'Drop WAV, MP3, or AIFF anywhere on this page');
    if ($('dock-title-text')) $('dock-title-text').textContent = isLive ? audio.trackName : 'Simulated Studio Signal';
    if ($('dock-sub-text')) $('dock-sub-text').textContent = isLive ? audio.trackSub : 'Drop an audio file or press Play Groove';
    if ($('n-np-title')) $('n-np-title').textContent = isLive ? audio.trackName : 'Nothing Playing';
    if ($('n-np-sub')) $('n-np-sub').textContent = isLive ? audio.trackSub : 'Drop WAV/MP3/AIFF or play Reference Groove';
    if ($('n-np-src')) $('n-np-src').textContent = audio.mode === 'file' ? 'Dropped Audio' : audio.mode === 'groove' ? 'Web Synth' : 'Preview';
    setStatus(isLive ? audio.trackSub : 'Every module below syncs live to your uploaded audio file or built-in synth.', isLive ? 'live' : 'sim');
  }

  // =========================================================================
  // Interactive Main Window — Calibration Studio Canvas & Inspector
  // =========================================================================
  const CAL_PAD = { l: 44, r: 22, t: 38, b: 26 };
  const CAL_TICKS = [[20, '20'], [50, '50'], [100, '100'], [200, '200'], [500, '500'], [1000, '1k'], [2000, '2k'], [5000, '5k'], [10000, '10k'], [20000, '20k']];
  let calHoverId = null, calDragId = null;

  const calFreqToX = (hz, w) => CAL_PAD.l + ((Math.log10(clamp(hz, 20, 20000)) - CAL_LOG_MIN) / (CAL_LOG_MAX - CAL_LOG_MIN)) * (w - CAL_PAD.l - CAL_PAD.r);
  const calXToFreq = (x, w) => Math.pow(10, CAL_LOG_MIN + clamp01((x - CAL_PAD.l) / Math.max(1, w - CAL_PAD.l - CAL_PAD.r)) * (CAL_LOG_MAX - CAL_LOG_MIN));
  const calDbToY = (db, h) => CAL_PAD.t + ((ui.calDbRange - clamp(db, -ui.calDbRange, ui.calDbRange)) / (2 * ui.calDbRange)) * (h - CAL_PAD.t - CAL_PAD.b);
  const calYToDb = (y, h) => clamp(ui.calDbRange - ((y - CAL_PAD.t) / Math.max(1, h - CAL_PAD.t - CAL_PAD.b)) * 2 * ui.calDbRange, -20, 20);
  const fmtFreq = (hz) => (hz >= 1000 ? `${(hz / 1000).toFixed(hz >= 10000 ? 1 : 2)} kHz` : `${Math.round(hz)} Hz`);

  function syncCalInspector() {
    const insp = $('cal-band-inspector');
    if (!insp) return;
    const band = getCalBands().find((b) => b.id === ui.calSelectedId);
    if (!band) { insp.classList.add('hidden'); return; }
    insp.classList.remove('hidden');
    if ($('cal-insp-dot')) $('cal-insp-dot').style.background = band.color;
    if ($('cal-insp-title')) $('cal-insp-title').textContent = `Band ${getCalBands().indexOf(band) + 1}`;
    if ($('cal-insp-type')) $('cal-insp-type').value = band.type;
    if ($('cal-insp-freq')) $('cal-insp-freq').value = String(Math.round(((Math.log10(clamp(band.freq, 20, 20000)) - CAL_LOG_MIN) / (CAL_LOG_MAX - CAL_LOG_MIN)) * 1000));
    if ($('cal-insp-freq-val')) $('cal-insp-freq-val').textContent = fmtFreq(band.freq);
    const hasGain = !NO_GAIN_TYPES.includes(band.type);
    if ($('cal-insp-gain-wrap')) $('cal-insp-gain-wrap').classList.toggle('hidden', !hasGain);
    if ($('cal-insp-gain')) $('cal-insp-gain').value = String(band.gain);
    if ($('cal-insp-gain-val')) $('cal-insp-gain-val').textContent = `${band.gain > 0 ? '+' : ''}${band.gain.toFixed(1)} dB`;
    if ($('cal-insp-q')) $('cal-insp-q').value = String(band.q);
    if ($('cal-insp-q-val')) $('cal-insp-q-val').textContent = band.q.toFixed(2);
    if ($('cal-insp-solo')) $('cal-insp-solo').classList.toggle('active-amber', !!band.solo);
    if ($('cal-insp-on')) {
      $('cal-insp-on').classList.toggle('active-green', band.enabled !== false);
      $('cal-insp-on').textContent = band.enabled === false ? 'Off' : 'On';
    }
  }

  function applyCalChange(rebuildAudio = true) {
    calCurves.dirty = true;
    recomputeCalibration();
    syncCalInspector();
    if (rebuildAudio) audio.rebuildFilters();
  }

  function drawCalibrationStudio() {
    const cv = $('cal-main-canvas');
    if (!cv) return;
    const f = fitCanvas(cv); if (!f) return;
    const { ctx, w, h } = f;
    if (calCurves.dirty) recomputeCalibration();
    ctx.clearRect(0, 0, w, h);

    // Grid lines
    const r = ui.calDbRange, step = r === 12 ? 3 : r === 18 ? 6 : 6;
    ctx.font = '600 10px -apple-system, sans-serif';
    for (let db = -r; db <= r; db += step) {
      const y = calDbToY(db, h);
      ctx.strokeStyle = db === 0 ? 'rgba(226,232,240,0.22)' : 'rgba(148,163,184,0.09)';
      ctx.lineWidth = db === 0 ? 1.2 : 1;
      ctx.beginPath(); ctx.moveTo(CAL_PAD.l, y); ctx.lineTo(w - CAL_PAD.r, y); ctx.stroke();
      ctx.fillStyle = db === 0 ? 'rgba(226,232,240,0.72)' : 'rgba(148,163,184,0.5)';
      ctx.textAlign = 'right';
      ctx.fillText(`${db > 0 ? '+' : ''}${db}`, CAL_PAD.l - 7, y + 3.5);
    }
    CAL_TICKS.forEach(([hz, lbl]) => {
      const x = calFreqToX(hz, w);
      ctx.strokeStyle = 'rgba(148,163,184,0.08)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, CAL_PAD.t); ctx.lineTo(x, h - CAL_PAD.b); ctx.stroke();
      ctx.fillStyle = 'rgba(148,163,184,0.58)'; ctx.textAlign = 'center';
      ctx.fillText(lbl, x, h - 8);
    });

    // Live 32-band FFT spectrum floor
    const fftGrad = ctx.createLinearGradient(0, CAL_PAD.t, 0, h - CAL_PAD.b);
    fftGrad.addColorStop(0, 'rgba(56,189,248,0.18)');
    fftGrad.addColorStop(1, 'rgba(56,189,248,0.01)');
    ctx.beginPath();
    ctx.moveTo(CAL_PAD.l, h - CAL_PAD.b);
    for (let i = 0; i < 32; i++) {
      const hz = 24 * Math.pow(20000 / 24, i / 31);
      const x = calFreqToX(hz, w);
      const norm = clamp01((audio.rta[i] + 78) / 72);
      const y = h - CAL_PAD.b - norm * (h - CAL_PAD.t - CAL_PAD.b) * 0.78;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w - CAL_PAD.r, h - CAL_PAD.b); ctx.closePath();
    ctx.fillStyle = fftGrad; ctx.fill();

    const strokeCurve = (arr, color, width, dash = [], fillAlpha = 0) => {
      ctx.save();
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
      ctx.beginPath();
      for (let i = 0; i < CAL_PLOT_N; i++) {
        const x = calFreqToX(CAL_FREQS[i], w);
        const y = calDbToY(arr[i], h);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
      if (fillAlpha > 0) {
        ctx.lineTo(w - CAL_PAD.r, calDbToY(0, h));
        ctx.lineTo(CAL_PAD.l, calDbToY(0, h));
        ctx.closePath();
        ctx.fillStyle = color; ctx.globalAlpha = fillAlpha; ctx.fill();
      }
      ctx.restore();
    };

    if (ui.calLayers.raw) strokeCurve(calCurves.raw, 'rgba(251,113,133,0.78)', 1.7, [5, 4]);
    if (ui.calLayers.cal) strokeCurve(calCurves.cal, 'rgba(56,189,248,0.88)', 2.0, [], ui.bypass ? 0.02 : 0.11);
    if (ui.calLayers.custom) strokeCurve(calCurves.custom, 'rgba(251,191,36,0.9)', 1.8, [], 0.07);
    if (ui.calLayers.final) strokeCurve(calCurves.final, ui.bypass ? 'rgba(251,191,36,0.72)' : '#34d399', 2.8);

    // Optional Phase ° response overlay (-180°..+180°)
    if (ui.calLayers.phase) {
      ctx.save();
      ctx.strokeStyle = 'rgba(167,139,250,0.92)'; ctx.lineWidth = 1.7; ctx.setLineDash([3, 3]);
      ctx.beginPath();
      for (let i = 0; i < CAL_PLOT_N; i++) {
        const deg = clamp((calCurves.phaseRad[i] * 180) / Math.PI, -180, 180);
        const x = calFreqToX(CAL_FREQS[i], w);
        const y = CAL_PAD.t + ((180 - deg) / 360) * (h - CAL_PAD.t - CAL_PAD.b);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#c4b5fd'; ctx.font = '700 9.5px -apple-system, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(ui.phaseMode === 'linear' ? 'PHASE: 0.0° (LINEAR FIR)' : 'PHASE ° (±180°)', CAL_PAD.l + 8, h - CAL_PAD.b - 8);
      ctx.restore();
    }

    // Draggable Custom EQ band nodes
    getCalBands().forEach((b, idx) => {
      const hasGain = !NO_GAIN_TYPES.includes(b.type);
      const x = calFreqToX(b.freq, w), y = calDbToY(hasGain ? b.gain : 0, h);
      const isSel = b.id === ui.calSelectedId, isHov = b.id === calHoverId;
      ctx.save();
      ctx.globalAlpha = b.enabled === false ? 0.35 : 1;
      if (isSel || isHov || b.solo) {
        ctx.fillStyle = b.solo ? 'rgba(251,191,36,0.28)' : 'rgba(56,189,248,0.22)';
        ctx.beginPath(); ctx.arc(x, y, 15, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#090b10'; ctx.strokeStyle = b.solo ? '#fbbf24' : b.color;
      ctx.lineWidth = isSel ? 2.8 : 2.1;
      ctx.beginPath(); ctx.arc(x, y, isSel ? 9.5 : 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f8fafc'; ctx.font = '800 9.5px -apple-system, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(idx + 1), x, y + 3.5);
      ctx.restore();
    });
  }

  function bindCalibrationControls() {
    $('cal-hp-select')?.addEventListener('change', (e) => { ui.calHp = e.target.value; applyCalChange(); });
    $('cal-tgt-select')?.addEventListener('change', (e) => { ui.calTarget = e.target.value; applyCalChange(); });
    $('cal-headroom-mode')?.addEventListener('change', (e) => { ui.calHeadroomMode = e.target.value; applyCalChange(); });
    $('cal-master-btn')?.addEventListener('click', () => { ui.bypass = !ui.bypass; applyCalChange(); });
    $('cal-stage-btn')?.addEventListener('click', () => { ui.calOn = !ui.calOn; applyCalChange(); });
    $('cal-eq-btn')?.addEventListener('click', () => { ui.calEqOn = !ui.calEqOn; applyCalChange(); });
    $('cal-mix-slider')?.addEventListener('input', (e) => { ui.calAnimating = false; ui.calMix = Number(e.target.value); applyCalChange(); });
    $('cal-trim-slider')?.addEventListener('input', (e) => { ui.calTrimDb = Number(e.target.value); applyCalChange(); });

    document.querySelectorAll('[data-cal-phase]').forEach((b) => b.addEventListener('click', () => {
      ui.phaseMode = b.dataset.calPhase;
      applyCalChange();
    }));
    document.querySelectorAll('[data-cal-layer]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.calLayer;
      ui.calLayers[k] = !ui.calLayers[k];
      syncCalHudUI();
    }));
    document.querySelectorAll('[data-cal-scale]').forEach((b) => b.addEventListener('click', () => {
      ui.calDbRange = Number(b.dataset.calScale);
      syncCalHudUI();
    }));

    $('cal-ab-btn')?.addEventListener('click', () => {
      ui.calAbSlot = ui.calAbSlot === 'A' ? 'B' : 'A';
      ui.calSelectedId = null;
      applyCalChange();
    });
    $('cal-add-band-btn')?.addEventListener('click', () => {
      const bands = getCalBands();
      const id = ui.calNextBandId++;
      const presets = [500, 1200, 3200, 6800, 140];
      const freq = presets[bands.length % presets.length];
      bands.push({ id, type: 'bell', freq, gain: bands.length % 2 ? -2.4 : 2.2, q: 1.5, enabled: true, solo: false, color: BAND_COLORS[bands.length % BAND_COLORS.length] });
      ui.calSelectedId = id;
      applyCalChange();
    });
    $('cal-reset-eq-btn')?.addEventListener('click', () => {
      setCalBands([]);
      ui.calSelectedId = null;
      applyCalChange();
    });

    const startFlattenAnim = () => {
      ui.bypass = false; ui.calOn = true; ui.calAnimating = true;
      const t0 = performance.now(), dur = 1800;
      const step = (now) => {
        if (!ui.calAnimating) return;
        const p = clamp01((now - t0) / dur);
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        ui.calMix = Math.round(eased * 100);
        if ($('cal-mix-slider')) $('cal-mix-slider').value = String(ui.calMix);
        applyCalChange(false);
        if (p < 1) requestAnimationFrame(step);
        else { ui.calAnimating = false; audio.rebuildFilters(); }
      };
      ui.calMix = 0;
      requestAnimationFrame(step);
    };
    $('cal-animate-btn')?.addEventListener('click', startFlattenAnim);

    // Quick-try buttons inside Algorithm cards
    document.querySelectorAll('[data-cal-demo]').forEach((b) => b.addEventListener('click', () => {
      const d = b.dataset.calDemo;
      if (d === 'lcd2') { ui.calTarget = 'sim_lcd2'; ui.calOn = true; ui.bypass = false; applyCalChange(); }
      else if (d === 'animate') { startFlattenAnim(); }
      else if (d === 'natural' || d === 'zero' || d === 'linear') { ui.phaseMode = d; ui.calLayers.phase = true; applyCalChange(); }
      else if (d === 'hr_smart') { ui.calHeadroomMode = 'smart'; applyCalChange(); }
      else if (d === 'hr_safe') { ui.calHeadroomMode = 'safe'; applyCalChange(); }
      else if (d === 'hr_manual') { ui.calHeadroomMode = 'manual'; applyCalChange(); }
      else if (d === 'phase_overlay') { ui.calLayers.phase = !ui.calLayers.phase; syncCalHudUI(); }
      $('cal-studio-frame')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }));

    // Floating Band Inspector bindings
    const selBand = () => getCalBands().find((b) => b.id === ui.calSelectedId);
    $('cal-insp-type')?.addEventListener('change', (e) => { const b = selBand(); if (b) { b.type = e.target.value; applyCalChange(); } });
    $('cal-insp-freq')?.addEventListener('input', (e) => {
      const b = selBand();
      if (b) { b.freq = Math.pow(10, CAL_LOG_MIN + (Number(e.target.value) / 1000) * (CAL_LOG_MAX - CAL_LOG_MIN)); applyCalChange(); }
    });
    $('cal-insp-gain')?.addEventListener('input', (e) => { const b = selBand(); if (b) { b.gain = Number(e.target.value); applyCalChange(); } });
    $('cal-insp-q')?.addEventListener('input', (e) => { const b = selBand(); if (b) { b.q = Number(e.target.value); applyCalChange(); } });
    $('cal-insp-solo')?.addEventListener('click', () => {
      const b = selBand(); if (!b) return;
      const next = !b.solo;
      getCalBands().forEach((x) => { x.solo = false; });
      b.solo = next;
      applyCalChange();
    });
    $('cal-insp-on')?.addEventListener('click', () => { const b = selBand(); if (b) { b.enabled = b.enabled === false; applyCalChange(); } });
    $('cal-insp-del')?.addEventListener('click', () => {
      const bands = getCalBands();
      const idx = bands.findIndex((b) => b.id === ui.calSelectedId);
      if (idx >= 0) bands.splice(idx, 1);
      ui.calSelectedId = null;
      applyCalChange();
    });

    // Direct canvas interaction (add/drag/Q-wheel)
    const cv = $('cal-main-canvas');
    if (cv) {
      const hitTest = (mx, my, w, h) => {
        let best = null, bd = 18;
        for (const b of getCalBands()) {
          const x = calFreqToX(b.freq, w), y = calDbToY(NO_GAIN_TYPES.includes(b.type) ? 0 : b.gain, h);
          const d = Math.hypot(mx - x, my - y);
          if (d < bd) { bd = d; best = b; }
        }
        return best;
      };
      cv.addEventListener('pointerdown', (e) => {
        const r = cv.getBoundingClientRect();
        const hit = hitTest(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
        if (hit) {
          calDragId = hit.id;
          ui.calSelectedId = hit.id;
          cv.setPointerCapture(e.pointerId);
          syncCalInspector();
        } else {
          ui.calSelectedId = null;
          syncCalInspector();
        }
      });
      cv.addEventListener('pointermove', (e) => {
        const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
        if (calDragId !== null) {
          const b = getCalBands().find((x) => x.id === calDragId);
          if (b) {
            b.freq = calXToFreq(mx, r.width);
            if (!NO_GAIN_TYPES.includes(b.type)) b.gain = Math.round(calYToDb(my, r.height) * 10) / 10;
            applyCalChange();
          }
          return;
        }
        const hit = hitTest(mx, my, r.width, r.height);
        calHoverId = hit ? hit.id : null;
        cv.style.cursor = hit ? 'grab' : 'crosshair';
      });
      const endDrag = () => { calDragId = null; };
      cv.addEventListener('pointerup', endDrag);
      cv.addEventListener('pointercancel', endDrag);
      cv.addEventListener('dblclick', (e) => {
        const r = cv.getBoundingClientRect();
        const freq = calXToFreq(e.clientX - r.left, r.width);
        const gain = Math.round(calYToDb(e.clientY - r.top, r.height) * 10) / 10;
        const bands = getCalBands(), id = ui.calNextBandId++;
        bands.push({ id, type: 'bell', freq, gain, q: 1.5, enabled: true, solo: false, color: BAND_COLORS[bands.length % BAND_COLORS.length] });
        ui.calSelectedId = id;
        applyCalChange();
      });
      cv.addEventListener('wheel', (e) => {
        if (calHoverId === null && ui.calSelectedId === null) return;
        const b = getCalBands().find((x) => x.id === (calHoverId ?? ui.calSelectedId));
        if (!b) return;
        e.preventDefault();
        b.q = clamp(b.q * (e.deltaY > 0 ? 0.9 : 1.11), 0.2, 12);
        applyCalChange();
      }, { passive: false });
    }
    recomputeCalibration();
    syncCalInspector();
  }

  function bindControls() {
    const fileInput = $('audio-file-input');
    const pickFile = () => fileInput?.click();
    $('hero-pick-btn')?.addEventListener('click', pickFile);
    $('dock-pick-btn')?.addEventListener('click', pickFile);
    fileInput?.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) audio.loadFile(f);
      e.target.value = '';
    });
    $('hero-groove-btn')?.addEventListener('click', () => audio.toggleGroove());
    $('dock-play-btn')?.addEventListener('click', () => audio.togglePlay());
    $('dock-seek')?.addEventListener('input', (e) => audio.seek(Number(e.target.value) / 1000));

    // Global drag & drop overlay
    let dragDepth = 0;
    const overlay = $('global-drop-overlay'), dropHero = $('dropzone-hero');
    window.addEventListener('dragenter', (e) => {
      e.preventDefault();
      dragDepth++;
      overlay?.classList.add('show');
      dropHero?.classList.add('is-dragover');
    });
    window.addEventListener('dragover', (e) => e.preventDefault());
    window.addEventListener('dragleave', (e) => {
      e.preventDefault();
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) { overlay?.classList.remove('show'); dropHero?.classList.remove('is-dragover'); }
    });
    window.addEventListener('drop', (e) => {
      e.preventDefault();
      dragDepth = 0;
      overlay?.classList.remove('show');
      dropHero?.classList.remove('is-dragover');
      const f = e.dataTransfer?.files?.[0];
      if (f) audio.loadFile(f);
    });

    // Global palette chips
    document.querySelectorAll('[data-site-pal]').forEach((b) => b.addEventListener('click', () => {
      ui.palette = b.dataset.sitePal;
      document.querySelectorAll('[data-site-pal]').forEach((x) => x.classList.toggle('active', x === b));
    }));

    // Adaptive Metering Window presets
    const mwStage = $('mw-stage');
    const applyMwPreset = (preset) => {
      ui.mwPreset = preset;
      const isWs = preset !== 'strip';
      mwStage?.classList.toggle('is-strip', !isWs);
      mwStage?.classList.toggle('is-workstation', isWs);
      if ($('mw-mode-badge')) $('mw-mode-badge').textContent = isWs ? `Full Metering Workstation · ${preset.toUpperCase()}` : 'Compact Strip Mode (≤180 px)';
      document.querySelectorAll('[data-mw-preset]').forEach((x) => x.classList.toggle('active', x.dataset.mwPreset === preset));
      const showMap = {
        strip: ['eq', 'rta', 'wave', 'vu'],
        mastering: ['wave', 'spec', 'macro', 'gonio', 'radar', 'vu'],
        mixing: ['eq', 'rta', 'pan', 'gonio', 'radar', 'vu'],
        transient: ['wave', 'spec', 'ir', 'rta', 'hud', 'vu'],
      }[preset] || ['eq', 'rta', 'wave', 'vu'];
      mwStage?.querySelectorAll('.mw-slot').forEach((sl) => {
        const id = sl.dataset.mwSlot;
        sl.classList.toggle('hidden', !showMap.includes(id));
        sl.classList.toggle('is-wide', isWs && (id === 'wave' || id === 'macro'));
      });
    };
    document.querySelectorAll('[data-mw-preset]').forEach((b) => b.addEventListener('click', () => applyMwPreset(b.dataset.mwPreset)));
    applyMwPreset('strip');

    // Individual module inline controls
    const bindChipGroup = (attr, key) => {
      document.querySelectorAll(`[${attr}]`).forEach((b) => b.addEventListener('click', () => {
        ui[key] = b.getAttribute(attr);
        document.querySelectorAll(`[${attr}]`).forEach((x) => x.classList.toggle('active', x === b));
      }));
    };
    bindChipGroup('data-wf-shape', 'wfShape');
    bindChipGroup('data-rta-style', 'rtaStyle');
    bindChipGroup('data-spec-style', 'specStyle');
    bindChipGroup('data-gonio-mode', 'gonioMode');
    bindChipGroup('data-meter-mode', 'meterMode');
    document.querySelectorAll('[data-phase-mode]').forEach((b) => b.addEventListener('click', () => {
      ui.phaseMode = b.dataset.phaseMode;
      applyCalChange();
    }));

    $('spec-link-btn')?.addEventListener('click', (e) => {
      ui.specLinkWf = !ui.specLinkWf;
      e.currentTarget.classList.toggle('active', ui.specLinkWf);
      e.currentTarget.textContent = ui.specLinkWf ? 'Linked to Waveform' : 'Free Speed';
    });
    $('mod-delta-fix-btn')?.addEventListener('click', () => {
      ui.deltaFixes.push({ u: 0.34, gain: -2.8 });
      if (ui.deltaFixes.length > 3) ui.deltaFixes.shift();
    });
    $('mod-delta-clear-btn')?.addEventListener('click', () => { ui.deltaFixes = []; });

    const syncMonoBtns = () => {
      ['mod-mono-btn', 'dock-mono-btn'].forEach((id) => {
        const el = $(id); if (!el) return;
        el.classList.toggle('active-amber', ui.monoCheck);
        el.textContent = ui.monoCheck ? 'MONO ON' : 'MONO';
      });
      audio.rebuildFilters();
    };
    $('mod-mono-btn')?.addEventListener('click', () => { ui.monoCheck = !ui.monoCheck; syncMonoBtns(); });
    $('dock-mono-btn')?.addEventListener('click', () => { ui.monoCheck = !ui.monoCheck; syncMonoBtns(); });
    $('dock-bypass-btn')?.addEventListener('click', () => {
      ui.bypass = !ui.bypass;
      applyCalChange();
    });

    document.querySelectorAll('[data-trans]').forEach((b) => b.addEventListener('click', () => {
      ui.translation = b.dataset.trans;
      document.querySelectorAll('[data-trans]').forEach((x) => x.classList.toggle('active', x === b));
      audio.rebuildFilters();
    }));

    // Notch UI Interactive Controls
    const nIsl = $('notch-demo-island');
    const syncNotchDemo = () => {
      if (!nIsl) return;
      nIsl.classList.toggle('expanded', ui.notchExpanded);
      nIsl.classList.toggle('stealth', ui.notchIdle === 'stealth');
      nIsl.dataset.mode = ui.notchContentMode;
      nIsl.dataset.rightIdle = ui.notchRightIdle;
      if ($('notch-r-dot')) $('notch-r-dot').classList.toggle('hidden', ui.notchRightIdle !== 'status_dot');
      if ($('notch-r-chip')) $('notch-r-chip').classList.toggle('hidden', ui.notchRightIdle !== 'engine_chip');
      if ($('notch-mod-lbl')) $('notch-mod-lbl').textContent = NOTCH_MODS[ui.notchModIdx].toUpperCase();
      if ($('notch-expand-btn')) $('notch-expand-btn').textContent = ui.notchExpanded ? 'Collapse Island' : 'Expand Island';
    };
    $('notch-expand-btn')?.addEventListener('click', () => { ui.notchExpanded = !ui.notchExpanded; syncNotchDemo(); });
    document.querySelectorAll('[data-n-idle]').forEach((b) => b.addEventListener('click', () => {
      ui.notchIdle = b.dataset.nIdle;
      document.querySelectorAll('[data-n-idle]').forEach((x) => x.classList.toggle('active', x === b));
      syncNotchDemo();
    }));
    document.querySelectorAll('[data-n-right]').forEach((b) => b.addEventListener('click', () => {
      ui.notchRightIdle = b.dataset.nRight;
      document.querySelectorAll('[data-n-right]').forEach((x) => x.classList.toggle('active', x === b));
      syncNotchDemo();
    }));
    document.querySelectorAll('[data-n-mode]').forEach((b) => b.addEventListener('click', () => {
      ui.notchContentMode = b.dataset.nMode;
      document.querySelectorAll('[data-n-mode]').forEach((x) => x.classList.toggle('active', x === b));
      syncNotchDemo();
    }));
    $('notch-vol-peek-btn')?.addEventListener('click', () => {
      const pct = Math.round(35 + Math.random() * 60);
      if ($('n-vol-fill')) $('n-vol-fill').style.width = `${pct}%`;
      if ($('n-vol-pct')) $('n-vol-pct').textContent = `${pct}%`;
      nIsl?.classList.add('vol-active');
      clearTimeout(window._nVolT);
      window._nVolT = setTimeout(() => nIsl?.classList.remove('vol-active'), 1700);
    });
    const rotN = (d) => { ui.notchModIdx = (ui.notchModIdx + d + NOTCH_MODS.length) % NOTCH_MODS.length; syncNotchDemo(); };
    $('notch-prev-m')?.addEventListener('click', () => rotN(-1));
    $('notch-next-m')?.addEventListener('click', () => rotN(1));
    syncNotchDemo();

    // Install tabs
    document.querySelectorAll('[data-inst-tab]').forEach((b) => b.addEventListener('click', () => {
      const t = b.dataset.instTab;
      document.querySelectorAll('[data-inst-tab]').forEach((x) => x.classList.toggle('active', x === b));
      document.querySelectorAll('[data-inst-pane]').forEach((p) => p.classList.toggle('hidden', p.dataset.instPane !== t));
    }));

    // Scroll progress & ambient aura section tracker
    window.addEventListener('scroll', () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if ($('scroll-progress')) $('scroll-progress').style.width = `${(window.scrollY / max) * 100}%`;
    }, { passive: true });
    if (typeof IntersectionObserver !== 'undefined') {
      const secObs = new IntersectionObserver((entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) document.body.dataset.section = hit.target.id;
      }, { rootMargin: '-35% 0px -50% 0px' });
      document.querySelectorAll('section[id], header[id]').forEach((el) => secObs.observe(el));
    }
  }

  // Main 60fps Loop
  function frame(now) {
    const tSec = now * 0.001;
    audio.sample(tSec);
    const pal = PALETTES[ui.palette] || PALETTES.spectral_pro;

    // Push into shared rings
    let lo = 0, md = 0, hi = 0;
    for (let i = 0; i < 32; i++) {
      const e = Math.pow(10, audio.rta[i] / 25);
      if (i < 10) lo += e; else if (i < 22) md += e; else hi += e;
    }
    const tot = lo + md + hi + 1e-6;
    const ws = wfRing[wfHead];
    ws.s[0] = audio.wfSlice[0]; ws.s[1] = audio.wfSlice[1]; ws.s[2] = audio.wfSlice[2];
    ws.s[3] = audio.wfSlice[3]; ws.s[4] = audio.wfSlice[4]; ws.s[5] = audio.wfSlice[5];
    ws.lo = lo / tot; ws.md = md / tot; ws.hi = hi / tot;
    wfHead = (wfHead + 1) % WF_CAP;
    wfCount = Math.min(WF_CAP, wfCount + 1);

    specRing[specHead].set(audio.rta);
    specHead = (specHead + 1) % SPEC_CAP;
    specCount = Math.min(SPEC_CAP, specCount + 1);

    if (now - lastMacroTs >= 180) {
      lastMacroTs = now;
      macroLufs[macroHead] = clamp(audio.lufs, -34, 0);
      macroTp[macroHead] = clamp(audio.tpL, -30, 0);
      macroHead = (macroHead + 1) % MACRO_CAP;
      macroCount = Math.min(MACRO_CAP, macroCount + 1);
      hudHist[hudHead] = 2.4 + Math.random() * 1.6 + (audio.playing ? 1.1 : 0);
      hudHead = (hudHead + 1) % 60;
    }

    // Adaptive Metering Window canvases
    drawCalibrationStudio();
    if ($('cal-out-meter-l')) $('cal-out-meter-l').style.transform = `scaleX(${clamp01((audio.outL + 60) / 60).toFixed(3)})`;
    if ($('cal-out-meter-r')) $('cal-out-meter-r').style.transform = `scaleX(${clamp01((audio.outR + 60) / 60).toFixed(3)})`;
    if ($('cal-out-db') && now - lastCalDbTs >= 100) {
      lastCalDbTs = now;
      const pk = Math.max(audio.outL, audio.outR);
      $('cal-out-db').textContent = pk <= -85 ? '−∞' : `${pk.toFixed(1)} dB`;
    }

    const mwStage = $('mw-stage');
    if (mwStage) {
      const vis = (id) => !mwStage.querySelector(`[data-mw-slot="${id}"]`)?.classList.contains('hidden');
      if (vis('wave')) drawWave($('mw-wave'), pal);
      if (vis('rta')) drawRta($('mw-rta'), pal);
      if (vis('spec')) drawSpec($('mw-spec'), pal);
      if (vis('gonio')) drawGonio($('mw-gonio'), pal);
      if (vis('macro')) drawMacro($('mw-macro'), pal);
      if (vis('radar')) drawRadar($('mw-radar'), pal);
      if (vis('pan')) drawPan($('mw-pan'), pal, tSec);
      if (vis('vu')) drawVu($('mw-vu'), pal);
      if (vis('eq')) drawEq($('mw-eq'), pal);
      if (vis('ir')) drawIr($('mw-ir'), pal);
      if (vis('hud')) drawHud($('mw-hud'), pal);
    }

    // Individual 14-Module Preview Cards
    drawWave($('mod-wave'), pal);
    drawRta($('mod-rta'), pal);
    drawSpec($('mod-spec'), pal);
    drawGonio($('mod-gonio'), pal);
    drawMacro($('mod-macro'), pal);
    drawRadar($('mod-radar'), pal);
    drawPan($('mod-pan'), pal, tSec);
    drawVu($('mod-vu'), pal);
    drawEq($('mod-eq'), pal, true);
    drawIr($('mod-ir'), pal);
    drawHud($('mod-hud'), pal);

    // Numeric stat cards & corr dot
    if ($('mod-lufs-v')) $('mod-lufs-v').textContent = audio.lufs.toFixed(1);
    if ($('mod-tp-v')) $('mod-tp-v').textContent = audio.tpL.toFixed(1);
    if ($('mod-plr-v')) $('mod-plr-v').textContent = Math.max(0, audio.tpL - audio.lufs).toFixed(1);
    if ($('mod-corr-v')) $('mod-corr-v').textContent = `${audio.corr >= 0 ? '+' : ''}${audio.corr.toFixed(2)}`;
    if ($('mod-corr-dot')) $('mod-corr-dot').style.left = `${clamp((audio.corr + 1) * 50, 4, 96)}%`;
    if ($('mod-hud-lat')) $('mod-hud-lat').textContent = ui.phaseMode === 'linear' ? '21.3 ms' : ui.phaseMode === 'natural' ? '2.7 ms' : '2.2 ms';
    if ($('mod-hud-load')) $('mod-hud-load').textContent = `${hudHist[(hudHead + 59) % 60].toFixed(1)}%`;

    // Notch UI live preview
    drawNotchEarBars();
    if (ui.notchExpanded && ui.notchContentMode !== 'now_playing') {
      const nMod = NOTCH_MODS[ui.notchModIdx];
      const nCv = $('notch-stage-canvas');
      if (nMod === 'wave') drawWave(nCv, pal);
      else if (nMod === 'rta') drawRta(nCv, pal);
      else if (nMod === 'spec') drawSpec(nCv, pal);
      else if (nMod === 'vu') drawVu(nCv, pal);
      else if (nMod === 'eq') drawEq(nCv, pal);
      else if (nMod === 'gonio') drawGonio(nCv, pal);
    }

    // Dock progress
    const prog = audio.progress();
    if (prog.dur > 0) {
      if ($('dock-seek')) $('dock-seek').value = String(Math.round(prog.ratio * 1000));
      if ($('dock-time')) $('dock-time').textContent = `${formatTime(prog.cur)} / ${formatTime(prog.dur)}`;
    }

    requestAnimationFrame(frame);
  }

  // Dynamic GitHub Release Archive loader (with crisp headlines)
  async function loadReleases() {
    const list = $('release-list'); if (!list) return;
    try {
      const r = await fetch('https://api.github.com/repos/flatline-audio/flatline-reference/releases?per_page=20');
      if (!r.ok) return;
      const releases = await r.json();
      if (!Array.isArray(releases) || !releases.length) return;
      const getHeadline = (rel) => {
        if (RELEASE_HEADLINES[rel.tag_name]) return RELEASE_HEADLINES[rel.tag_name];
        const m = (rel.body || '').match(/##\s*\[?v?[\d.]+\]?\s*[—-]\s*[\d-]+\s*[—-]\s*(.+)/);
        return m ? m[1].trim() : (rel.name || rel.tag_name);
      };
      const latest = releases[0];
      const pkg = (latest.assets || []).find((a) => a.name.endsWith('.pkg'));
      const zip = (latest.assets || []).find((a) => a.name.endsWith('.zip'));
      if (pkg && $('nav-dl-btn')) $('nav-dl-btn').href = pkg.browser_download_url;
      if (pkg && $('hero-pkg-btn')) $('hero-pkg-btn').href = pkg.browser_download_url;
      if (zip && $('hero-zip-btn')) $('hero-zip-btn').href = zip.browser_download_url;
      if ($('hero-version')) $('hero-version').textContent = `${latest.tag_name} · ${getHeadline(latest)} · Free & Open Source`;

      let showAll = false;
      const paint = () => {
        const vis = showAll ? releases : releases.slice(0, 6);
        list.innerHTML = vis.map((rel) => {
          const rPkg = (rel.assets || []).find((a) => a.name.endsWith('.pkg'));
          const rZip = (rel.assets || []).find((a) => a.name.endsWith('.zip'));
          const date = rel.published_at ? new Date(rel.published_at).toLocaleDateString() : '';
          return `<div class="release-card"><div><span class="release-tag mono">${rel.tag_name}</span><strong>${getHeadline(rel)}</strong><span class="mono" style="font-size:11.5px;color:var(--muted);margin-left:8px;">${date}</span></div><div class="release-actions">${rPkg ? `<a href="${rPkg.browser_download_url}" class="btn btn-primary btn-sm">Download .pkg</a>` : ''}${rZip ? `<a href="${rZip.browser_download_url}" class="btn btn-sm">.zip</a>` : ''}<a href="./DSP_Industrial_Manual.pdf" target="_blank" rel="noopener" class="btn btn-sm">Manual (PDF)</a><a href="${rel.html_url}" target="_blank" rel="noopener" class="btn btn-sm">Notes</a></div></div>`;
        }).join('') + (releases.length > 6 ? `<div style="text-align:center;margin-top:8px;"><button id="toggle-all-rel" class="btn btn-sm" type="button">${showAll ? 'Show Latest 6 Releases ▴' : `Show All ${releases.length} Archived Releases ▾`}</button></div>` : '');
        $('toggle-all-rel')?.addEventListener('click', () => { showAll = !showAll; paint(); });
      };
      paint();
    } catch {}
  }

  bindCalibrationControls();
  bindControls();
  syncDockUI();
  loadReleases();
  requestAnimationFrame(frame);
})();
