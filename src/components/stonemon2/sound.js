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
  shard: () => seq([1047, 1319, 1568, 2093], 0.09, { type: 'triangle', vol: 0.06 }), boing: () => { note(180, 0.26, { to: 760, type: 'triangle', vol: 0.1 }); note(360, 0.2, { to: 1200, vol: 0.025 }); }, rumble: () => { noise(0.7, { lp: 260, vol: 0.16, rate: 2 }); note(48, 0.6, { to: 34, type: 'sine', vol: 0.12 }); }, roar: () => { noise(0.9, { lp: 800, vol: 0.16, rate: 7 }); note(150, 0.9, { to: 58, type: 'sawtooth', vol: 0.07 }); }, thaw: () => seq([1319, 0, 1568, 0, 2093, 0, 2637], 0.12, { type: 'sine', vol: 0.06 }), blip: () => note(520, 0.03, { type: 'triangle', vol: 0.03 }), blipl: () => note(300, 0.035, { type: 'triangle', vol: 0.04 }), bliph: () => note(860, 0.03, { type: 'triangle', vol: 0.025 }), slash: () => noise(0.12, { lp: 5200, rate: 1, vol: 0.09 }),
  jump: () => note(300, 0.13, { to: 620, vol: 0.045 }), flap: () => { noise(0.09, { lp: 900 }); note(420, 0.1, { to: 760, type: 'triangle' }); }, land: () => noise(0.06, { lp: 700, vol: 0.05 }),
  grab: () => note(520, 0.05, { type: 'triangle' }), climb: () => seq([392, 523], 0.05, { type: 'triangle' }), mount: () => seq([392, 587], 0.06), dismount: () => seq([523, 349], 0.06, { type: 'triangle' }),
  hurt: () => { note(320, 0.22, { to: 90, type: 'sawtooth' }); noise(0.12); }, flag: () => seq([523, 659, 784, 1047], 0.07), heal: () => seq([784, 988, 1319], 0.06, { type: 'triangle', vol: 0.07 }), friend: () => seq([523, 659, 784, 0, 784, 1047], 0.08),
  crack: () => noise(0.12, { rate: 12, lp: 3000 }), break: () => { noise(0.25, { rate: 9, lp: 1600, vol: 0.12 }); note(120, 0.16, { to: 50 }); }, boom: () => { noise(0.3, { lp: 900, vol: 0.1 }); note(90, 0.25, { to: 35 }); }, geyser: () => noise(0.45, { lp: 1400, vol: 0.05 }), ice: () => seq([2093, 1568, 2637], 0.03, { type: 'triangle', vol: 0.03 }), wind: () => noise(0.9, { lp: 600, vol: 0.05, rate: 1 }),
  sk_dash: () => { noise(0.22, { lp: 1800 }); note(200, 0.2, { to: 480, type: 'sawtooth', vol: 0.04 }); }, sk_shield: () => seq([659, 880], 0.08, { type: 'triangle', vol: 0.07 }), sk_neck: () => note(220, 0.3, { to: 700, type: 'triangle', vol: 0.08 }), sk_glide: () => noise(0.3, { lp: 1500, rate: 2 }), sk_fire: () => { noise(0.2, { lp: 2600, rate: 2 }); note(500, 0.16, { to: 160, type: 'sawtooth', vol: 0.03 }); },
  sk_freeze: () => seq([1568, 1976, 2349, 1976], 0.05, { type: 'triangle', vol: 0.04 }), sk_quake: () => { noise(0.4, { lp: 500, vol: 0.16 }); note(70, 0.35, { to: 32, vol: 0.09 }); }, sk_bounce: () => note(260, 0.24, { to: 980, vol: 0.05 }), sk_blink: () => note(1400, 0.12, { to: 300, vol: 0.05 }), sk_surf: () => { noise(0.35, { lp: 1200 }); note(520, 0.2, { to: 760, type: 'triangle' }); },
  ult: () => { noise(0.5, { lp: 1200, vol: 0.14, rate: 5 }); note(70, 0.5, { to: 220, type: 'sawtooth', vol: 0.07 }); seq([392, 523, 659, 1047], 0.08, { vol: 0.05, at: 0 }); }, ready: () => seq([784, 1047, 1319, 1568], 0.06, { type: 'triangle', vol: 0.07 }),
  zap: () => { note(1200, 0.16, { to: 180, type: 'sawtooth', vol: 0.035 }); noise(0.14, { lp: 6000, rate: 1, vol: 0.05 }); }, spit: () => note(620, 0.06, { to: 300, vol: 0.022 }), ko: () => { noise(0.32, { lp: 1500, vol: 0.12, rate: 5 }); seq([440, 330, 220], 0.06, { vol: 0.04 }); }, go: () => seq([523, 784, 1047], 0.08, { vol: 0.05 }), storm: () => noise(0.16, { lp: 700, vol: 0.05 }), chip: () => noise(0.04, { lp: 3000, vol: 0.02 }), dig: () => noise(0.1, { lp: 400, vol: 0.06 }),
  ok: () => note(660, 0.06), no: () => note(160, 0.12), bite: () => { noise(0.1, { rate: 6, vol: 0.12 }); note(170, 0.1, { to: 70 }); }, guard: () => note(980, 0.08, { type: 'triangle', vol: 0.08 }), perfect: () => seq([1047, 1319, 1568], 0.045, { vol: 0.045 }), win: () => seq([523, 659, 784, 1047, 784, 1047], 0.09), lose: () => seq([392, 330, 262, 196, 131], 0.16, { type: 'sawtooth', vol: 0.04 }), eat: () => { for (let i = 0; i < 3; i++) noise(0.12, { at: i * 0.22, rate: 8, vol: 0.13, lp: 1800 }); seq([0, 0, 0, 523, 784], 0.2); }, clear: () => seq([523, 523, 659, 784, 659, 784, 1047], 0.1), battle: () => seq([196, 233, 294, 392, 0, 392], 0.08, { type: 'sawtooth', vol: 0.05 }),
};
export function sfx(name) {
  if (muted) return;
  if (S[name]) return S[name]();
  if (name.startsWith('el_')) { const e = name.slice(3); return ({ fire: S.sk_fire, ice: S.sk_freeze, thunder: S.sk_blink, wind: S.sk_glide, earth: S.sk_quake, water: S.sk_surf, poison: S.sk_bounce, grass: S.break }[e] || S.bite)(); }
}
// ───── 배경 음악 ───── 화음 진행 + 멜로디 + 베이스 + 잔잔한 분산화음, 메아리를 섞어 넓게 들리게 한다
//  [한 칸 길이(ms), 화음 4개(근음, 장0·단1), 멜로디 32칸(0 = 쉼), 음색]
const TUNE = {
  town: [168, [[48, 0], [53, 0], [57, 1], [55, 0]], [76, 0, 79, 0, 84, 0, 83, 79, 81, 0, 0, 77, 0, 0, 72, 0, 76, 0, 72, 0, 81, 0, 79, 76, 74, 0, 79, 0, 0, 0, 0, 0], 'warm'],
  ash: [140, [[45, 1], [46, 0], [45, 1], [44, 0]], [69, 0, 0, 72, 0, 71, 69, 0, 70, 0, 0, 74, 0, 70, 65, 0, 69, 0, 76, 0, 75, 0, 72, 0, 68, 0, 71, 0, 76, 0, 0, 0], 'low'],
  wood: [196, [[45, 1], [53, 0], [48, 0], [52, 1]], [0, 0, 76, 0, 0, 0, 74, 72, 0, 0, 69, 0, 0, 0, 0, 0, 0, 0, 72, 0, 74, 0, 79, 0, 76, 0, 0, 0, 0, 0, 0, 0], 'soft'],
  hollow: [212, [[52, 1], [48, 0], [45, 1], [47, 1]], [83, 0, 0, 0, 79, 0, 0, 0, 84, 0, 83, 0, 76, 0, 0, 0, 81, 0, 0, 0, 76, 0, 0, 0, 78, 0, 0, 74, 71, 0, 0, 0], 'bell'],
  mire: [220, [[43, 1], [44, 0], [43, 1], [41, 1]], [0, 0, 70, 0, 0, 69, 67, 0, 0, 0, 0, 68, 0, 0, 63, 0, 0, 0, 74, 0, 0, 72, 70, 0, 68, 0, 0, 0, 65, 0, 0, 0], 'low'],
  mother: [204, [[48, 0], [52, 1], [53, 0], [55, 0]], [79, 0, 0, 0, 76, 0, 72, 0, 74, 0, 71, 0, 67, 0, 0, 0, 81, 0, 0, 0, 77, 0, 72, 0, 74, 0, 0, 0, 79, 0, 0, 0], 'bell'],
  snow: [188, [[45, 1], [53, 0], [55, 0], [52, 1]], [81, 0, 0, 79, 76, 0, 0, 0, 77, 0, 76, 0, 72, 0, 0, 0, 74, 0, 0, 76, 79, 0, 0, 0, 76, 0, 71, 0, 0, 0, 0, 0], 'bell'],
  crystal: [216, [[52, 1], [55, 0], [50, 0], [57, 1]], [0, 0, 88, 0, 0, 83, 0, 0, 0, 0, 86, 0, 0, 79, 0, 0, 0, 0, 81, 0, 0, 78, 0, 0, 0, 0, 84, 83, 76, 0, 0, 0], 'bell'],
  pass: [150, [[45, 1], [43, 0], [41, 0], [52, 1]], [69, 0, 76, 0, 0, 74, 72, 0, 71, 0, 74, 0, 0, 0, 67, 0, 69, 0, 72, 0, 77, 0, 76, 0, 71, 0, 0, 0, 0, 0, 0, 0], 'warm'],
  castle: [208, [[50, 1], [46, 0], [43, 1], [45, 0]], [74, 0, 0, 77, 0, 0, 81, 0, 82, 0, 0, 81, 0, 0, 77, 0, 79, 0, 0, 74, 0, 0, 70, 0, 73, 0, 0, 0, 69, 0, 0, 0], 'soft'],
  dune: [156, [[45, 1], [46, 0], [45, 1], [43, 1]], [69, 0, 70, 73, 0, 74, 73, 0, 70, 0, 69, 0, 0, 0, 0, 0, 74, 0, 76, 77, 0, 76, 74, 0, 73, 0, 70, 0, 69, 0, 0, 0], 'soft'],
  ruins: [214, [[41, 1], [42, 0], [41, 1], [36, 1]], [0, 0, 77, 0, 0, 0, 78, 0, 77, 0, 0, 0, 72, 0, 0, 0, 0, 0, 80, 0, 0, 78, 77, 0, 75, 0, 0, 0, 72, 0, 0, 0], 'bell'],
  canyon: [138, [[43, 1], [46, 0], [41, 0], [38, 0]], [67, 0, 74, 0, 72, 70, 0, 69, 70, 0, 0, 67, 65, 0, 0, 0, 69, 0, 72, 0, 77, 0, 74, 0, 66, 0, 69, 0, 74, 0, 0, 0], 'warm'],
  scrap: [132, [[40, 1], [40, 1], [43, 0], [38, 0]], [64, 0, 64, 67, 0, 64, 0, 71, 64, 0, 64, 69, 0, 67, 0, 0, 67, 0, 71, 0, 74, 0, 71, 0, 66, 0, 69, 0, 62, 0, 0, 0], 'low'],
  neon: [144, [[42, 1], [38, 0], [45, 0], [40, 0]], [73, 0, 78, 0, 76, 0, 73, 0, 74, 0, 0, 73, 69, 0, 0, 0, 76, 0, 81, 0, 80, 0, 76, 0, 75, 0, 0, 76, 71, 0, 0, 0], 'warm'],
  core: [198, [[45, 1], [41, 0], [38, 1], [40, 0]], [81, 0, 0, 80, 0, 0, 76, 0, 77, 0, 0, 0, 72, 0, 0, 0, 74, 0, 0, 77, 0, 0, 76, 0, 71, 0, 0, 68, 64, 0, 0, 0], 'bell'],
  cloud: [172, [[53, 0], [55, 0], [52, 1], [57, 1]], [77, 0, 81, 0, 84, 0, 0, 83, 79, 0, 0, 0, 74, 0, 0, 0, 76, 0, 79, 0, 83, 0, 0, 81, 76, 0, 72, 0, 0, 0, 0, 0], 'warm'],
  star: [206, [[49, 1], [45, 0], [52, 0], [47, 0]], [80, 0, 0, 0, 85, 0, 0, 0, 83, 0, 81, 0, 76, 0, 0, 0, 80, 0, 0, 0, 88, 0, 87, 0, 83, 0, 0, 0, 78, 0, 0, 0], 'bell'],
  origin: [190, [[48, 0], [55, 0], [57, 1], [53, 0]], [79, 0, 0, 84, 0, 0, 83, 0, 79, 0, 0, 74, 0, 0, 0, 0, 76, 0, 0, 81, 0, 0, 79, 0, 77, 0, 76, 0, 72, 0, 0, 0], 'bell'],
  race: [92, [[48, 0], [53, 0], [45, 1], [55, 0]], [72, 0, 76, 0, 79, 76, 0, 72, 77, 0, 81, 0, 84, 81, 0, 77, 76, 0, 72, 0, 76, 79, 0, 81, 79, 0, 83, 0, 86, 0, 83, 0], 'lead'],
  battle: [108, [[45, 1], [45, 1], [41, 0], [43, 0]], [69, 69, 0, 72, 69, 0, 76, 74, 72, 0, 74, 0, 71, 69, 0, 67, 77, 0, 76, 0, 72, 0, 69, 0, 74, 0, 71, 0, 79, 0, 76, 0], 'lead'],
  boss: [100, [[40, 1], [40, 1], [36, 0], [38, 0]], [76, 0, 75, 76, 0, 71, 0, 67, 76, 0, 78, 79, 0, 78, 74, 0, 72, 0, 76, 0, 79, 0, 84, 0, 81, 0, 78, 0, 74, 0, 75, 0], 'lead'],
  memory: [250, [[53, 0], [55, 0], [52, 1], [57, 1]], [84, 0, 0, 79, 0, 0, 76, 0, 83, 0, 0, 79, 0, 0, 74, 0, 79, 0, 0, 76, 0, 0, 71, 0, 72, 0, 0, 0, 0, 0, 0, 0], 'bell'],
  chase: [96, [[45, 1], [46, 0], [45, 1], [44, 0]], [69, 0, 69, 70, 0, 69, 0, 65, 70, 0, 70, 74, 0, 70, 0, 65, 76, 0, 75, 0, 74, 0, 72, 0, 71, 0, 68, 0, 71, 0, 76, 0], 'lead'],
};
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
let bus = null;
function getBus(a) { if (bus && bus.a === a) return bus.in; const i = a.createGain(), d = a.createDelay ? a.createDelay(1) : null; i.connect(a.destination); if (d) { const f = a.createGain(), l = a.createBiquadFilter(); d.delayTime.value = 0.31; f.gain.value = 0.34; l.type = 'lowpass'; l.frequency.value = 1700; i.connect(d); d.connect(l).connect(f); f.connect(d); f.connect(a.destination); } bus = { a, in: i }; return i; }
function voice(m, dur, type, vol, atk = 0.01) { const a = unlock(); if (!a) return; const t = a.currentTime + 0.02, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = hz(m); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(g).connect(getBus(a)); o.start(t); o.stop(t + dur + 0.05); }
const TONE = { warm: ['square', 0.013, 2.2], soft: ['triangle', 0.034, 4], bell: ['sine', 0.036, 6], low: ['triangle', 0.036, 3], lead: ['square', 0.018, 1.4] };
export function playBgm(name) {
  if (muted || (bgm && bgm.name === name)) return; stopBgm(); const t = TUNE[name]; if (!t) return; let i = 0; const s = t[0] / 1000, [ty, vol, hold] = TONE[t[3]], hard = t[3] === 'lead';
  bgm = { name, id: setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return; const [root, minor] = t[1][Math.floor(i / 8) % 4], k = i % 8, ch = [0, minor ? 3 : 4, 7, 12]; const m = t[2][i % 32];
    if (m) { voice(m, s * hold, ty, vol); if (t[3] === 'bell') voice(m + 12, s * 2, 'sine', vol * 0.25); }
    if (hard ? k % 2 === 0 || k === 3 : k === 0 || k === 5) voice(root - 12 + (k === 5 ? 7 : 0), s * (hard ? 1.2 : 4), 'triangle', 0.05); if (k === 0 && !hard) for (const c of ch.slice(0, 3)) voice(root + c, s * 8, 'triangle', 0.011, s * 2); if (Math.floor(i / 32) % 2 || hard) voice(root + 12 + ch[(i * 3) % 4], s * 1.2, 'square', 0.0045);
    if (hard) { if (k % 4 === 2) noise(0.09, { lp: 3200, vol: 0.035, rate: 1 }); if (k % 4 === 0) note(110, 0.1, { to: 42, type: 'sine', vol: 0.1 }); } i++;
  }, t[0]) };
}
export function stopBgm() { if (bgm) clearInterval(bgm.id); bgm = null; }
