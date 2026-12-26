(() => {
  "use strict";

  // --- Constants & Config ---
  const EPOCH_UTC_MS = Date.UTC(2026, 11, 21); // Dec 21, 2026 = Puzzle #1
  const STORAGE_STATS_KEY = "tiptoe_demo_stats_v3";
  const STORAGE_DAILY_KEY = "tiptoe_demo_daily_state_v4";
  const STORAGE_SEEN_HELP_KEY = "tiptoe_demo_seen_help_v1";
  const STORAGE_SEEN_BLIND_STEP1_KEY = "tiptoe_demo_seen_blind_step1_v1";
  const STORAGE_THEME_KEY = "tiptoe_demo_theme_v1";

  const BOARD_PRESETS = {
    daily: { rows: 5, cols: 12, label: "Daily" },
    survivor: { rows: 6, cols: 20, label: "Survivor" },
    practice: { rows: 5, cols: 12, label: "Practice" },
  };

  const RULE_LABELS = {
    classic: "Classic",
    flash: "Peek",
    deduction: "Deduction",
  };

  const DAILY_MODE_KEYS = [
    "daily:classic",
    "daily:flash",
    "daily:deduction",
    "survivor:classic",
    "survivor:flash",
    "survivor:deduction",
  ];

  const RULE_DESCRIPTIONS = {
    classic: "One wrong tile and you're back to Step 1. Your path is hidden; replay it from memory.",
    flash: "See the whole path once, then play Classic.",
    deduction: "Wrong tiles stay marked and you keep your step. No reset.",
  };

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const isMobilePortrait = () =>
    window.matchMedia && window.matchMedia("(max-width: 600px)").matches;

  // --- Seeded PRNG (FNV-1a + Mulberry32) ---
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function formatDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function parseDateKey(dateKey) {
    const parts = String(dateKey).split("-").map(Number);
    return [parts[0] || 0, parts[1] || 1, parts[2] || 1];
  }

  function shiftDateKey(dateKey, deltaDays) {
    const [y, m, d] = parseDateKey(dateKey);
    const shifted = new Date(Date.UTC(y, m - 1, d + deltaDays));
    const sy = shifted.getUTCFullYear();
    const sm = String(shifted.getUTCMonth() + 1).padStart(2, "0");
    const sd = String(shifted.getUTCDate()).padStart(2, "0");
    return `${sy}-${sm}-${sd}`;
  }

  function getTodayKey() {
    return formatDateKey(new Date());
  }

  function getYesterdayKey(refDateKey = getTodayKey()) {
    return shiftDateKey(refDateKey, -1);
  }

  function getPuzzleNumberForDate(dateKey) {
    const [y, m, d] = parseDateKey(dateKey);
    const utcMs = Date.UTC(y, m - 1, d);
    const diffDays = Math.round((utcMs - EPOCH_UTC_MS) / 86400000);
    return Math.max(1, diffDays + 1);
  }

  function getPuzzleNumber() {
    return getPuzzleNumberForDate(getTodayKey());
  }

  // Seeded path generator with Mulberry32 warm-up and max-3-straight guard.
  // Adjacent stepping-stone path by default; unconstrained when freeform=true (Chaos).
  function generatePath(rows, cols, seedStr, freeform = false) {
    let rng;
    if (seedStr) {
      rng = mulberry32(hashSeed(seedStr));
      // Warm up PRNG so consecutive date strings have zero Step-1 correlation
      for (let i = 0; i < 4; i++) rng();
    } else {
      rng = Math.random;
    }

    const path = [];
    for (let c = 0; c < cols; c++) {
      let candidates = [];
      if (c === 0 || freeform) {
        for (let r = 0; r < rows; r++) candidates.push(r);
      } else {
        const prev = path[c - 1];
        for (let dr = -1; dr <= 1; dr++) {
          const r = prev + dr;
          if (r >= 0 && r < rows) candidates.push(r);
        }
      }

      // Anti-boring guard: never place >3 identical rows in a row
      if (c >= 3 && path[c - 1] === path[c - 2] && path[c - 2] === path[c - 3]) {
        const filtered = candidates.filter((r) => r !== path[c - 1]);
        if (filtered.length > 0) candidates = filtered;
      }

      path.push(candidates[Math.floor(rng() * candidates.length)]);
    }
    return path;
  }

  // --- Persistence ---
  function loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_STATS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (!parsed.bestByMode) parsed.bestByMode = {};
        return parsed;
      }
    } catch (_) {}
    return {
      played: 0,
      dailyStreak: 0,
      maxStreak: 0,
      lastDailyDate: null,
      bestByMode: {},
    };
  }

  function saveStats(stats) {
    try {
      localStorage.setItem(STORAGE_STATS_KEY, JSON.stringify(stats));
    } catch (_) {}
  }

  function getEffectiveStreak(stats) {
    if (!stats.lastDailyDate) return 0;
    const today = getTodayKey();
    const yesterday = getYesterdayKey();
    if (stats.lastDailyDate === today || stats.lastDailyDate === yesterday) {
      return stats.dailyStreak;
    }
    return 0;
  }

  function loadDailyStore() {
    try {
      const raw = localStorage.getItem(STORAGE_DAILY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.byDate && typeof parsed.byDate === "object") {
          return parsed.byDate;
        }
        // Legacy single-date migration
        if (parsed && parsed.date && parsed.modes && typeof parsed.modes === "object") {
          return { [parsed.date]: parsed.modes };
        }
      }
    } catch (_) {}
    return {};
  }

  function loadDailyCache(dateKey = getTodayKey()) {
    const byDate = loadDailyStore();
    return byDate[dateKey] && typeof byDate[dateKey] === "object" ? byDate[dateKey] : {};
  }

  function saveDailyModeState(dateKey, cacheKey, data) {
    try {
      const byDate = loadDailyStore();
      if (!byDate[dateKey] || typeof byDate[dateKey] !== "object") {
        byDate[dateKey] = {};
      }
      byDate[dateKey][cacheKey] = data;

      // Prune to at most the 3 newest date keys, always keeping dateKey & today
      const todayKey = getTodayKey();
      const sortedKeys = Object.keys(byDate).sort().reverse();
      const keep = new Set(sortedKeys.slice(0, 3));
      keep.add(dateKey);
      keep.add(todayKey);
      const pruned = {};
      for (const k of Object.keys(byDate)) {
        if (keep.has(k)) pruned[k] = byDate[k];
      }

      localStorage.setItem(STORAGE_DAILY_KEY, JSON.stringify({ byDate: pruned }));
    } catch (_) {}
  }

  // --- App State ---
  let state = {
    boardMode: "daily", // daily | survivor | practice
    ruleMode: "classic", // classic | flash | deduction
    chaos: false, // freeform path (Practice + Peek only)
    rows: 5,
    cols: 12,
    path: [],
    currentCol: 0,
    bestCol: 0,
    attempts: 1,
    mistakes: 0,
    slips: 0, // memory errors: step < bestCol OR repeating a known-wrong tile (or any miss in Peek)
    colMisses: [],
    colSlips: [],
    triedWrong: {}, // { [step]: number[] } wrong tiles already tried per step
    eliminated: {}, // for deduction mode: { "r,c": true }
    peeked: false,
    completed: false,
    locked: false,
    peeking: false,
    elapsedSec: 0,
    started: false,
    practiceSeed: 0,
    dailyDate: null,
  };

  let gameToken = 0;
  let timerInterval = null;
  let peekInterval = null;
  let peekSession = null;
  let toastTimeout = null;
  let toastProtected = false;
  let pendingTimeouts = [];
  let activeModal = null;
  let lastFocusedEl = null;
  let lastTileInputWasKeyboard = false;
  let seenBlindStep1Tip = false;
  try {
    seenBlindStep1Tip = localStorage.getItem(STORAGE_SEEN_BLIND_STEP1_KEY) === "1";
  } catch (_) {}

  // --- DOM Elements ---
  const el = {
    appShell: document.getElementById("appShell"),
    topbar: document.querySelector(".topbar"),
    puzzleBadge: document.getElementById("puzzleBadge"),
    mobileModeChip: document.getElementById("mobileModeChip"),
    mobileChipText: document.getElementById("mobileChipText"),
    boardModeGroup: document.getElementById("boardModeGroup"),
    ruleModeGroup: document.getElementById("ruleModeGroup"),
    ruleDesc: document.getElementById("ruleDesc"),
    hud: document.getElementById("hud"),
    hudRunsItem: document.getElementById("hudRunsItem"),
    hudStep: document.getElementById("hudStep"),
    hudBest: document.getElementById("hudBest"),
    hudAttempts: document.getElementById("hudAttempts"),
    hudMissLabel: document.getElementById("hudMissLabel"),
    hudMistakes: document.getElementById("hudMistakes"),
    hudTime: document.getElementById("hudTime"),
    peekBarWrap: document.getElementById("peekBarWrap"),
    peekStatus: document.getElementById("peekStatus"),
    peekLabel: document.querySelector(".peek-label"),
    peekSeconds: document.getElementById("peekSeconds"),
    peekFill: document.getElementById("peekFill"),
    toast: document.getElementById("toast"),
    boardScroll: document.getElementById("boardScroll"),
    boardWrap: document.getElementById("boardWrap"),
    rowHints: document.getElementById("rowHints"),
    grid: document.getElementById("grid"),
    colLabels: document.getElementById("colLabels"),
    maxKeyHint: document.getElementById("maxKeyHint"),
    helpMaxKey: document.getElementById("helpMaxKey"),
    enterPracticeBtn: document.getElementById("enterPracticeBtn"),
    enterChaosBtn: document.getElementById("enterChaosBtn"),
    exitPracticeBtn: document.getElementById("exitPracticeBtn"),
    practiceSizeSelect: document.getElementById("practiceSizeSelect"),
    newBoardBtn: document.getElementById("newBoardBtn"),
    newDailyInlineBtn: document.getElementById("newDailyInlineBtn"),
    shareInlineBtn: document.getElementById("shareInlineBtn"),
    helpBtn: document.getElementById("helpBtn"),
    themeModeBtn: document.getElementById("themeModeBtn"),
    statsBtn: document.getElementById("statsBtn"),
    desktopPaletteGroup: document.getElementById("desktopPaletteGroup"),
    sheetPaletteGroup: document.getElementById("sheetPaletteGroup"),
    modeSheet: document.getElementById("modeSheet"),
    sheetPracticeWarn: document.getElementById("sheetPracticeWarn"),
    sheetBoardGroup: document.getElementById("sheetBoardGroup"),
    sheetFreePlayBtns: document.getElementById("sheetFreePlayBtns"),
    sheetEnterPracticeBtn: document.getElementById("sheetEnterPracticeBtn"),
    sheetEnterChaosBtn: document.getElementById("sheetEnterChaosBtn"),
    sheetPracticeControls: document.getElementById("sheetPracticeControls"),
    sheetPracticeSize: document.getElementById("sheetPracticeSize"),
    sheetNewBoardBtn: document.getElementById("sheetNewBoardBtn"),
    sheetRuleGroup: document.getElementById("sheetRuleGroup"),
    sheetRuleDesc: document.getElementById("sheetRuleDesc"),
    sheetBest: document.getElementById("sheetBest"),
    sheetRunsBox: document.getElementById("sheetRunsBox"),
    sheetRuns: document.getElementById("sheetRuns"),
    helpModal: document.getElementById("helpModal"),
    statsModal: document.getElementById("statsModal"),
    winBanner: document.getElementById("winBanner"),
    winMeaning: document.getElementById("winMeaning"),
    winSummary: document.getElementById("winSummary"),
    winTodayProgress: document.getElementById("winTodayProgress"),
    playNewDailyBtn: document.getElementById("playNewDailyBtn"),
    statsModeScope: document.getElementById("statsModeScope"),
    statPlayed: document.getElementById("statPlayed"),
    statStreak: document.getElementById("statStreak"),
    statMaxStreak: document.getElementById("statMaxStreak"),
    statBestAttempts: document.getElementById("statBestAttempts"),
    statBestLabel: document.getElementById("statBestLabel"),
    shareSection: document.getElementById("shareSection"),
    sharePreview: document.getElementById("sharePreview"),
    copyShareBtn: document.getElementById("copyShareBtn"),
  };

  // --- Utilities ---
  function formatTime(totalSec) {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function showToast(msg, duration = 1700, { protect = false, force = false } = {}) {
    if (!force && !protect && toastProtected) return;
    clearTimeout(toastTimeout);
    toastProtected = Boolean(protect);
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    toastTimeout = setTimeout(() => {
      el.toast.classList.remove("show");
      toastProtected = false;
    }, duration);
  }

  function scheduleTimeout(fn, ms) {
    const token = gameToken;
    const id = setTimeout(() => {
      pendingTimeouts = pendingTimeouts.filter((t) => t !== id);
      if (token !== gameToken) return;
      fn();
    }, ms);
    pendingTimeouts.push(id);
    return id;
  }

  function stopTimers() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    if (peekInterval) {
      clearInterval(peekInterval);
      peekInterval = null;
    }
    peekSession = null;
    pendingTimeouts.forEach((id) => clearTimeout(id));
    pendingTimeouts = [];
  }

  function syncMobileChromeVars() {
    if (!isMobilePortrait() || !el.appShell) {
      if (el.appShell) {
        el.appShell.style.removeProperty("--topbar-h");
        el.appShell.style.removeProperty("--hud-bottom");
        el.appShell.style.removeProperty("--offer-h");
      }
      return;
    }
    if (el.appShell.classList.contains("is-mobile-peeking")) return;
    const topbarH = el.topbar ? Math.ceil(el.topbar.getBoundingClientRect().height) : 48;
    const hudH = el.hud ? Math.ceil(el.hud.getBoundingClientRect().height) : 48;
    const offerBtn = el.newDailyInlineBtn;
    const offerH =
      offerBtn && !offerBtn.classList.contains("hidden")
        ? Math.max(44, Math.ceil(offerBtn.getBoundingClientRect().height))
        : 44;
    el.appShell.style.setProperty("--topbar-h", `${topbarH}px`);
    el.appShell.style.setProperty("--hud-bottom", `${topbarH + hudH}px`);
    el.appShell.style.setProperty("--offer-h", `${offerH}px`);
  }

  function clearPeekFit() {
    el.appShell.classList.remove("is-mobile-peeking");
    el.boardWrap.classList.remove("is-peeking");
    el.boardWrap.style.removeProperty("--tile-size");
    el.boardWrap.style.removeProperty("--tile-gap");
    el.boardWrap.style.removeProperty("--v-tile-h");
    el.boardWrap.style.removeProperty("--v-gap");
  }

  function applyPeekFit() {
    if (isMobilePortrait()) {
      el.appShell.classList.add("is-mobile-peeking");
      el.boardWrap.style.removeProperty("--tile-size");
      el.boardWrap.style.removeProperty("--tile-gap");

      const availHeight = window.innerHeight - 60; // peek bar + vertical padding
      const gap = state.cols >= 16 ? 3 : 4;
      const fitH = Math.floor((availHeight - gap * (state.cols - 1)) / state.cols);
      if (fitH < 44) {
        const clamped = Math.max(18, fitH);
        el.boardWrap.style.setProperty("--v-tile-h", `${clamped}px`);
        el.boardWrap.style.setProperty("--v-gap", `${gap}px`);
        el.boardWrap.classList.add("is-peeking");
      } else {
        el.boardWrap.style.removeProperty("--v-tile-h");
        el.boardWrap.style.removeProperty("--v-gap");
        el.boardWrap.classList.remove("is-peeking");
      }
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }

    el.appShell.classList.remove("is-mobile-peeking");
    el.boardWrap.style.removeProperty("--v-tile-h");
    el.boardWrap.style.removeProperty("--v-gap");

    const availWidth = el.boardScroll.clientWidth - 36;
    const gap = state.cols >= 16 ? 2 : 3;
    const normalMax = state.cols >= 16 ? 44 : 48;
    const fitSize = Math.floor((availWidth - gap * (state.cols - 1)) / state.cols);
    if (fitSize < normalMax) {
      const clamped = Math.max(12, fitSize);
      el.boardWrap.style.setProperty("--tile-size", `${clamped}px`);
      el.boardWrap.style.setProperty("--tile-gap", `${gap}px`);
      el.boardWrap.classList.add("is-peeking");
    } else {
      el.boardWrap.style.removeProperty("--tile-size");
      el.boardWrap.style.removeProperty("--tile-gap");
      el.boardWrap.classList.remove("is-peeking");
    }
  }

  function scrollToMobileBottom(instant = false) {
    if (!isMobilePortrait()) return;
    requestAnimationFrame(() => {
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: instant || prefersReducedMotion() ? "auto" : "smooth",
      });
    });
  }

  function pauseTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function resumeTimer() {
    if (state.started && !state.completed && !state.peeking && !activeModal) {
      startTimer();
    }
  }

  function startTimer() {
    if (timerInterval || state.completed || activeModal) return;
    state.started = true;
    const token = gameToken;
    timerInterval = setInterval(() => {
      if (token !== gameToken) return;
      if (!state.completed && !state.peeking && !activeModal) {
        state.elapsedSec += 1;
        el.hudTime.textContent = formatTime(state.elapsedSec);
        persistIfSeeded();
        syncNewDailyOffer();
      }
    }, 1000);
  }

  function getCacheKey() {
    return `${state.boardMode}:${state.ruleMode}`;
  }

  function isChaosActive() {
    return state.boardMode === "practice" && state.ruleMode === "flash" && state.chaos;
  }

  function getStatsModeKey() {
    if (state.boardMode === "practice") {
      const suffix = isChaosActive() ? ":chaos" : "";
      return `practice:${state.rows}x${state.cols}:${state.ruleMode}${suffix}`;
    }
    return `${state.boardMode}:${state.ruleMode}`;
  }

  function isRunTouched(data) {
    return Boolean(
      data &&
        (data.currentCol > 0 ||
          data.bestCol > 0 ||
          data.mistakes > 0 ||
          data.attempts > 1 ||
          data.peeked ||
          data.elapsedSec > 0)
    );
  }

  function isUnfinishedTouchedRun(data) {
    return Boolean(data && !data.completed && isRunTouched(data));
  }

  const pinnedDateByMode = {};
  const deferredStaleByMode = {};

  function findUnfinishedPreviousDate(cacheKey) {
    const todayKey = getTodayKey();
    const byDate = loadDailyStore();
    const olderDates = Object.keys(byDate)
      .filter((d) => d < todayKey)
      .sort()
      .reverse();
    for (const d of olderDates) {
      if (byDate[d] && isUnfinishedTouchedRun(byDate[d][cacheKey])) {
        return d;
      }
    }
    return null;
  }

  function getResumablePreviousDate(cacheKey) {
    const todayKey = getTodayKey();
    const deferred = deferredStaleByMode[cacheKey];
    if (deferred && deferred < todayKey) {
      const cached = loadDailyCache(deferred)[cacheKey];
      if (isUnfinishedTouchedRun(cached)) return deferred;
      delete deferredStaleByMode[cacheKey];
    }
    return findUnfinishedPreviousDate(cacheKey);
  }

  function isSeededDaily() {
    return state.boardMode === "daily" || state.boardMode === "survivor";
  }

  function isStaleDailyBoard() {
    return isSeededDaily() && Boolean(state.dailyDate) && state.dailyDate !== getTodayKey();
  }

  function isUntouchedStaleBoard() {
    return (
      isStaleDailyBoard() &&
      !state.completed &&
      !state.peeking &&
      !isRunTouched(state)
    );
  }

  let lastStaleNotifiedKey = null;

  function setBtnTextIfChanged(btn, text) {
    if (btn && btn.textContent !== text) {
      btn.textContent = text;
    }
  }

  function syncNewDailyOffer() {
    if (!isSeededDaily()) {
      if (el.newDailyInlineBtn) el.newDailyInlineBtn.classList.add("hidden");
      if (el.playNewDailyBtn) el.playNewDailyBtn.classList.add("hidden");
      syncMobileChromeVars();
      return;
    }

    const todayKey = getTodayKey();
    const todayNum = getPuzzleNumberForDate(todayKey);
    const cacheKey = getCacheKey();

    if (isStaleDailyBoard()) {
      const inlineText = `Today's #${todayNum} →`;
      const modalText = `Play today's #${todayNum} →`;
      if (el.newDailyInlineBtn) {
        el.newDailyInlineBtn.classList.remove("hidden");
        setBtnTextIfChanged(el.newDailyInlineBtn, inlineText);
      }
      if (el.playNewDailyBtn) {
        el.playNewDailyBtn.classList.remove("hidden");
        setBtnTextIfChanged(el.playNewDailyBtn, modalText);
      }

      const modeLabel = BOARD_PRESETS[state.boardMode].label;
      const notifyKey = `${state.boardMode}:${state.dailyDate}:${todayKey}:${state.completed ? "done" : "open"}`;
      if (lastStaleNotifiedKey !== notifyKey) {
        if (!state.completed && isRunTouched(state)) {
          lastStaleNotifiedKey = notifyKey;
          const boardNum = getPuzzleNumberForDate(state.dailyDate);
          showToast(`Finishing ${modeLabel} #${boardNum} — today's #${todayNum} is ready.`, 2800);
        } else if (state.completed) {
          lastStaleNotifiedKey = notifyKey;
          showToast(`Today's ${modeLabel} #${todayNum} is ready.`, 2800);
        }
      }
      syncMobileChromeVars();
      return;
    }

    const resumeDate = getResumablePreviousDate(cacheKey);
    if (resumeDate) {
      const resumeNum = getPuzzleNumberForDate(resumeDate);
      const resumeText = `Finish #${resumeNum}`;
      if (el.newDailyInlineBtn) {
        el.newDailyInlineBtn.classList.remove("hidden");
        setBtnTextIfChanged(el.newDailyInlineBtn, resumeText);
      }
      if (el.playNewDailyBtn) {
        el.playNewDailyBtn.classList.remove("hidden");
        setBtnTextIfChanged(el.playNewDailyBtn, resumeText);
      }
    } else {
      if (el.newDailyInlineBtn) el.newDailyInlineBtn.classList.add("hidden");
      if (el.playNewDailyBtn) el.playNewDailyBtn.classList.add("hidden");
    }
    syncMobileChromeVars();
  }

  function handleDailyOfferClick(fromModal = false) {
    if (fromModal) closeModal(el.statsModal);
    if (!isSeededDaily()) return;
    const cacheKey = getCacheKey();
    const todayKey = getTodayKey();

    if (isStaleDailyBoard()) {
      if (!state.completed && isRunTouched(state)) {
        deferredStaleByMode[cacheKey] = state.dailyDate;
      } else {
        delete deferredStaleByMode[cacheKey];
      }
      delete pinnedDateByMode[cacheKey];
      initGame(false, { forceDate: todayKey });
      return;
    }

    const resumeDate = getResumablePreviousDate(cacheKey);
    if (resumeDate) {
      pinnedDateByMode[cacheKey] = resumeDate;
      delete deferredStaleByMode[cacheKey];
      initGame(false, { forceDate: resumeDate });
    }
  }

  function checkMidnightRollover() {
    if (isUntouchedStaleBoard()) {
      initGame(false, { forceDate: getTodayKey() });
      return true;
    }
    syncNewDailyOffer();
    return false;
  }

  function isRowReachable(row, col) {
    if (col === 0 || isChaosActive()) return true;
    const prevRow = state.path[col - 1];
    return Math.abs(row - prevRow) <= 1;
  }

  function persistIfSeeded() {
    if (!isSeededDaily() || !state.dailyDate) return;
    const cacheKey = getCacheKey();
    if (!state.completed && isRunTouched(state)) {
      pinnedDateByMode[cacheKey] = state.dailyDate;
      if (deferredStaleByMode[cacheKey] === state.dailyDate) {
        delete deferredStaleByMode[cacheKey];
      }
    } else if (state.completed) {
      if (pinnedDateByMode[cacheKey] === state.dailyDate) {
        delete pinnedDateByMode[cacheKey];
      }
      if (deferredStaleByMode[cacheKey] === state.dailyDate) {
        delete deferredStaleByMode[cacheKey];
      }
    }
    saveDailyModeState(state.dailyDate, cacheKey, {
      currentCol: state.currentCol,
      bestCol: state.bestCol,
      attempts: state.attempts,
      mistakes: state.mistakes,
      slips: state.slips,
      colMisses: state.colMisses,
      colSlips: state.colSlips,
      triedWrong: state.triedWrong,
      eliminated: state.eliminated,
      peeked: state.peeked,
      completed: state.completed,
      elapsedSec: state.elapsedSec,
    });
  }

  function getDailyClearedCount(dateKey = state.dailyDate || getTodayKey()) {
    const cache = loadDailyCache(dateKey);
    return DAILY_MODE_KEYS.reduce((acc, key) => acc + (cache[key] && cache[key].completed ? 1 : 0), 0);
  }

  function syncModeButtons() {
    const isPractice = state.boardMode === "practice";

    [el.boardModeGroup, el.sheetBoardGroup].forEach((group) => {
      group.classList.toggle("is-dimmed", isPractice);
      group.querySelectorAll(".seg-btn").forEach((b) => {
        const isAct = b.dataset.board === state.boardMode;
        b.classList.toggle("active", isAct);
        b.setAttribute("aria-pressed", String(isAct));
      });
    });

    const isChaos = isChaosActive();
    [el.ruleModeGroup, el.sheetRuleGroup].forEach((group) => {
      group.classList.toggle("is-dimmed", isChaos);
      group.querySelectorAll(".seg-btn").forEach((b) => {
        const isAct = !isChaos && b.dataset.rule === state.ruleMode;
        b.classList.toggle("active", isAct);
        b.setAttribute("aria-pressed", String(isAct));
      });
    });

    if (isChaosActive()) {
      el.mobileChipText.textContent = "Chaos · Peek";
    } else {
      el.mobileChipText.textContent = `${BOARD_PRESETS[state.boardMode].label} · ${RULE_LABELS[state.ruleMode]}`;
    }
    el.ruleDesc.textContent = isChaosActive()
      ? "See the whole path once, then replay from memory. Any tile can be next."
      : RULE_DESCRIPTIONS[state.ruleMode];
    el.sheetRuleDesc.textContent = el.ruleDesc.textContent;
  }

  // --- Board Initialization ---
  function initGame(forceNewPractice = false, options = {}) {
    gameToken += 1;
    stopTimers();
    clearPeekFit();
    syncMobileChromeVars();
    el.peekBarWrap.classList.add("hidden");

    let rows, cols;
    if (state.boardMode === "practice") {
      const [r, c] = el.practiceSizeSelect.value.split("x").map(Number);
      rows = r;
      cols = c;
    } else {
      rows = BOARD_PRESETS[state.boardMode].rows;
      cols = BOARD_PRESETS[state.boardMode].cols;
    }

    state.rows = rows;
    state.cols = cols;
    state.locked = false;
    state.peeking = false;
    state.started = false;

    if (isSeededDaily()) {
      const cacheKey = getCacheKey();
      const todayKey = getTodayKey();
      let dateKey;
      if (options && options.forceDate) {
        dateKey = options.forceDate;
      } else {
        const pinned = pinnedDateByMode[cacheKey];
        if (pinned && pinned !== todayKey && isUnfinishedTouchedRun(loadDailyCache(pinned)[cacheKey])) {
          dateKey = pinned;
        } else {
          if (pinned && pinned !== todayKey) delete pinnedDateByMode[cacheKey];
          dateKey = todayKey;
        }
      }

      state.dailyDate = dateKey;
      const puzzleNum = getPuzzleNumberForDate(dateKey);
      const seedStr = `stepdle-v2:${dateKey}:${state.boardMode}:${state.ruleMode}`;
      state.path = generatePath(rows, cols, seedStr);

      const cached = loadDailyCache(dateKey)[cacheKey];
      if (cached && Array.isArray(cached.colMisses) && cached.colMisses.length === cols) {
        state.currentCol = cached.currentCol;
        state.bestCol = cached.bestCol;
        state.attempts = cached.attempts;
        state.mistakes = cached.mistakes;
        state.slips = cached.slips || 0;
        state.colMisses = cached.colMisses;
        state.colSlips =
          Array.isArray(cached.colSlips) && cached.colSlips.length === cols
            ? cached.colSlips
            : new Array(cols).fill(0);
        state.triedWrong = cached.triedWrong || {};
        state.eliminated = cached.eliminated || {};
        state.peeked = Boolean(cached.peeked);
        state.completed = Boolean(cached.completed);
        state.elapsedSec = cached.elapsedSec || 0;
        if (isUnfinishedTouchedRun(cached)) {
          pinnedDateByMode[cacheKey] = dateKey;
        }
      } else {
        resetRunCounters(cols);
      }

      el.puzzleBadge.textContent =
        state.boardMode === "daily"
          ? `Daily #${puzzleNum}`
          : `Survivor #${puzzleNum}`;
    } else {
      state.dailyDate = null;
      if (forceNewPractice || state.path.length !== cols) {
        state.practiceSeed = Date.now() + Math.floor(Math.random() * 1e6);
        state.path = generatePath(rows, cols, null, isChaosActive());
      }
      resetRunCounters(cols);
      el.puzzleBadge.textContent = isChaosActive()
        ? `Chaos ${rows}×${cols}`
        : `Practice ${rows}×${cols}`;
    }

    const isPractice = state.boardMode === "practice";
    const isChaos = isChaosActive();
    el.enterPracticeBtn.classList.toggle("hidden", isPractice && !isChaos);
    el.enterChaosBtn.classList.toggle("hidden", isChaos);
    el.exitPracticeBtn.classList.toggle("hidden", !isPractice);
    el.practiceSizeSelect.classList.toggle("hidden", !isPractice);
    el.newBoardBtn.classList.toggle("hidden", !isPractice);
    el.maxKeyHint.textContent = String(rows);
    el.helpMaxKey.textContent = String(rows);
    el.boardWrap.classList.toggle("compact", cols >= 16);

    syncModeButtons();
    buildBoardDOM();
    updateHUD();
    updateTileStates();
    el.shareInlineBtn.classList.toggle("hidden", !state.completed);
    syncNewDailyOffer();

    // Trigger Flash Peek once per board (persisted so reload cannot replay it)
    if (state.ruleMode === "flash" && !state.completed) {
      if (!state.peeked) {
        runFlashPeek();
      } else {
        if (state.currentCol === 0) scrollToMobileBottom(true);
        showToast("Already peeked today's path — play from memory.", 2200);
      }
    } else if (state.currentCol === 0 && !state.completed) {
      scrollToMobileBottom(true);
    }
  }

  function resetRunCounters(cols) {
    state.currentCol = 0;
    state.bestCol = 0;
    state.attempts = 1;
    state.mistakes = 0;
    state.slips = 0;
    state.colMisses = new Array(cols).fill(0);
    state.colSlips = new Array(cols).fill(0);
    state.triedWrong = {};
    state.eliminated = {};
    state.peeked = false;
    state.completed = false;
    state.elapsedSec = 0;
  }

  function showPeekPathTiles() {
    for (let c = 0; c < state.cols; c++) {
      const r = state.path[c];
      const tile = getTileEl(r, c);
      if (tile) {
        tile.classList.add("is-peek");
        tile.textContent = "✓";
        tile.setAttribute("aria-label", `Step ${c + 1}, Tile ${r + 1}, safe`);
      }
    }
  }

  function hidePeekPathTiles() {
    el.grid.querySelectorAll(".tile").forEach((tile) => {
      tile.classList.remove("is-peek");
      tile.textContent = "";
      const r = Number(tile.dataset.row);
      const c = Number(tile.dataset.col);
      tile.setAttribute("aria-label", `Step ${c + 1}, Tile ${r + 1}, hidden`);
    });
  }

  function renderPeekBar() {
    if (!peekSession) return;
    if (peekSession.phase === "ready") {
      const pct = (peekSession.remainingMs / peekSession.readyTotalMs) * 100;
      el.peekFill.style.width = `${pct}%`;
      if (el.peekSeconds) {
        el.peekSeconds.textContent = String(Math.ceil(peekSession.remainingMs / 1000));
      }
    } else {
      const pct = (peekSession.remainingMs / peekSession.revealTotalMs) * 100;
      el.peekFill.style.width = `${pct}%`;
      if (el.peekSeconds) {
        el.peekSeconds.textContent = `${(peekSession.remainingMs / 1000).toFixed(1)}s`;
      }
    }
  }

  function finishPeek() {
    if (peekInterval) {
      clearInterval(peekInterval);
      peekInterval = null;
    }
    peekSession = null;
    state.peeking = false;
    state.locked = false;
    clearPeekFit();
    syncMobileChromeVars();
    el.peekBarWrap.classList.add("hidden");
    updateTileStates();
    if (
      !activeModal &&
      (document.activeElement === document.body || el.grid.contains(document.activeElement))
    ) {
      focusFirstActiveTile();
    }
    scrollToMobileBottom(true);
    if (el.peekStatus) {
      el.peekStatus.textContent = "Peek ended. Play from memory.";
    }
    showToast("Go! From memory now.");
  }

  function enterPeekReveal() {
    if (!peekSession || peekSession.token !== gameToken) return;
    state.peeked = true;
    persistIfSeeded();

    peekSession.phase = "reveal";
    peekSession.remainingMs = peekSession.revealTotalMs;
    peekSession.lastTickTs = performance.now();

    el.peekLabel.classList.remove("is-ready");
    el.peekFill.classList.remove("is-ready");
    el.peekLabel.innerHTML = 'Memorize the path… <span id="peekSeconds"></span>';
    el.peekSeconds = document.getElementById("peekSeconds");

    if (peekSession.paused) {
      hidePeekPathTiles();
    } else {
      showPeekPathTiles();
    }
    renderPeekBar();
  }

  function startPeekTick() {
    if (peekInterval) {
      clearInterval(peekInterval);
      peekInterval = null;
    }
    if (!peekSession || peekSession.paused) return;
    peekSession.lastTickTs = performance.now();
    const token = peekSession.token;
    peekInterval = setInterval(() => {
      if (!peekSession || token !== gameToken || peekSession.paused) {
        clearInterval(peekInterval);
        peekInterval = null;
        return;
      }
      const now = performance.now();
      peekSession.remainingMs = Math.max(
        0,
        peekSession.remainingMs - Math.max(0, now - peekSession.lastTickTs)
      );
      peekSession.lastTickTs = now;
      renderPeekBar();

      if (peekSession.remainingMs <= 0) {
        if (peekSession.phase === "ready") {
          enterPeekReveal();
        } else {
          finishPeek();
        }
      }
    }, 50);
  }

  function pausePeek() {
    if (!peekSession || peekSession.paused) return;
    const now = performance.now();
    peekSession.remainingMs = Math.max(
      0,
      peekSession.remainingMs - Math.max(0, now - peekSession.lastTickTs)
    );
    peekSession.paused = true;
    if (peekInterval) {
      clearInterval(peekInterval);
      peekInterval = null;
    }
    if (peekSession.phase === "reveal") {
      hidePeekPathTiles();
    }
  }

  function resumePeek() {
    if (!peekSession || !peekSession.paused || activeModal) return;
    peekSession.paused = false;
    if (peekSession.phase === "reveal") {
      showPeekPathTiles();
    }
    renderPeekBar();
    startPeekTick();
  }

  function runFlashPeek() {
    state.peeking = true;
    state.locked = true;

    applyPeekFit();
    el.boardScroll.scrollLeft = 0;

    const token = gameToken;
    const readyMs = 2000;
    const totalMs = Math.max(2500, state.cols * 200);
    const readyTitle = isChaosActive() ? "Chaos — get ready…" : "Peek — get ready…";

    peekSession = {
      token,
      phase: "ready",
      readyTotalMs: readyMs,
      revealTotalMs: totalMs,
      remainingMs: readyMs,
      lastTickTs: performance.now(),
      paused: Boolean(activeModal),
    };

    el.peekBarWrap.classList.remove("hidden");
    el.peekLabel.classList.add("is-ready");
    el.peekFill.classList.add("is-ready");
    el.peekLabel.innerHTML = `${readyTitle} <span id="peekSeconds">2</span>`;
    el.peekSeconds = document.getElementById("peekSeconds");
    if (el.peekStatus) {
      el.peekStatus.textContent = isChaosActive()
        ? "Chaos Peek started. Get ready."
        : "Peek started. Get ready.";
    }
    renderPeekBar();

    if (!peekSession.paused) {
      startPeekTick();
    }
  }

  // --- DOM Construction (DOM order stays Step 1 -> Step N) ---
  function buildBoardDOM() {
    el.grid.innerHTML = "";
    el.rowHints.innerHTML = "";
    el.colLabels.innerHTML = "";

    el.grid.style.setProperty("--steps", String(state.cols));
    el.grid.style.setProperty("--lanes", String(state.rows));
    el.colLabels.style.setProperty("--steps", String(state.cols));

    for (let r = 0; r < state.rows; r++) {
      const hint = document.createElement("div");
      hint.className = "row-hint";
      hint.textContent = String(r + 1);
      el.rowHints.appendChild(hint);
    }

    // Step-major DOM order so screen readers start at Step 1 and progress upward
    for (let c = 0; c < state.cols; c++) {
      for (let r = 0; r < state.rows; r++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tile";
        btn.dataset.row = String(r);
        btn.dataset.col = String(c);
        btn.style.setProperty("--step", String(c + 1));
        btn.style.setProperty("--lane", String(r + 1));
        btn.addEventListener("click", () => handleTilePick(r, c));
        el.grid.appendChild(btn);
      }
    }

    for (let c = 0; c < state.cols; c++) {
      const lbl = document.createElement("div");
      lbl.className = "col-label";
      lbl.dataset.col = String(c);
      lbl.style.setProperty("--step", String(c + 1));
      lbl.textContent = String(c + 1);
      el.colLabels.appendChild(lbl);
    }
  }

  function getTileEl(row, col) {
    return el.grid.querySelector(`.tile[data-row="${row}"][data-col="${col}"]`);
  }

  function updateHUD(overrideCol = null) {
    const isDeduction = state.ruleMode === "deduction";
    el.hudRunsItem.classList.toggle("hidden", isDeduction);
    el.hud.classList.toggle("no-runs", isDeduction);

    const activeCol = overrideCol !== null ? overrideCol : state.currentCol;
    const displayStep = state.completed ? state.cols : activeCol + 1;
    el.hudStep.textContent = `${displayStep} / ${state.cols}`;
    el.hudBest.textContent = `${state.bestCol} / ${state.cols}`;
    el.hudAttempts.textContent = String(state.attempts);

    if (isDeduction) {
      el.hudMissLabel.textContent = "Misses";
      el.hudMistakes.textContent = String(state.mistakes);
    } else {
      el.hudMissLabel.textContent = "Slips";
      el.hudMistakes.textContent = String(state.slips);
    }

    el.hudTime.textContent = formatTime(state.elapsedSec);
  }

  function updateTileStates() {
    const tiles = el.grid.querySelectorAll(".tile");
    tiles.forEach((tile) => {
      const r = Number(tile.dataset.row);
      const c = Number(tile.dataset.col);

      tile.classList.remove(
        "is-active",
        "is-future",
        "is-unreachable",
        "is-safe",
        "is-wrong",
        "is-peek",
        "is-eliminated"
      );
      tile.textContent = "";

      let stateLabel = "hidden";
      let interactive = false;

      if (c < state.currentCol || state.completed) {
        if (state.path[c] === r) {
          tile.classList.add("is-safe");
          tile.textContent = "✓";
          stateLabel = "safe";
        } else {
          stateLabel = "passed";
        }
      } else if (c === state.currentCol && !state.completed) {
        if (!isRowReachable(r, c)) {
          tile.classList.add("is-unreachable");
          stateLabel = "unreachable";
        } else if (state.ruleMode === "deduction" && state.eliminated[`${r},${c}`]) {
          tile.classList.add("is-eliminated");
          tile.textContent = "✕";
          stateLabel = "wrong";
        } else {
          tile.classList.add("is-active");
          stateLabel = "active";
          interactive = !state.peeking;
        }
      } else {
        tile.classList.add("is-future");
        stateLabel = "upcoming";
      }

      tile.disabled = !interactive;
      tile.setAttribute("aria-label", `Step ${c + 1}, Tile ${r + 1}, ${stateLabel}`);
    });

    const labels = el.colLabels.querySelectorAll(".col-label");
    labels.forEach((lbl) => {
      const c = Number(lbl.dataset.col);
      lbl.classList.remove("active-col", "cleared-col", "best-col");
      if (state.completed || c < state.currentCol) {
        lbl.classList.add("cleared-col");
      } else if (c === state.currentCol) {
        lbl.classList.add("active-col");
      }
      if (state.bestCol > 0 && c === state.bestCol - 1 && !state.completed) {
        lbl.classList.add("best-col");
      }
    });

    if (!state.completed && !state.peeking) {
      const activeLbl = el.colLabels.querySelector(`.col-label[data-col="${state.currentCol}"]`);
      if (activeLbl) {
        activeLbl.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "nearest",
          inline: "center",
        });
      }
    }
  }

  // --- Gameplay ---
  function handleTilePick(row, col) {
    const shouldMoveFocus = lastTileInputWasKeyboard;
    lastTileInputWasKeyboard = false;
    if (state.locked || state.completed || state.peeking) return;
    if (isUntouchedStaleBoard()) {
      initGame(false, { forceDate: getTodayKey() });
      if (state.locked || state.completed || state.peeking) return;
    }
    if (col !== state.currentCol) return;
    if (!isRowReachable(row, col)) return;
    if (state.ruleMode === "deduction" && state.eliminated[`${row},${col}`]) return;

    if (!state.started) startTimer();

    const isCorrect = state.path[col] === row;
    const tile = getTileEl(row, col);

    if (isCorrect) {
      state.currentCol += 1;
      if (state.currentCol > state.bestCol) {
        state.bestCol = state.currentCol;
      }

      if (state.currentCol >= state.cols) {
        handleWin();
        window.TiptoeSound.win();
      } else {
        window.TiptoeSound.step(col, state.cols);
        updateHUD();
        updateTileStates();
        if (shouldMoveFocus) focusActiveStepTile(row);
        persistIfSeeded();
      }
      return;
    }

    // Wrong tile
    const triedInCol = state.triedWrong[col] || [];
    const alreadyTriedWrong = triedInCol.includes(row);
    const isMemorySlip =
      state.ruleMode === "flash" || col < state.bestCol || alreadyTriedWrong;

    state.mistakes += 1;
    if (isMemorySlip) {
      state.slips += 1;
      state.colSlips[col] += 1;
      window.TiptoeSound.slip();
    } else {
      window.TiptoeSound.miss();
    }
    state.colMisses[col] += 1;
    if (!alreadyTriedWrong) {
      state.triedWrong[col] = [...triedInCol, row];
    }

    if (state.ruleMode === "deduction") {
      state.eliminated[`${row},${col}`] = true;
      if (tile) {
        tile.classList.add("is-wrong");
        tile.textContent = "✕";
      }
      updateHUD();
      persistIfSeeded();
      scheduleTimeout(() => {
        updateTileStates();
        if (shouldMoveFocus) focusActiveStepTile(row);
      }, 260);
      return;
    }

    // Classic & Flash Peek: commit miss + reset immediately before animation
    const failedCol = state.currentCol;
    state.currentCol = 0;
    state.attempts += 1;
    state.locked = true;
    persistIfSeeded();

    if (tile) {
      tile.classList.remove("is-active");
      tile.classList.add("is-wrong");
      tile.textContent = "✕";
    }
    updateHUD(failedCol);

    const resetMsg =
      col === 0 && !isMemorySlip
        ? "Wrong tile. Try Step 1 again."
        : col === 0 && isMemorySlip
        ? "Slip at Step 1. Try Step 1 again."
        : col < state.bestCol || state.ruleMode === "flash"
        ? `Slip at Step ${col + 1}. Back to Step 1.`
        : alreadyTriedWrong
        ? `Repeated wrong tile at Step ${col + 1}. Back to Step 1.`
        : `Wrong tile at Step ${col + 1}. Back to Step 1.`;
    let toastMsg = resetMsg;
    let toastDuration = 1400;
    let isBlindTip = false;
    if (state.ruleMode === "classic" && col === 0 && !isMemorySlip && !seenBlindStep1Tip) {
      seenBlindStep1Tip = true;
      try {
        localStorage.setItem(STORAGE_SEEN_BLIND_STEP1_KEY, "1");
      } catch (_) {}
      toastMsg = "Step 1 is a blind guess. That miss was luck, not a slip.";
      toastDuration = 4500;
      isBlindTip = true;
    }
    showToast(toastMsg, toastDuration, { protect: isBlindTip });

    scheduleTimeout(() => {
      for (let c = 0; c < failedCol; c++) {
        const safeTile = getTileEl(state.path[c], c);
        if (safeTile) safeTile.classList.add("is-resetting");
      }

      scheduleTimeout(() => {
        state.locked = false;
        el.grid.querySelectorAll(".is-resetting").forEach((t) => t.classList.remove("is-resetting"));
        updateHUD();
        updateTileStates();
        if (shouldMoveFocus) focusFirstActiveTile();
        scrollToMobileBottom(false);
      }, 220);
    }, 520);
  }

  function handleWin() {
    state.completed = true;
    stopTimers();
    updateHUD();
    updateTileStates();
    persistIfSeeded();
    el.shareInlineBtn.classList.remove("hidden");
    syncNewDailyOffer();

    recordWinStats();

    if (!prefersReducedMotion()) {
      for (let c = 0; c < state.cols; c++) {
        const safeTile = getTileEl(state.path[c], c);
        if (safeTile) {
          scheduleTimeout(() => {
            safeTile.classList.add("is-celebrate");
          }, c * 45);
        }
      }
    }

    scheduleTimeout(() => {
      openStatsModal(true);
    }, prefersReducedMotion() ? 150 : Math.min(900, state.cols * 45 + 320));
  }

  function recordWinStats() {
    const stats = loadStats();
    stats.played += 1;

    if (state.boardMode === "daily") {
      const winDate = state.dailyDate || getTodayKey();
      if (!stats.lastDailyDate || winDate > stats.lastDailyDate) {
        const prevDay = shiftDateKey(winDate, -1);
        stats.dailyStreak = stats.lastDailyDate === prevDay ? stats.dailyStreak + 1 : 1;
        stats.maxStreak = Math.max(stats.maxStreak, stats.dailyStreak);
        stats.lastDailyDate = winDate;
      }
    }

    const modeKey = getStatsModeKey();
    const prev = stats.bestByMode[modeKey];
    if (state.ruleMode === "deduction") {
      if (prev === undefined || prev === null || state.mistakes < prev) {
        stats.bestByMode[modeKey] = state.mistakes;
      }
    } else {
      const better =
        !prev ||
        state.slips < prev.slips ||
        (state.slips === prev.slips && state.attempts < prev.runs);
      if (better) {
        stats.bestByMode[modeKey] = { slips: state.slips, runs: state.attempts };
      }
    }

    saveStats(stats);
  }

  // --- Share Card ---
  function buildShareText() {
    const dateKey = state.dailyDate || getTodayKey();
    const puzzleNum = getPuzzleNumberForDate(dateKey);
    const header =
      state.boardMode === "practice"
        ? isChaosActive()
          ? `Tiptoe Chaos (${state.rows}×${state.cols})`
          : `Tiptoe Practice (${state.rows}×${state.cols})`
        : `Tiptoe ${BOARD_PRESETS[state.boardMode].label} #${puzzleNum} (${state.rows}×${state.cols})`;

    let modeLine;
    if (state.ruleMode === "deduction") {
      modeLine = `${RULE_LABELS[state.ruleMode]} · ${state.mistakes} miss${state.mistakes === 1 ? "" : "es"} · ${formatTime(state.elapsedSec)}`;
    } else {
      const slipBadge = state.slips === 0 ? "0 slips 🧠" : `${state.slips} slip${state.slips === 1 ? "" : "s"}`;
      modeLine = `${RULE_LABELS[state.ruleMode]} · ${state.attempts} run${state.attempts === 1 ? "" : "s"} · ${slipBadge} · ${formatTime(state.elapsedSec)}`;
    }

    const squares = state.colMisses.map((m, c) => {
      if (state.ruleMode !== "deduction" && state.colSlips[c] > 0) return "🟥";
      if (m === 0) return "🟩";
      if (m === 1) return "🟨";
      return "🟧";
    });

    const gridLines = [];
    const chunkSize = state.cols > 12 ? 10 : state.cols;
    for (let i = 0; i < squares.length; i += chunkSize) {
      gridLines.push(squares.slice(i, i + chunkSize).join(""));
    }

    let text = `${header}\n${modeLine}\n\n${gridLines.join("\n")}`;
    if (isSeededDaily()) {
      const cleared = getDailyClearedCount(dateKey);
      if (cleared >= 2) {
        const dayLabel = dateKey === getTodayKey() ? "Today" : `Day #${puzzleNum}`;
        text += `\n\n${dayLabel}: ${cleared}/6 dailies`;
      }
    }
    text += "\ntiptoe.day/demo";
    return text;
  }

  // --- Accessible Modals & Bottom Sheet ---
  function getFocusable(container) {
    return Array.from(
      container.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((node) => !node.classList.contains("hidden") && node.offsetParent !== null);
  }

  function focusFirstActiveTile() {
    if (activeModal) return;
    const firstActive = el.grid.querySelector(".tile.is-active:not([disabled])");
    if (firstActive) firstActive.focus();
  }

  function focusActiveStepTile(preferredRow = null) {
    if (activeModal) return;
    if (preferredRow !== null) {
      const pref = getTileEl(preferredRow, state.currentCol);
      if (pref && !pref.disabled && pref.classList.contains("is-active")) {
        pref.focus();
        return;
      }
    }
    focusFirstActiveTile();
  }

  function openModal(modalEl) {
    if (activeModal && activeModal !== modalEl) {
      activeModal.classList.add("hidden");
    }
    lastFocusedEl = document.activeElement;
    activeModal = modalEl;
    modalEl.classList.remove("hidden");
    el.appShell.inert = true;
    pauseTimer();
    pausePeek();

    const closeBtn = modalEl.querySelector(".close-btn");
    if (closeBtn) {
      closeBtn.focus();
    } else {
      const focusable = getFocusable(modalEl);
      if (focusable.length) focusable[0].focus();
    }
  }

  function closeModal(modalEl) {
    if (!modalEl || modalEl.classList.contains("hidden")) return;
    modalEl.classList.add("hidden");
    if (activeModal === modalEl) {
      activeModal = null;
      el.appShell.inert = false;
      resumePeek();
      resumeTimer();
      if (
        lastFocusedEl &&
        lastFocusedEl !== document.body &&
        document.body.contains(lastFocusedEl) &&
        typeof lastFocusedEl.focus === "function" &&
        !lastFocusedEl.disabled
      ) {
        lastFocusedEl.focus();
      } else {
        focusFirstActiveTile();
      }
      lastFocusedEl = null;
    }
  }

  function openModeSheet() {
    syncModeButtons();
    const isPractice = state.boardMode === "practice";
    const isChaos = isChaosActive();
    const hasPracticeProgress =
      isPractice && !state.completed && (state.currentCol > 0 || state.mistakes > 0);
    const isDeduction = state.ruleMode === "deduction";

    el.sheetPracticeWarn.classList.toggle("hidden", !hasPracticeProgress);
    el.sheetEnterPracticeBtn.classList.toggle("hidden", isPractice && !isChaos);
    el.sheetEnterChaosBtn.classList.toggle("hidden", isChaos);
    el.sheetFreePlayBtns.classList.toggle("hidden", false);
    el.sheetPracticeControls.classList.toggle("hidden", !isPractice);
    el.sheetPracticeSize.value = el.practiceSizeSelect.value;
    el.sheetBest.textContent = `${state.bestCol} / ${state.cols}`;
    el.sheetRuns.textContent = String(state.attempts);
    el.sheetRunsBox.classList.toggle("hidden", isDeduction);

    openModal(el.modeSheet);
  }

  function getWinMeaning() {
    if (state.ruleMode === "deduction") {
      return state.mistakes === 0
        ? "Flawless. Not one miss."
        : "You made it. Fewer misses is the goal.";
    }
    if (state.slips === 0 && state.attempts === 1) return "Flawless. First try.";
    if (state.slips === 0) return "Perfect memory. The misses were just luck.";
    if (state.slips <= 2) return "Great run. Your memory barely slipped.";
    return "You made it. Fewer slips is the goal.";
  }

  function openStatsModal(showWin = false) {
    const stats = loadStats();
    el.statPlayed.textContent = String(stats.played);
    el.statStreak.textContent = String(getEffectiveStreak(stats));
    el.statMaxStreak.textContent = String(stats.maxStreak);

    const isDeduction = state.ruleMode === "deduction";
    el.statBestLabel.textContent = isDeduction ? "Best misses" : "Best slips";

    const modeLabel =
      state.boardMode === "practice"
        ? isChaosActive()
          ? `Chaos ${state.rows}×${state.cols} · Peek`
          : `Practice ${state.rows}×${state.cols} · ${RULE_LABELS[state.ruleMode]}`
        : `${BOARD_PRESETS[state.boardMode].label} · ${RULE_LABELS[state.ruleMode]}`;
    el.statsModeScope.textContent = modeLabel;

    const bestVal = stats.bestByMode[getStatsModeKey()];
    if (bestVal === undefined || bestVal === null) {
      el.statBestAttempts.textContent = "—";
      el.statBestAttempts.removeAttribute("title");
    } else if (isDeduction) {
      el.statBestAttempts.textContent = String(bestVal);
      el.statBestAttempts.removeAttribute("title");
    } else {
      el.statBestAttempts.textContent = String(bestVal.slips);
      el.statBestAttempts.title = `${bestVal.slips} slip${bestVal.slips === 1 ? "" : "s"} in ${bestVal.runs} run${bestVal.runs === 1 ? "" : "s"}`;
    }

    if (showWin || state.completed) {
      el.winBanner.classList.remove("hidden");
      if (el.winMeaning) {
        el.winMeaning.textContent = getWinMeaning();
      }
      if (isDeduction) {
        el.winSummary.textContent = `${RULE_LABELS[state.ruleMode]} · ${state.mistakes} miss${state.mistakes === 1 ? "" : "es"} · ${formatTime(state.elapsedSec)}`;
      } else {
        const slipText = state.slips === 0 ? "0 slips 🧠" : `${state.slips} slip${state.slips === 1 ? "" : "s"}`;
        el.winSummary.textContent = `${RULE_LABELS[state.ruleMode]} · ${state.attempts} run${state.attempts === 1 ? "" : "s"} · ${slipText} · ${formatTime(state.elapsedSec)}`;
      }
      if (isSeededDaily()) {
        const dateKey = state.dailyDate || getTodayKey();
        const puzzleNum = getPuzzleNumberForDate(dateKey);
        const dayLabel = dateKey === getTodayKey() ? "Today" : `Day #${puzzleNum}`;
        el.winTodayProgress.textContent = `${dayLabel}: ${getDailyClearedCount(dateKey)}/6 dailies`;
        el.winTodayProgress.classList.remove("hidden");
      } else {
        el.winTodayProgress.classList.add("hidden");
      }
      el.shareSection.classList.remove("hidden");
      el.sharePreview.textContent = buildShareText();
    } else {
      el.winBanner.classList.add("hidden");
      el.shareSection.classList.add("hidden");
    }

    syncNewDailyOffer();
    openModal(el.statsModal);
  }

  function switchBoardMode(mode, fromSheet = false) {
    if (mode === state.boardMode && !state.chaos) {
      if (fromSheet) closeModal(el.modeSheet);
      return;
    }
    state.boardMode = mode;
    state.chaos = false;
    if (fromSheet) closeModal(el.modeSheet);
    initGame(mode === "practice");
  }

  function enterChaosMode(fromSheet = false) {
    state.boardMode = "practice";
    state.ruleMode = "flash";
    state.chaos = true;
    if (fromSheet) closeModal(el.modeSheet);
    initGame(true);
  }

  function switchRuleMode(rule, fromSheet = false) {
    if (rule === state.ruleMode && !state.chaos) {
      if (fromSheet) closeModal(el.modeSheet);
      return;
    }
    state.ruleMode = rule;
    state.chaos = false;
    if (fromSheet) closeModal(el.modeSheet);
    initGame(state.boardMode === "practice");
  }

  // --- Event Listeners ---
  el.mobileModeChip.addEventListener("click", () => openModeSheet());

  el.boardModeGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (btn) switchBoardMode(btn.dataset.board, false);
  });

  el.ruleModeGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (btn) switchRuleMode(btn.dataset.rule, false);
  });

  el.sheetBoardGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (btn) switchBoardMode(btn.dataset.board, true);
  });

  el.sheetRuleGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (btn) switchRuleMode(btn.dataset.rule, true);
  });

  el.practiceSizeSelect.addEventListener("change", () => {
    el.sheetPracticeSize.value = el.practiceSizeSelect.value;
    if (state.boardMode === "practice") initGame(true);
  });

  el.sheetPracticeSize.addEventListener("change", () => {
    el.practiceSizeSelect.value = el.sheetPracticeSize.value;
    closeModal(el.modeSheet);
    if (state.boardMode === "practice") initGame(true);
  });

  el.enterPracticeBtn.addEventListener("click", () => switchBoardMode("practice", false));
  el.enterChaosBtn.addEventListener("click", () => enterChaosMode(false));
  el.exitPracticeBtn.addEventListener("click", () => switchBoardMode("daily", false));
  el.sheetEnterPracticeBtn.addEventListener("click", () => switchBoardMode("practice", true));
  el.sheetEnterChaosBtn.addEventListener("click", () => enterChaosMode(true));

  el.newBoardBtn.addEventListener("click", () => initGame(true));

  if (el.newDailyInlineBtn) {
    el.newDailyInlineBtn.addEventListener("click", () => handleDailyOfferClick(false));
  }
  if (el.playNewDailyBtn) {
    el.playNewDailyBtn.addEventListener("click", () => handleDailyOfferClick(true));
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkMidnightRollover();
  });
  window.addEventListener("focus", checkMidnightRollover);
  setInterval(syncNewDailyOffer, 60000);

  ["pointerdown", "mousedown", "touchstart"].forEach((evt) => {
    el.grid.addEventListener(evt, () => {
      lastTileInputWasKeyboard = false;
    });
  });

  el.grid.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
      if (e.repeat) {
        e.preventDefault();
      } else if (e.target && e.target.closest(".tile")) {
        lastTileInputWasKeyboard = true;
      }
    }
  });

  el.sheetNewBoardBtn.addEventListener("click", () => {
    closeModal(el.modeSheet);
    initGame(true);
  });

  el.shareInlineBtn.addEventListener("click", () => openStatsModal(true));
  el.helpBtn.addEventListener("click", () => openModal(el.helpModal));
  el.statsBtn.addEventListener("click", () => openStatsModal(false));

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) closeModal(target);
    });
  });

  [el.helpModal, el.statsModal, el.modeSheet].forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal(backdrop);
    });
  });

  el.copyShareBtn.addEventListener("click", async () => {
    const text = buildShareText();
    try {
      await navigator.clipboard.writeText(text);
      showToast("Copied!", 1700, { force: true });
    } catch (_) {
      let ok = false;
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch (__) {
        ok = false;
      }
      if (ok) {
        showToast("Copied!", 1700, { force: true });
      } else {
        showToast("Couldn't copy. Select the text above and copy it.", 2800, { force: true });
      }
    }
  });

  document.addEventListener("keydown", (e) => {
    if (activeModal) {
      if (e.key === "Escape") {
        closeModal(activeModal);
        return;
      }
      if (e.key === "Tab") {
        const focusable = getFocusable(activeModal);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }

    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.repeat) return;

    const target = e.target;
    if (
      target &&
      (target.isContentEditable ||
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT")
    ) {
      return;
    }

    if (!/^[1-9]$/.test(e.key)) return;
    const num = Number(e.key);
    if (num >= 1 && num <= state.rows) {
      handleTilePick(num - 1, state.currentCol);
    }
  });

  window.addEventListener("resize", () => {
    syncMobileChromeVars();
    if (state.peeking) applyPeekFit();
  });

  // --- Theme (Stone / Dusk × Light / Dark; default Light = Stone, default Dark = Dusk) ---
  let themeState = (() => {
    const mode = document.documentElement.dataset.mode === "dark" ? "dark" : "light";
    const defaultPalette = mode === "dark" ? "dusk" : "stone";
    let customPalette = false;
    let palette = defaultPalette;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_THEME_KEY) || "null");
      if (saved && saved.customPalette && (saved.palette === "stone" || saved.palette === "dusk")) {
        customPalette = true;
        palette = saved.palette;
      }
    } catch (_) {}
    return { palette, mode, customPalette };
  })();

  function applyTheme(save = false) {
    document.documentElement.dataset.palette = themeState.palette;
    document.documentElement.dataset.mode = themeState.mode;

    if (el.themeModeBtn) {
      const isDark = themeState.mode === "dark";
      el.themeModeBtn.textContent = isDark ? "☀" : "☾";
      el.themeModeBtn.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
      );
    }

    [el.desktopPaletteGroup, el.sheetPaletteGroup].forEach((group) => {
      if (!group) return;
      group.querySelectorAll(".palette-pill").forEach((btn) => {
        const isAct = btn.dataset.palette === themeState.palette;
        btn.classList.toggle("active", isAct);
        btn.setAttribute("aria-pressed", String(isAct));
      });
    });

    if (save) {
      try {
        localStorage.setItem(STORAGE_THEME_KEY, JSON.stringify(themeState));
      } catch (_) {}
    }
  }

  if (el.themeModeBtn) {
    el.themeModeBtn.addEventListener("click", () => {
      themeState.mode = themeState.mode === "dark" ? "light" : "dark";
      if (!themeState.customPalette) {
        themeState.palette = themeState.mode === "dark" ? "dusk" : "stone";
      }
      applyTheme(true);
    });
  }

  [el.desktopPaletteGroup, el.sheetPaletteGroup].forEach((group) => {
    if (!group) return;
    group.addEventListener("click", (e) => {
      const btn = e.target.closest(".palette-pill");
      if (!btn) return;
      const nextPalette = btn.dataset.palette;
      if (nextPalette === "stone" || nextPalette === "dusk") {
        themeState.palette = nextPalette;
        themeState.customPalette = true;
        applyTheme(true);
      }
    });
  });

  // Boot + first-run onboarding
  applyTheme(false);
  initGame(false);
  try {
    if (!localStorage.getItem(STORAGE_SEEN_HELP_KEY)) {
      localStorage.setItem(STORAGE_SEEN_HELP_KEY, "1");
      openModal(el.helpModal);
    }
  } catch (_) {}

  if (window.__TIPTOE_ENABLE_TEST_API__) {
    window.__tiptoeTest = {
      generatePath,
      getPuzzleNumberForDate,
      shiftDateKey,
      getTodayKey,
      getEffectiveStreak,
      buildShareText,
      syncNewDailyOffer,
      syncMobileChromeVars,
      checkMidnightRollover,
      getPeekSession: () => (peekSession ? { ...peekSession } : null),
      getState: () => ({ ...state, path: [...state.path], colMisses: [...state.colMisses], colSlips: [...state.colSlips] }),
    };
  }
})();
