// Demo-only sounds. Small Web Audio notes, no files, created on the first tap.
window.TiptoeSound = (() => {
  "use strict";

  const KEY = "tiptoe_demo_sound_v1";
  const PENTATONIC = [0, 2, 4, 7, 9];
  const BASE_HZ = 261.63;
  let ctx = null;
  let master = null;
  let on = true;
  try {
    on = localStorage.getItem(KEY) !== "0";
  } catch (_) {}

  // Phones keep audio suspended until a tap, and may suspend it again later.
  function ready() {
    if (!on) return false;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);
      }
      if (ctx.state !== "running") ctx.resume().catch(() => {});
      return true;
    } catch (_) {
      return false;
    }
  }

  function note(hz, { at = 0, gain = 0.3, length = 0.2, type = "sine", to = hz } = {}) {
    const t = ctx.currentTime + 0.005 + at;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, t);
    if (to !== hz) osc.frequency.exponentialRampToValueAtTime(to, t + length);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(env);
    env.connect(master);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  const scale = (i) => BASE_HZ * 2 ** (Math.floor(i / 5) + PENTATONIC[i % 5] / 12);

  // Every board climbs the same 12 notes, so long boards never get shrill.
  function step(col, cols) {
    if (!ready()) return;
    const hz = scale(Math.round((col * 11) / Math.max(1, cols - 1)));
    note(hz, { gain: 0.32, length: 0.24 });
    note(hz * 3, { gain: 0.04, length: 0.06 });
  }

  function miss() {
    if (!ready()) return;
    note(240, { to: 150, gain: 0.34, length: 0.16, type: "triangle" });
  }

  function slip() {
    if (!ready()) return;
    note(294, { to: 262, gain: 0.26, length: 0.14, type: "triangle" });
    note(220, { to: 150, at: 0.12, gain: 0.32, length: 0.24, type: "triangle" });
  }

  function win() {
    if (!ready()) return;
    [5, 7, 8, 10].forEach((n, i) => note(scale(n), { at: i * 0.09, gain: 0.26, length: 0.45 }));
  }

  const btn = document.getElementById("soundBtn");
  function render() {
    btn.setAttribute("aria-pressed", String(on));
    btn.title = on ? "Mute sound" : "Turn sound on";
    btn.querySelector(".sound-waves").style.display = on ? "" : "none";
    btn.querySelector(".sound-off").style.display = on ? "none" : "";
  }
  btn.addEventListener("click", () => {
    on = !on;
    try {
      localStorage.setItem(KEY, on ? "1" : "0");
    } catch (_) {}
    render();
    if (on) step(4, 12);
    else if (ctx) ctx.suspend().catch(() => {});
  });
  render();

  // The phone header has room for three buttons, so light/dark moves to the mode sheet there.
  const themeBtn = document.getElementById("themeModeBtn");
  const phone = window.matchMedia("(max-width: 600px)");
  function placeThemeBtn() {
    if (phone.matches) document.querySelector(".sheet-theme-row").appendChild(themeBtn);
    else btn.after(themeBtn);
  }
  phone.addEventListener("change", placeThemeBtn);
  placeThemeBtn();

  return { step, miss, slip, win };
})();
