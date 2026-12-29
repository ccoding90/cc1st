// 🎵 8비트 효과음과 짧은 배경 음악 (Web Audio 합성, 외부 음원 없음)
let ac = null, muted = false, bgm = null;
export function setMuted(m) { muted = m; if (m) stopBgm(); }
export function unlock() {
  if (muted) return null;
  if (!ac) { const A = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext); if (!A) return null; try { ac = new A(); } catch (e) { return null; } }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
function note(f, dur, { type = 'square', vol = 0.05, to = 0, at = 0 } = {}) {
  const a = unlock(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0006, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, { vol = 0.07, lp = 2500, at = 0, rate = 4 } = {}) {
  const a = unlock(); if (!a) return; const n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); let v = 0;
  for (let i = 0; i < n; i++) { if (i % rate === 0) v = Math.random() * 2 - 1; d[i] = v * (1 - i / n); }
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = lp; g.gain.value = vol; s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + at);
}
const seq = (ns, st = 0.07, o = {}) => ns.forEach((n, i) => n && note(n, st * 1.4, { ...o, at: i * st }));
const S = {
  jump: () => note(300, 0.13, { to: 620, vol: 0.045 }), flap: () => { noise(0.09, { lp: 900 }); note(420, 0.1, { to: 760, type: 'triangle' }); }, land: () => noise(0.06, { lp: 700, vol: 0.05 }),
  grab: () => note(520, 0.05, { type: 'triangle' }), climb: () => seq([392, 523], 0.05, { type: 'triangle' }), mount: () => seq([392, 587], 0.06), dismount: () => seq([523, 349], 0.06, { type: 'triangle' }),
  hurt: () => { note(320, 0.22, { to: 90, type: 'sawtooth' }); noise(0.12); }, flag: () => seq([523, 659, 784, 1047], 0.07), heal: () => seq([784, 988, 1319], 0.06, { type: 'triangle', vol: 0.07 }), friend: () => seq([523, 659, 784, 0, 784, 1047], 0.08),
  crack: () => noise(0.12, { rate: 12, lp: 3000 }), break: () => { noise(0.25, { rate: 9, lp: 1600, vol: 0.12 }); note(120, 0.16, { to: 50 }); }, boom: () => { noise(0.3, { lp: 900, vol: 0.1 }); note(90, 0.25, { to: 35 }); }, geyser: () => noise(0.45, { lp: 1400, vol: 0.05 }), ice: () => seq([2093, 1568, 2637], 0.03, { type: 'triangle', vol: 0.03 }), wind: () => noise(0.9, { lp: 600, vol: 0.05, rate: 1 }),
  sk_dash: () => { noise(0.22, { lp: 1800 }); note(200, 0.2, { to: 480, type: 'sawtooth', vol: 0.04 }); }, sk_shield: () => seq([659, 880], 0.08, { type: 'triangle', vol: 0.07 }), sk_neck: () => note(220, 0.3, { to: 700, type: 'triangle', vol: 0.08 }), sk_glide: () => noise(0.3, { lp: 1500, rate: 2 }), sk_fire: () => { noise(0.2, { lp: 2600, rate: 2 }); note(500, 0.16, { to: 160, type: 'sawtooth', vol: 0.03 }); },
  sk_freeze: () => seq([1568, 1976, 2349, 1976], 0.05, { type: 'triangle', vol: 0.04 }), sk_quake: () => { noise(0.4, { lp: 500, vol: 0.16 }); note(70, 0.35, { to: 32, vol: 0.09 }); }, sk_bounce: () => note(260, 0.24, { to: 980, vol: 0.05 }), sk_blink: () => note(1400, 0.12, { to: 300, vol: 0.05 }), sk_surf: () => { noise(0.35, { lp: 1200 }); note(520, 0.2, { to: 760, type: 'triangle' }); },
  ok: () => note(660, 0.06), no: () => note(160, 0.12), bite: () => { noise(0.1, { rate: 6, vol: 0.12 }); note(170, 0.1, { to: 70 }); }, guard: () => note(980, 0.08, { type: 'triangle', vol: 0.08 }), perfect: () => seq([1047, 1319, 1568], 0.045, { vol: 0.045 }), win: () => seq([523, 659, 784, 1047, 784, 1047], 0.09), lose: () => seq([392, 330, 262, 196, 131], 0.16, { type: 'sawtooth', vol: 0.04 }), eat: () => { for (let i = 0; i < 3; i++) noise(0.12, { at: i * 0.22, rate: 8, vol: 0.13, lp: 1800 }); seq([0, 0, 0, 523, 784], 0.2); }, clear: () => seq([523, 523, 659, 784, 659, 784, 1047], 0.1), battle: () => seq([196, 233, 294, 392, 0, 392], 0.08, { type: 'sawtooth', vol: 0.05 }),
};
export function sfx(name) {
  if (muted) return;
  if (S[name]) return S[name]();
  if (name.startsWith('el_')) { const e = name.slice(3); return ({ fire: S.sk_fire, ice: S.sk_freeze, thunder: S.sk_blink, wind: S.sk_glide, earth: S.sk_quake, water: S.sk_surf, poison: S.sk_bounce, grass: S.break }[e] || S.bite)(); }
}
// 배경 음악: [멜로디, 베이스] 16칸 반복 (반음 번호, 0 = 쉼)
const TUNE = {
  village: [150, [72, 0, 76, 79, 0, 76, 74, 0, 72, 0, 74, 76, 0, 74, 67, 0], [48, 0, 0, 55, 53, 0, 0, 55]],
  volcano: [128, [57, 0, 60, 57, 0, 63, 62, 0, 57, 0, 60, 64, 63, 0, 60, 0], [33, 33, 0, 33, 36, 36, 0, 32]],
  forest: [172, [69, 0, 0, 72, 71, 0, 67, 0, 64, 0, 0, 67, 69, 0, 0, 0], [45, 0, 0, 0, 43, 0, 40, 0]],
  winter: [160, [76, 0, 79, 0, 83, 0, 81, 79, 0, 76, 0, 74, 76, 0, 0, 0], [40, 0, 47, 0, 45, 0, 47, 0]],
  battle: [104, [64, 64, 0, 67, 64, 0, 70, 69, 64, 64, 0, 67, 71, 0, 70, 67], [40, 40, 47, 40, 40, 40, 46, 45]],
};
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
export function playBgm(name) {
  if (muted || (bgm && bgm.name === name)) return; stopBgm(); const t = TUNE[name]; if (!t) return; let i = 0;
  bgm = { name, id: setInterval(() => { if (typeof document !== 'undefined' && document.hidden) return; const m = t[1][i % 16], b = t[2][i % 8]; if (m) note(hz(m), t[0] / 700, { vol: 0.014 }); if (b) note(hz(b), t[0] / 500, { type: 'triangle', vol: 0.035 }); i++; }, t[0]) };
}
export function stopBgm() { if (bgm) clearInterval(bgm.id); bgm = null; }
