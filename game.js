(() => {
  "use strict";

  // --- Constants & Config ---
  const EPOCH_UTC_MS = Date.UTC(2026, 11, 21); // Dec 21, 2026 = Puzzle #1
  const STORAGE_STATS_KEY = "stepdle_stats_v3";
  const STORAGE_DAILY_KEY = "stepdle_daily_state_v3";

  const BOARD_PRESETS = {
    daily: { rows: 5, cols: 12, label: "Daily" },
    survivor: { rows: 6, cols: 20, label: "Survivor" },
    practice: { rows: 5, cols: 12, label: "Practice" },
  };

  const RULE_LABELS = {
    classic: "Classic",
    flash: "Flash Peek",
    deduction: "Deduction",
  };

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

  function getTodayKey() {
    return formatDateKey(new Date());
  }

  function getYesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return formatDateKey(d);
  }

  function getPuzzleNumber() {
    const now = new Date();
    const todayUtcMs = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((todayUtcMs - EPOCH_UTC_MS) / 86400000);
    return Math.max(1, diffDays + 1);
  }

  // Adjacent-row stepping-stone path: |path[c] - path[c-1]| <= 1
  function generatePath(rows, cols, seedStr) {
    const rng = seedStr ? mulberry32(hashSeed(seedStr)) : Math.random;
    const path = [];
    for (let c = 0; c < cols; c++) {
      if (c === 0) {
        path.push(Math.floor(rng() * rows));
      } else {
        const prev = path[c - 1];
        const candidates = [];
        for (let dr = -1; dr <= 1; dr++) {
          const r = prev + dr;
          if (r >= 0 && r < rows) candidates.push(r);
        }
        path.push(candidates[Math.floor(rng() * candidates.length)]);
      }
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

  function loadDailyCache() {
    try {
      const raw = localStorage.getItem(STORAGE_DAILY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.date === getTodayKey()) return parsed.modes || {};
      }
    } catch (_) {}
    return {};
  }

  function saveDailyModeState(cacheKey, data) {
    try {
      const modes = loadDailyCache();
      modes[cacheKey] = data;
      localStorage.setItem(
        STORAGE_DAILY_KEY,
        JSON.stringify({ date: getTodayKey(), modes })
      );
    } catch (_) {}
  }

  // --- App State ---
  let state = {
    boardMode: "daily", // daily | survivor | practice
    ruleMode: "classic", // classic | flash | deduction
    rows: 5,
    cols: 12,
    path: [],
    currentCol: 0,
    bestCol: 0,
    attempts: 1,
    mistakes: 0,
    slips: 0, // memory errors: col < bestCol OR repeating a known-wrong tile
    colMisses: [],
    triedWrong: {}, // { [col]: number[] } wrong rows already tried per column
    eliminated: {}, // for deduction mode: { "r,c": true }
    peeked: false,
    completed: false,
    locked: false,
    peeking: false,
    elapsedSec: 0,
    started: false,
    practiceSeed: 0,
  };

  let gameToken = 0;
  let timerInterval = null;
  let peekInterval = null;
  let toastTimeout = null;
  let pendingTimeouts = [];

  // --- DOM Elements ---
  const el = {
    puzzleBadge: document.getElementById("puzzleBadge"),
    boardModeGroup: document.getElementById("boardModeGroup"),
    ruleModeGroup: document.getElementById("ruleModeGroup"),
    hudStep: document.getElementById("hudStep"),
    hudBest: document.getElementById("hudBest"),
    hudAttempts: document.getElementById("hudAttempts"),
    hudMissLabel: document.getElementById("hudMissLabel"),
    hudMistakes: document.getElementById("hudMistakes"),
    hudTime: document.getElementById("hudTime"),
    peekBarWrap: document.getElementById("peekBarWrap"),
    peekSeconds: document.getElementById("peekSeconds"),
    peekFill: document.getElementById("peekFill"),
    toast: document.getElementById("toast"),
    boardScroll: document.getElementById("boardScroll"),
    boardWrap: document.getElementById("boardWrap"),
    rowHints: document.getElementById("rowHints"),
    grid: document.getElementById("grid"),
    colLabels: document.getElementById("colLabels"),
    maxKeyHint: document.getElementById("maxKeyHint"),
    practiceSizeSelect: document.getElementById("practiceSizeSelect"),
    newBoardBtn: document.getElementById("newBoardBtn"),
    shareInlineBtn: document.getElementById("shareInlineBtn"),
    helpBtn: document.getElementById("helpBtn"),
    statsBtn: document.getElementById("statsBtn"),
    helpModal: document.getElementById("helpModal"),
    statsModal: document.getElementById("statsModal"),
    winBanner: document.getElementById("winBanner"),
    winSummary: document.getElementById("winSummary"),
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

  function showToast(msg, duration = 1700) {
    clearTimeout(toastTimeout);
    el.toast.textContent = msg;
    el.toast.classList.add("show");
    toastTimeout = setTimeout(() => {
      el.toast.classList.remove("show");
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
    pendingTimeouts.forEach((id) => clearTimeout(id));
    pendingTimeouts = [];
  }

  function startTimer() {
    if (timerInterval || state.completed) return;
    state.started = true;
    const token = gameToken;
    timerInterval = setInterval(() => {
      if (token !== gameToken) return;
      if (!state.completed && !state.peeking) {
        state.elapsedSec += 1;
        el.hudTime.textContent = formatTime(state.elapsedSec);
        persistIfSeeded();
      }
    }, 1000);
  }

  function getCacheKey() {
    return `${state.boardMode}:${state.ruleMode}`;
  }

  function getStatsModeKey() {
    if (state.boardMode === "practice") {
      return `practice:${state.rows}x${state.cols}:${state.ruleMode}`;
    }
    return `${state.boardMode}:${state.ruleMode}`;
  }

  function isSeededDaily() {
    return state.boardMode === "daily" || state.boardMode === "survivor";
  }

  function isRowReachable(row, col) {
    if (col === 0) return true;
    const prevRow = state.path[col - 1];
    return Math.abs(row - prevRow) <= 1;
  }

  function persistIfSeeded() {
    if (!isSeededDaily()) return;
    saveDailyModeState(getCacheKey(), {
      currentCol: state.currentCol,
      bestCol: state.bestCol,
      attempts: state.attempts,
      mistakes: state.mistakes,
      slips: state.slips,
      colMisses: state.colMisses,
      triedWrong: state.triedWrong,
      eliminated: state.eliminated,
      peeked: state.peeked,
      completed: state.completed,
      elapsedSec: state.elapsedSec,
    });
  }

  // --- Board Initialization ---
  function initGame(forceNewPractice = false) {
    gameToken += 1;
    stopTimers();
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

    const todayKey = getTodayKey();
    const puzzleNum = getPuzzleNumber();

    if (isSeededDaily()) {
      const seedStr = `stepdle-v2:${todayKey}:${state.boardMode}:${state.ruleMode}`;
      state.path = generatePath(rows, cols, seedStr);

      const cached = loadDailyCache()[getCacheKey()];
      if (cached && Array.isArray(cached.colMisses) && cached.colMisses.length === cols) {
        state.currentCol = cached.currentCol;
        state.bestCol = cached.bestCol;
        state.attempts = cached.attempts;
        state.mistakes = cached.mistakes;
        state.slips = cached.slips || 0;
        state.colMisses = cached.colMisses;
        state.triedWrong = cached.triedWrong || {};
        state.eliminated = cached.eliminated || {};
        state.peeked = Boolean(cached.peeked);
        state.completed = Boolean(cached.completed);
        state.elapsedSec = cached.elapsedSec || 0;
      } else {
        resetRunCounters(cols);
      }

      el.puzzleBadge.textContent =
        state.boardMode === "daily"
          ? `Daily #${puzzleNum}`
          : `Survivor #${puzzleNum}`;
    } else {
      if (forceNewPractice || state.path.length !== cols) {
        state.practiceSeed = Date.now() + Math.floor(Math.random() * 1e6);
        state.path = generatePath(rows, cols, null);
      }
      resetRunCounters(cols);
      el.puzzleBadge.textContent = `Practice ${rows}×${cols}`;
    }

    const isPractice = state.boardMode === "practice";
    el.practiceSizeSelect.classList.toggle("hidden", !isPractice);
    el.newBoardBtn.classList.toggle("hidden", !isPractice);
    el.maxKeyHint.textContent = String(rows);
    el.boardWrap.classList.toggle("compact", cols >= 16);

    buildBoardDOM();
    updateHUD();
    updateTileStates();
    el.shareInlineBtn.classList.toggle("hidden", !state.completed);

    // Trigger Flash Peek once per board (persisted so reload cannot replay it)
    if (state.ruleMode === "flash" && !state.completed && !state.peeked) {
      runFlashPeek();
    }
  }

  function resetRunCounters(cols) {
    state.currentCol = 0;
    state.bestCol = 0;
    state.attempts = 1;
    state.mistakes = 0;
    state.slips = 0;
    state.colMisses = new Array(cols).fill(0);
    state.triedWrong = {};
    state.eliminated = {};
    state.peeked = false;
    state.completed = false;
    state.elapsedSec = 0;
  }

  function runFlashPeek() {
    state.peeked = true;
    state.peeking = true;
    state.locked = true;
    persistIfSeeded();

    const token = gameToken;
    const totalMs = state.cols >= 16 ? 4000 : 2500;
    const startTs = performance.now();

    el.peekBarWrap.classList.remove("hidden");
    el.peekFill.style.width = "100%";

    for (let c = 0; c < state.cols; c++) {
      const tile = getTileEl(state.path[c], c);
      if (tile) {
        tile.classList.add("is-peek");
        tile.textContent = "✓";
      }
    }

    peekInterval = setInterval(() => {
      if (token !== gameToken) {
        clearInterval(peekInterval);
        peekInterval = null;
        return;
      }
      const elapsed = performance.now() - startTs;
      const remaining = Math.max(0, totalMs - elapsed);
      const pct = (remaining / totalMs) * 100;
      el.peekFill.style.width = `${pct}%`;
      el.peekSeconds.textContent = `${(remaining / 1000).toFixed(1)}s`;

      if (remaining <= 0) {
        clearInterval(peekInterval);
        peekInterval = null;
        state.peeking = false;
        state.locked = false;
        el.peekBarWrap.classList.add("hidden");
        updateTileStates();
        showToast("Go! Recall the path.");
      }
    }, 50);
  }

  // --- DOM Construction ---
  function buildBoardDOM() {
    el.grid.innerHTML = "";
    el.rowHints.innerHTML = "";
    el.colLabels.innerHTML = "";

    el.grid.style.gridTemplateColumns = `repeat(${state.cols}, var(--tile-size))`;
    el.grid.style.gridTemplateRows = `repeat(${state.rows}, var(--tile-size))`;
    el.colLabels.style.gridTemplateColumns = `repeat(${state.cols}, var(--tile-size))`;

    for (let r = 0; r < state.rows; r++) {
      const hint = document.createElement("div");
      hint.className = "row-hint";
      hint.textContent = String(r + 1);
      el.rowHints.appendChild(hint);
    }

    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "tile";
        btn.dataset.row = String(r);
        btn.dataset.col = String(c);
        btn.setAttribute("aria-label", `Row ${r + 1}, Column ${c + 1}`);
        btn.addEventListener("click", () => handleTilePick(r, c));
        el.grid.appendChild(btn);
      }
    }

    for (let c = 0; c < state.cols; c++) {
      const lbl = document.createElement("div");
      lbl.className = "col-label";
      lbl.dataset.col = String(c);
      lbl.textContent = String(c + 1);
      el.colLabels.appendChild(lbl);
    }
  }

  function getTileEl(row, col) {
    return el.grid.querySelector(`.tile[data-row="${row}"][data-col="${col}"]`);
  }

  function updateHUD() {
    const displayStep = state.completed ? state.cols : state.currentCol + 1;
    el.hudStep.textContent = `${displayStep} / ${state.cols}`;
    el.hudBest.textContent = `${state.bestCol} / ${state.cols}`;
    el.hudAttempts.textContent = String(state.attempts);

    if (state.ruleMode === "deduction") {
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

      if (c < state.currentCol || state.completed) {
        if (state.path[c] === r) {
          tile.classList.add("is-safe");
          tile.textContent = "✓";
        }
      } else if (c === state.currentCol && !state.completed) {
        if (!isRowReachable(r, c)) {
          tile.classList.add("is-unreachable");
        } else if (state.ruleMode === "deduction" && state.eliminated[`${r},${c}`]) {
          tile.classList.add("is-eliminated");
          tile.textContent = "✕";
        } else {
          tile.classList.add("is-active");
        }
      } else {
        tile.classList.add("is-future");
      }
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

    if (!state.completed) {
      const activeLbl = el.colLabels.querySelector(`.col-label[data-col="${state.currentCol}"]`);
      if (activeLbl) {
        activeLbl.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      }
    }
  }

  // --- Gameplay ---
  function handleTilePick(row, col) {
    if (state.locked || state.completed || state.peeking) return;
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
      } else {
        updateHUD();
        updateTileStates();
        persistIfSeeded();
      }
      return;
    }

    // Wrong tile
    const triedInCol = state.triedWrong[col] || [];
    const alreadyTriedWrong = triedInCol.includes(row);
    const isMemorySlip = col < state.bestCol || alreadyTriedWrong;

    state.mistakes += 1;
    if (isMemorySlip) state.slips += 1;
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
      }, 260);
      return;
    }

    // Classic & Flash Peek: reset to column 1
    state.locked = true;
    if (tile) {
      tile.classList.remove("is-active");
      tile.classList.add("is-wrong");
      tile.textContent = "✕";
    }
    updateHUD();

    const resetMsg =
      col < state.bestCol
        ? `Memory slip at Col ${col + 1} — back to Col 1`
        : alreadyTriedWrong
        ? `Repeated dead tile at Col ${col + 1} — back to Col 1`
        : col === 0
        ? "Wrong tile — try Column 1 again"
        : `Frontier miss at Col ${col + 1} — back to Col 1`;
    showToast(resetMsg, 1400);

    scheduleTimeout(() => {
      for (let c = 0; c < state.currentCol; c++) {
        const safeTile = getTileEl(state.path[c], c);
        if (safeTile) safeTile.classList.add("is-resetting");
      }

      scheduleTimeout(() => {
        state.currentCol = 0;
        state.attempts += 1;
        state.locked = false;
        el.grid.querySelectorAll(".is-resetting").forEach((t) => t.classList.remove("is-resetting"));
        updateHUD();
        updateTileStates();
        persistIfSeeded();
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

    recordWinStats();

    for (let c = 0; c < state.cols; c++) {
      const safeTile = getTileEl(state.path[c], c);
      if (safeTile) {
        scheduleTimeout(() => {
          safeTile.classList.add("is-celebrate");
        }, c * 45);
      }
    }

    scheduleTimeout(() => {
      openStatsModal(true);
    }, Math.min(900, state.cols * 45 + 320));
  }

  function recordWinStats() {
    const stats = loadStats();
    stats.played += 1;

    if (state.boardMode === "daily") {
      const today = getTodayKey();
      if (stats.lastDailyDate !== today) {
        const yKey = getYesterdayKey();
        stats.dailyStreak = stats.lastDailyDate === yKey ? stats.dailyStreak + 1 : 1;
        stats.maxStreak = Math.max(stats.maxStreak, stats.dailyStreak);
        stats.lastDailyDate = today;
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
    const puzzleNum = getPuzzleNumber();
    const header =
      state.boardMode === "practice"
        ? `STEPDLE Practice (${state.rows}×${state.cols})`
        : `STEPDLE ${BOARD_PRESETS[state.boardMode].label} #${puzzleNum} (${state.rows}×${state.cols})`;

    let modeLine;
    if (state.ruleMode === "deduction") {
      modeLine = `${RULE_LABELS[state.ruleMode]} · ${state.mistakes} miss${state.mistakes === 1 ? "" : "es"} · ${formatTime(state.elapsedSec)}`;
    } else {
      const slipBadge = state.slips === 0 ? "0 slips 🧠" : `${state.slips} slip${state.slips === 1 ? "" : "s"}`;
      modeLine = `${RULE_LABELS[state.ruleMode]} · ${state.attempts} run${state.attempts === 1 ? "" : "s"} · ${slipBadge} · ${formatTime(state.elapsedSec)}`;
    }

    // Spoiler-free per-column miss heatmap:
    // 🟩 0 misses, 🟨 1 miss, 🟧 2 misses, 🟥 3+ misses
    const squares = state.colMisses.map((m) => {
      if (m === 0) return "🟩";
      if (m === 1) return "🟨";
      if (m === 2) return "🟧";
      return "🟥";
    });

    const gridLines = [];
    const chunkSize = state.cols > 12 ? 10 : state.cols;
    for (let i = 0; i < squares.length; i += chunkSize) {
      gridLines.push(squares.slice(i, i + chunkSize).join(""));
    }

    return `${header}\n${modeLine}\n\n${gridLines.join("\n")}`;
  }

  // --- Modals ---
  function openModal(modalEl) {
    modalEl.classList.remove("hidden");
  }

  function closeModal(modalEl) {
    modalEl.classList.add("hidden");
  }

  function openStatsModal(showWin = false) {
    const stats = loadStats();
    el.statPlayed.textContent = String(stats.played);
    el.statStreak.textContent = String(getEffectiveStreak(stats));
    el.statMaxStreak.textContent = String(stats.maxStreak);

    const isDeduction = state.ruleMode === "deduction";
    el.statBestLabel.textContent = isDeduction ? "Best Misses" : "Best Slips";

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
      if (isDeduction) {
        el.winSummary.textContent = `${RULE_LABELS[state.ruleMode]} · ${state.mistakes} miss${state.mistakes === 1 ? "" : "es"} · ${formatTime(state.elapsedSec)}`;
      } else {
        const slipText = state.slips === 0 ? "0 memory slips 🧠" : `${state.slips} memory slip${state.slips === 1 ? "" : "s"}`;
        el.winSummary.textContent = `${RULE_LABELS[state.ruleMode]} · ${state.attempts} run${state.attempts === 1 ? "" : "s"} · ${slipText} · ${formatTime(state.elapsedSec)}`;
      }
      el.shareSection.classList.remove("hidden");
      el.sharePreview.textContent = buildShareText();
    } else {
      el.winBanner.classList.add("hidden");
      el.shareSection.classList.add("hidden");
    }

    openModal(el.statsModal);
  }

  // --- Event Listeners ---
  el.boardModeGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    const mode = btn.dataset.board;
    if (mode === state.boardMode) return;

    state.boardMode = mode;
    el.boardModeGroup.querySelectorAll(".seg-btn").forEach((b) =>
      b.classList.toggle("active", b === btn)
    );
    initGame(mode === "practice");
  });

  el.ruleModeGroup.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    const rule = btn.dataset.rule;
    if (rule === state.ruleMode) return;

    state.ruleMode = rule;
    el.ruleModeGroup.querySelectorAll(".seg-btn").forEach((b) =>
      b.classList.toggle("active", b === btn)
    );
    initGame(state.boardMode === "practice");
  });

  el.practiceSizeSelect.addEventListener("change", () => {
    if (state.boardMode === "practice") initGame(true);
  });

  el.newBoardBtn.addEventListener("click", () => {
    initGame(true);
  });

  el.shareInlineBtn.addEventListener("click", () => {
    openStatsModal(true);
  });

  el.helpBtn.addEventListener("click", () => openModal(el.helpModal));
  el.statsBtn.addEventListener("click", () => openStatsModal(false));

  document.querySelectorAll("[data-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) closeModal(target);
    });
  });

  [el.helpModal, el.statsModal].forEach((backdrop) => {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closeModal(backdrop);
    });
  });

  el.copyShareBtn.addEventListener("click", async () => {
    const text = buildShareText();
    try {
      await navigator.clipboard.writeText(text);
      showToast("Copied to clipboard!");
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast("Copied to clipboard!");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal(el.helpModal);
      closeModal(el.statsModal);
      return;
    }
    if (
      !el.helpModal.classList.contains("hidden") ||
      !el.statsModal.classList.contains("hidden")
    ) {
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    const num = Number(e.key);
    if (Number.isInteger(num) && num >= 1 && num <= state.rows) {
      handleTilePick(num - 1, state.currentCol);
    }
  });

  // Boot
  initGame(false);
})();
