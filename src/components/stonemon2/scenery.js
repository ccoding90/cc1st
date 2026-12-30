// 🌄 구역별 풍경 — 한 맵 안에서도 구역(area)이 바뀌면 하늘 · 먼 산 · 나무 · 빛이 함께 바뀐다. 모두 코드로 그린 도트
import { Px, C, mixc, ramp, noise, fbm, rnd, bayer } from './px.js';

export const LW = 768, LH = 320, GY = 224; // 배경 한 장의 크기, 땅 높이
// amb: 주변 빛(곱하기). cap: 땅 겉면, soil: 겉 → 속, sky/liq 등은 아래 그리기에서 쓴다
export const AREAS = {
  town: { name: 'GG타운', cap: ['#f0f59a', '#a8d858', '#5fae48', '#2f7a48'], soil: ['#d69a5c', '#a86c40', '#7c4a34', '#54303a', '#33202e'], amb: '#ffffff', air: 'pollen', fg: ['#1f4a3c', '#17362f'], deco: 'town', mist: '#ffe9b8' },
  ash: { name: '화염맵', cap: ['#e8a884', '#a06a62', '#6e4450', '#472c40'], soil: ['#84505a', '#5e3648', '#43273a', '#2c1a2c', '#1a1020'], amb: '#d8a8a8', air: 'ember', fg: ['#1a0c18', '#120812'], deco: 'ash', mist: '#ff7a3a' },
  wood: { name: '숨은 숲길', cap: ['#d8f08a', '#7cc45a', '#3f8f50', '#1f5f4a'], soil: ['#8a7450', '#645238', '#453a30', '#2c2a2c', '#1a1c24'], amb: '#c4dcd0', air: 'leaf', fg: ['#0d2a2a', '#081d20'], deco: 'wood', mist: '#d8f8b0' },
  hollow: { name: '버섯 동굴', cap: ['#8af0e0', '#3fa8b0', '#2a6a8c', '#24446c'], soil: ['#54608c', '#3c4470', '#2a2e54', '#1c1e3c', '#111228'], amb: '#4a5488', air: 'spark', fg: ['#0a0c20', '#070818'], deco: 'hollow', mist: '#5ad0e0', cave: 1 },
  mire: { name: '숨 막힌 늪', cap: ['#c8d070', '#7a8c4a', '#4c5e44', '#33403e'], soil: ['#6a5c5a', '#4c4250', '#362f42', '#242134', '#161524'], amb: '#a89cc0', air: 'spore', fg: ['#140f24', '#0e0a1a'], deco: 'mire', mist: '#b88ae0' },
  mother: { name: '어미나무', cap: ['#fff0a0', '#c8c850', '#7c9a44', '#456a40'], soil: ['#a88450', '#7c5c3c', '#584032', '#3a2a2c', '#221a22'], amb: '#f0dcb8', air: 'pollen', fg: ['#2a1c1c', '#1c1216'], deco: 'mother', mist: '#ffe08a' },
  snow: { name: '첫눈 언덕', cap: ['#ffffff', '#e4f0fc', '#b4cdec', '#8aa6d4'], soil: ['#7c8ec0', '#5c6ca4', '#434f86', '#2e3664', '#1e2246'], amb: '#d8d0f0', air: 'snow', fg: ['#1c2450', '#141a3c'], deco: 'snow', mist: '#ffc8d0' },
  crystal: { name: '잠든 동굴', cap: ['#ffffff', '#bdeeff', '#74bce8', '#4684c4'], soil: ['#4c74b4', '#365490', '#263a6c', '#1a264c', '#101832'], amb: '#5068a8', air: 'spark', fg: ['#0a1230', '#070c22'], deco: 'crystal', mist: '#8ae0ff', cave: 1 },
  pass: { name: '눈보라 고개', cap: ['#f4faff', '#c4d8f4', '#8aa4d4', '#5c74ac'], soil: ['#5a6a9c', '#424f80', '#303a64', '#202848', '#141a32'], amb: '#8c9ccc', air: 'blizzard', fg: ['#0e1430', '#0a0e24'], deco: 'pass', mist: '#7affd8' },
  castle: { name: '얼음성', cap: ['#f0f8ff', '#a8c0e8', '#7088c0', '#4a5c94'], soil: ['#64789c', '#48587e', '#343f62', '#232a48', '#161a30'], amb: '#7884b8', air: 'dust', fg: ['#0c1028', '#080b1c'], deco: 'castle', mist: '#a0c0ff', brick: 1 },
};
export const THEME_AREA = { village: 'town', volcano: 'ash', forest: 'wood', winter: 'snow' };

// ───── 공통 붓질 ─────
const sky = (P, cols, y0 = 0, y1 = 250, n = 22) => { const R = ramp(cols, n); for (let y = 0; y < LH; y++) { const v = Math.max(0, Math.min(0.9999, (y - y0) / (y1 - y0))) * (n - 1), i = Math.floor(v), f = v - i; for (let x = 0; x < LW; x++) P.d[y * LW + x] = R[Math.min(n - 1, i + (f > 0.2 + bayer(x, y) * 0.6 ? 1 : 0))]; } };
const stars = (P, n, seed, ymax, cols = ['#ffffff', '#b8c8ff', '#8a9ae0']) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const x = r() * LW, y = r() * ymax, c = C(cols[Math.floor(r() * cols.length)]); P.set(x, y, c); if (i % 11 === 0) { const d = C(cols[2]); P.set(x + 1, y, d); P.set(x - 1, y, d); P.set(x, y + 1, d); P.set(x, y - 1, d); } } };
const glow = (P, cx, cy, r, hex, k = 0.8) => { const c = C(hex); for (let y = Math.max(0, cy - r) | 0; y < Math.min(LH, cy + r); y++) for (let x = (cx - r) | 0; x < cx + r; x++) { const d = Math.hypot(x - cx, y - cy) / r; if (d >= 1) continue; const v = (1 - d) ** 1.7 * k, q = Math.floor(v * 7 + bayer(x, y)) / 7; if (q > 0) P.set(x, y, mixc(P.get(x, y), c, Math.min(1, q))); } };
const disc = (P, cx, cy, r, cols) => P.ell(cx, cy, r, r, (x, y, u, v) => P.tone(x, y, cols, 0.75 - u * 0.25 - v * 0.35 + (fbm(x / 9, y / 9, 5) - 0.5) * 0.5, 0.5));
const cloud = (P, cx, cy, w, R, seed) => { const r = rnd(seed), n = 5 + Math.floor(w / 16); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, h = Math.sin(k * Math.PI); P.clump(cx + (k - 0.5) * w, cy - h * w * 0.12 - r() * 4, w * 0.1 + h * w * 0.1 + r() * 5, w * 0.06 + h * w * 0.085 + r() * 3, R, { seed: seed + i, grain: 7, rough: 0.3, tex: 0.25, light: 0.62, flat: 0.5 }); } };
const ridgeY = (x, base, amp, s, k = 6) => base - (fbm((x / LW) * k, s * 3.1, s, k) - 0.5) * amp * 2 - (0.5 - Math.abs(noise((x / LW) * k * 3, s, s + 9, k * 3) - 0.5)) * amp * 0.9 - (0.5 - Math.abs(noise((x / LW) * k * 9, s, s + 8, k * 9) - 0.5)) * amp * 0.28 + amp * 0.4;
// 산: 왼쪽 빛을 받는 면과 그늘진 면, 눈 모자, 아래로 갈수록 안개
function mountains(P, base, amp, s, R, { k = 6, snow, haze, hz = 0.75, hh = 90 } = {}) {
  const H = haze && C(haze), S = snow && ramp(snow, 6);
  for (let x = 0; x < LW; x++) {
    const y0 = Math.round(ridgeY(x, base, amp, s, k)), sl = Math.max(-1, Math.min(1, (ridgeY(x + 9, base, amp, s, k) - ridgeY(x - 9, base, amp, s, k)) / 9));
    for (let y = y0; y < LH; y++) {
      const d = y - y0, f1 = noise(((x + d * 0.62) / LW) * 34, d / 60, s + 3, 34), f2 = noise(((x - d * 0.5) / LW) * 30, d / 60, s + 4, 30), v = 0.47 - sl * 0.22 * Math.max(0.15, 1 - d / 110) + (f1 - f2) * 0.75 + (fbm((x / LW) * 96, y / 9, s + 6, 96) - 0.5) * 0.3; const sn = S && d < 10 + fbm((x / LW) * 60, 1, s + 5, 60) * 46 - Math.max(0, base - amp * 0.2 - y0 < 0 ? 24 : 0);
      const T = sn ? S : R; let c = T[Math.max(0, Math.min(T.length - 1, Math.round((sn ? v * 0.9 + 0.2 : v) * (T.length - 1) + (bayer(x, y) - 0.5) * 0.5)))]; if (d < 1) c = T[T.length - 1];
      if (H) { const q = Math.floor(Math.min(1, d / hh) * hz * 8 + bayer(x, y)) / 8; if (q > 0) c = mixc(c, H, Math.min(1, q)); }
      P.d[y * LW + x] = c;
    }
  }
}
const mist = (P, y0, y1, hex, k = 0.7) => { const c = C(hex); for (let y = y0; y < Math.min(LH, y1); y++) for (let x = 0; x < LW; x++) { const i = y * LW + x; if (!P.d[i]) continue; const q = Math.floor(((y - y0) / (y1 - y0)) * k * 8 + (fbm((x / LW) * 12, y / 26, 41, 12) - 0.5) * 3 + bayer(x, y)) / 8; if (q > 0) P.d[i] = mixc(P.d[i], c, Math.min(1, q)); } };
// 나무 줄기: 껍질 결, 왼쪽 빛, 아래로 벌어지는 뿌리
function trunk(P, cx, y0, y1, w, R, { lean = 0, flare = 0.7, knots = 1, seed = 1 } = {}) {
  for (let y = y0; y <= y1; y++) { const t = (y - y0) / (y1 - y0), f = Math.max(0, (t - 0.72) / 0.28), hw = (w / 2) * (0.82 + t * 0.25 + f * f * flare * 1.7), x0 = cx + lean * (1 - t) + Math.sin(y / 31 + seed) * w * 0.06; for (let x = Math.floor(x0 - hw); x <= x0 + hw; x++) { const u = (x - x0) / hw, bark = noise(x / 2.2 + Math.sin(y / 17) * 0.8, y / 15, seed) - 0.5; P.tone(x, y, R, 0.55 - u * 0.4 + bark * 0.62 - (u > 0.8 ? 0.2 : 0) + (u < -0.82 ? 0.18 : 0), 0.35); } }
  for (let i = 0; i < knots; i++) { const ky = y0 + (y1 - y0) * (0.28 + 0.24 * i + ((seed * 13) % 17) / 60), kx = cx + ((seed * 7 + i * 5) % 5 - 2) * w * 0.07; P.ell(kx, ky, w * 0.13, w * 0.2, R[0]); P.ell(kx + 1, ky + 1, w * 0.07, w * 0.12, R[1]); }
}
function branch(P, x, y, dx, dy, w, R) { const n = Math.abs(dx) + Math.abs(dy); for (let i = 0; i <= n; i++) { const t = i / n, X = x + dx * t, Y = y + dy * t - Math.sin(t * 3.14) * n * 0.12, th = Math.max(1, w * (1 - t * 0.8)); for (let j = 0; j < th; j++) P.set(X, Y + j, R[Math.max(0, Math.round((1 - j / th) * (R.length - 2)))]); } }
function crown(P, cx, cy, r, R, seed, n = 9, sq = 0.62) { const q = rnd(seed), a = []; for (let i = 0; i < n; i++) { const t = q() * 6.28, d = Math.sqrt(q()) * r * 0.78; a.push([cx + Math.cos(t) * d * 1.15, cy + Math.sin(t) * d * sq, r * (0.36 + q() * 0.2)]); } a.sort((p, s) => s[1] - p[1]); a.reverse(); a.reverse(); for (const [x, y, s] of a) P.clump(x, y, s * 1.12, s * 0.86, R, { seed: seed + Math.round(x), light: 0.5 - ((y - cy) / r) * 0.32, tex: 0.72, grain: 2.6 }); }
function bushes(P, y, h, R, seed, n = 34) { const q = rnd(seed); for (let i = 0; i < n; i++) { const x = (i + q() * 0.8) * (LW / n), s = h * (0.55 + q() * 0.7); P.clump(x, y - s * 0.3, s * 1.25, s * 0.85, R, { seed: seed + i, tex: 0.75, grain: 2.6, light: 0.5 }); } P.rect(0, y, LW, LH - y, R[0]); }
function pine(P, x, y, h, R, S, seed) {
  P.rect(x - 1, y - 4, 3, 6, R[0]); const q = rnd(seed), tiers = Math.max(4, Math.round(h / 9));
  for (let t = tiers - 1; t >= 0; t--) { const ty = y - 4 - (h * (t + 0)) / tiers, tw = (h * 0.3) * (1 - t / (tiers + 0.6)) + 2, th = h / tiers + 4; for (let j = 0; j < th; j++) { const w = (tw * (j + 1)) / th; for (let i = -Math.ceil(w); i <= w; i++) { if (Math.abs(i) > w - (hash(i, t, seed) * 2.4)) continue; const edge = j > th - 3; if (edge && hash(i, t + 9, seed) < 0.4) continue; const Y = ty - th + j; const snow = S && (j < 2 + (1 - Math.abs(i) / (w + 1)) * 2.4 || (i < 0 && j < th * 0.55 && hash(i, j, seed) > 0.42)); if (snow) P.set(x + i, Y, S[Math.min(S.length - 1, Math.round((i < 0 ? 1 : 0.35) * (S.length - 1)))]); else P.tone(x + i, Y, R, 0.55 - (i / (w + 1)) * 0.4 + (q() - 0.5) * 0.35, 0.3); } } }
}
const hash = (a, b, s) => { const v = Math.sin(a * 12.9 + b * 78.2 + s * 3.7) * 43758.5; return v - Math.floor(v); };
function crystal(P, x, y, h, w, R, lean = 0) { for (let j = 0; j < h; j++) { const t = j / h, hw = t < 0.22 ? (t / 0.22) * w : w * (1 - (t - 0.22) * 0.12), X = x + lean * (1 - t) * h; for (let i = -hw; i <= hw; i++) { const u = i / (hw + 0.01); const v = u < -0.35 ? 0.86 - t * 0.3 : u < 0.25 ? 0.62 - t * 0.32 : 0.28 - t * 0.12; P.tone(X + i, y - h + j, R, v + (Math.abs(u + 0.35) < 0.14 ? 0.25 : 0), 0.35); } } }
function cavern(P, R, s, { top = 60, bot = 214, teeth = 26 } = {}) { // 동굴 벽: 천장 종유석과 바닥 석순
  for (let x = 0; x < LW; x++) { const a = fbm((x / LW) * 9, s, s, 9), k = Math.abs(noise((x / LW) * 46, s, s + 2, 46) - 0.5) * 2, t = top * (0.35 + a) + (1 - k) ** 3 * teeth, b = bot + 26 - a * 44 - (1 - Math.abs(noise((x / LW) * 40, 9, s + 4, 40) - 0.5) * 2) ** 3 * teeth * 1.2; for (let y = 0; y < LH; y++) { if (y > t && y < b) continue; const d = y <= t ? t - y : y - b; P.tone(x, y, R, 0.86 - Math.min(0.75, d / 26) + (fbm((x / LW) * 60, y / 12, s + 5, 60) - 0.5) * 0.5, 0.5); } }
}
function mushroom(P, x, y, h, w, cap, stem, seed) {
  for (let j = 0; j < h; j++) { const t = j / h, hw = Math.max(1, w * 0.11 * (1 + t * 0.7)), X = x + Math.sin(t * 2.2 + seed) * w * 0.08; for (let i = -hw; i <= hw; i++) P.tone(X + i, y - h + j, stem, 0.62 - (i / hw) * 0.35 + (t < 0.2 ? 0.3 : 0), 0.4); }
  const cy = y - h, ch = w * 0.42; for (let j = -ch; j <= 3; j++) { const t = (j + ch) / (ch + 3), hw = (w / 2) * Math.sqrt(1 - (1 - t) ** 2.2) + (j > 0 ? -j * 2 : 0); for (let i = -hw; i <= hw; i++) P.tone(x + i, cy + j, cap, 0.92 - t * 0.55 - (i / hw) * 0.24 + (hash(Math.round(i / 4), Math.round(j / 3), seed) > 0.82 ? 0.3 : 0), 0.4); } for (let i = -w * 0.36; i <= w * 0.36; i += 3) P.line(x + i, cy + 3, x + i * 0.5, cy + 6, stem[stem.length - 2]);
}

// ───── 구역별 그림 ───── [그리기, 시차] 의 목록. 뒤에서 앞으로
const L = {
  town: [
    [(P) => { sky(P, ['#3f8fd8', '#74bdec', '#b8e2ee', '#ffeec0', '#ffd49a'], 20, 236); glow(P, 560, 150, 130, '#fff6cc', 0.95); disc(P, 560, 146, 17, ramp(['#fff4c0', '#ffffff'], 4)); for (const [x, y, w, s] of [[90, 96, 120, 3], [330, 74, 90, 8], [470, 116, 70, 14], [680, 92, 130, 21]]) cloud(P, x, y, w, ramp(['#a8c4e4', '#dcebf4', '#fff8e8', '#ffffff'], 7), s); }, 0.03],
    [(P) => { mountains(P, 176, 34, 5, ramp(['#6f9cc4', '#8fb8cc', '#b4d4cc', '#d8e8cc'], 7), { haze: '#e4ecd0', hz: 0.8, hh: 60 }); }, 0.1],
    [(P) => { mountains(P, 206, 18, 21, ramp(['#4a9478', '#6cb07c', '#9ccc84', '#cce494'], 7), { k: 5, haze: '#d8eca8', hz: 0.45, hh: 70 }); const q = rnd(4); for (let i = 0; i < 40; i++) { const x = q() * LW, y = ridgeY(x, 206, 18, 21, 5) + 4 + q() * 14; crown(P, x, y, 7 + q() * 5, ramp(['#3c7c64', '#5c9c68', '#94c878'], 5), i * 3, 4); } }, 0.24],
    [(P) => { bushes(P, 232, 11, ramp(['#2f6e54', '#48905a', '#7cbc5c', '#c4e078'], 6), 9, 30); for (const [x, s, k] of [[92, 1, 0], [300, 1.15, 1], [512, 0.95, 2], [690, 1.1, 0]]) house(P, x, 230, s, k); const T = ramp(['#4a3034', '#7a4e3c', '#b07c50'], 5), F = ramp(['#1f5a4c', '#35804e', '#6cb450', '#b4dc64', '#f0f49a'], 8); for (const [x, r] of [[196, 30], [412, 36], [610, 28], [752, 32]]) { trunk(P, x, 170, 234, 9, T, { seed: x }); branch(P, x, 190, -16, -14, 4, T); branch(P, x, 184, 15, -16, 4, T); crown(P, x, 156, r, F, x, 14, 0.7); } }, 0.48],
  ],
  ash: [
    [(P) => { sky(P, ['#1c1030', '#3c1840', '#7a2444', '#c43c38', '#ff7a34', '#ffc060'], 10, 232); glow(P, 210, 206, 150, '#ffb050', 0.75); for (const [x, y, w, s] of [[120, 70, 190, 5], [420, 96, 230, 12], [650, 62, 160, 31], [300, 128, 150, 44]]) cloud(P, x, y, w, ramp(['#1e0e28', '#40183a', '#7c2c40', '#d05a3c'], 7), s); }, 0.03],
    [(P) => { volcanoPeak(P, 200, 86, 150, 7); volcanoPeak(P, 560, 116, 118, 15); mountains(P, 208, 16, 9, ramp(['#3a1430', '#54203a', '#7c3040', '#a84440'], 6), { haze: '#c84c38', hz: 0.55, hh: 60 }); }, 0.12],
    [(P) => { mountains(P, 222, 20, 33, ramp(['#200e22', '#34162c', '#4e2034', '#7a303a'], 6), { k: 7, haze: '#8a2c34', hz: 0.4, hh: 60 }); spires(P, 17, 14, ramp(['#200e22', '#3a182e', '#5e2638', '#a8483c'], 6)); }, 0.28],
    [(P) => { spires(P, 53, 9, ramp(['#120818', '#1f0f20', '#34182a', '#6a2c34'], 6), 1.7); bushes(P, 246, 9, ramp(['#120818', '#1c0e1e', '#2c1626'], 4), 71, 26); }, 0.5],
  ],
  wood: [
    [(P) => { sky(P, ['#0f3a44', '#1f6460', '#4c9a78', '#a4d088', '#ecf4ac'], 0, 214); glow(P, 330, 150, 170, '#fbffc8', 0.8); }, 0.03],
    [(P) => { trees(P, 11, 26, [5, 12], ['#5aa084', '#74b48c', '#9ccc98', '#cce8a8'], { canopy: 78, leaf: ['#4c9480', '#68b088', '#94cc90', '#d0eca0'], bush: 226, bh: 13 }); mist(P, 130, 236, '#dcf4b0', 0.75); }, 0.14],
    [(P) => { trees(P, 29, 15, [11, 20], ['#1f5450', '#2f6e5c', '#4c8e68', '#8cc484'], { canopy: 62, leaf: ['#1c5650', '#2f7a5c', '#58a464', '#a4d878'], bush: 230, bh: 15 }); mist(P, 170, 250, '#8cc890', 0.5); }, 0.3],
    [(P) => { trees(P, 47, 7, [26, 40], ['#0e2c34', '#163e40', '#235650', '#4c8a60'], { canopy: 44, leaf: ['#0f3438', '#184c46', '#2c6e50', '#5ca45c'], bush: 238, bh: 13, vines: 1 }); }, 0.54],
  ],
  hollow: [
    [(P) => { sky(P, ['#0c0e28', '#161a40', '#26306c', '#3a5490', '#2c3a70'], 0, 260); glow(P, 180, 170, 130, '#4ad0d8', 0.5); glow(P, 540, 150, 160, '#8a6ae8', 0.5); }, 0.04],
    [(P) => { cavern(P, ramp(['#1e2450', '#2c3870', '#3c5490', '#5c84b0'], 7), 13, { top: 92, bot: 200, teeth: 40 }); const q = rnd(3); for (let i = 0; i < 20; i++) { const x = i * 38 + q() * 20; mushroom(P, x, 222, 24 + q() * 34, 18 + q() * 16, ramp(['#345890', '#4a88b0', '#7cd0d0'], 6), ramp(['#2c3c74', '#4c6ca0', '#7cb0c8'], 5), i); } mist(P, 150, 240, '#4a78b0', 0.5); }, 0.16],
    [(P) => { const q = rnd(8); for (let i = 0; i < 9; i++) { const x = i * 86 + q() * 40, w = 46 + q() * 34, v = i % 3; mushroom(P, x, 240, 62 + q() * 66, w, ramp(v === 1 ? ['#4c2478', '#8a3cb8', '#d470e8', '#ffc0ff'] : ['#14507c', '#1f8aa8', '#4cd4d0', '#c8fff0'], 8), ramp(['#24285c', '#48548c', '#88a4c8', '#d0e8f0'], 6), i); glow(P, x, 240 - 80, 70, v === 1 ? '#c860f0' : '#40d8e0', 0.3); } mushrooms(P, 71, 40, 240); }, 0.34],
    [(P) => { cavern(P, ramp(['#0c0e26', '#141838', '#1e2650', '#30406c'], 6), 37, { top: 54, bot: 236, teeth: 46 }); }, 0.56],
  ],
  mire: [
    [(P) => { sky(P, ['#1c1638', '#3a2a5c', '#6a4a80', '#a87c94', '#d0b48c', '#c8c880'], 0, 240); glow(P, 520, 116, 120, '#f8f0b8', 0.7); disc(P, 520, 112, 24, ramp(['#c8b88c', '#f0e4b0', '#fffce0'], 6)); for (const [x, y, w, s] of [[140, 96, 200, 5], [410, 134, 180, 12], [660, 84, 190, 31]]) cloud(P, x, y, w, ramp(['#4c3a68', '#7c5c84', '#b48c98'], 6), s); }, 0.03],
    [(P) => { deadTrees(P, 5, 20, ramp(['#7c6488', '#98809a', '#b8a0a4'], 5), 0.8); bushes(P, 224, 8, ramp(['#7c6a88', '#94809a', '#b09ca0'], 5), 12, 40); mist(P, 140, 236, '#c8a8b0', 0.7); }, 0.14],
    [(P) => { deadTrees(P, 23, 11, ramp(['#3c3058', '#54426c', '#7c6084', '#a88894'], 6), 1.25); bushes(P, 232, 9, ramp(['#3a3058', '#4c4068', '#6c6078'], 5), 31, 34); mist(P, 176, 250, '#8c74a0', 0.6); }, 0.3],
    [(P) => { deadTrees(P, 61, 6, ramp(['#181230', '#241c40', '#383054', '#5c5070'], 6), 1.9); reeds(P, 246, 41, ramp(['#181230', '#2a2444', '#4a4860'], 5)); }, 0.54],
  ],
  mother: [
    [(P) => { sky(P, ['#2c5a6c', '#6c9c84', '#d0c884', '#ffdc88', '#fff0b8'], 0, 220); glow(P, 380, 130, 220, '#fffbd8', 0.9); }, 0.03],
    [(P) => { trees(P, 15, 14, [8, 14], ['#b89c60', '#ccb470', '#e4d08c', '#fff0b0'], { canopy: 70, leaf: ['#a8a060', '#c4bc68', '#e8d880', '#fff4b0'], bush: 226, bh: 12 }); mist(P, 120, 236, '#ffe8a8', 0.7); }, 0.12],
    [(P) => { const T = ramp(['#4a3038', '#704a40', '#9c7048', '#d0a45c', '#f8dc90'], 9); trunk(P, 384, -10, 250, 210, T, { flare: 0.62, knots: 2, seed: 3 }); for (const s of [-1, 1]) { branch(P, 384 + s * 86, 90, s * 190, -36, 40, T); branch(P, 384 + s * 80, 50, s * 130, -54, 28, T); } const F = ramp(['#4c6a44', '#7c9444', '#b8b84c', '#f0dc6c', '#fff8b8'], 9); for (let i = 0; i < 17; i++) crown(P, i * 46, 34 + ((i * 37) % 26), 38, F, i * 7, 10, 0.5); for (let i = 0; i < 26; i++) { const x = (i * 31 + 9) % LW, y = 62 + ((i * 47) % 46); for (let k = 0; k < y; k += 2) P.set(x + Math.sin(k / 9) * 1.5, 50 + k * 0.6, C('#a8b04c')); P.ell(x, 50 + y * 0.6, 3, 4, C('#fff4b0')); P.ell(x, 50 + y * 0.6, 1, 2, C('#ffffff')); } mist(P, 160, 250, '#f0c878', 0.55); }, 0.3],
    [(P) => { const T = ramp(['#2c1c26', '#4a2e30', '#6c4638', '#a47848'], 7), q = rnd(5); for (let i = 0; i < 7; i++) { const x = i * 110 + q() * 40, W = 50 + q() * 46, H = 26 + q() * 40, th = 8 + q() * 9, sk = q() * 0.7 + 0.6; for (let t = 0; t <= 1; t += 0.004) { const X = x + (t - 0.5) * W * 2 + Math.sin(t * 9 + i) * 4, Y = 248 - Math.sin(t ** sk * 3.14) * H - Math.sin(t * 17 + i) * 2, w = th * (0.55 + Math.abs(t - 0.45) * 1.3); for (let k = 0; k < w; k++) P.tone(X, Y + k, T, 0.86 - (k / w) * 0.72 + (noise(t * 26, k / 3, i) - 0.5) * 0.5, 0.4); } } bushes(P, 244, 9, ramp(['#38402c', '#5c6834', '#8c9040', '#ccc058'], 6), 8, 26); }, 0.52],
  ],
  snow: [
    [(P) => { sky(P, ['#1c2458', '#3c3c84', '#7c5ca4', '#c884ac', '#f4b8a8', '#ffe4b8'], 6, 226); stars(P, 90, 5, 90); glow(P, 250, 208, 150, '#fff0c8', 0.75); for (const [x, y, w, s] of [[120, 120, 160, 5], [470, 98, 190, 12], [690, 138, 120, 31]]) cloud(P, x, y, w, ramp(['#6c5498', '#a878a8', '#e8a8ac', '#ffe0c0'], 7), s); }, 0.03],
    [(P) => { mountains(P, 156, 54, 13, ramp(['#4c4c94', '#6c64a8', '#9c80b4', '#d4a4b8'], 7), { snow: ['#8c84c4', '#c8a8cc', '#ffd8cc', '#fff4e4'], haze: '#e0a8b8', hz: 0.75, hh: 80 }); }, 0.1],
    [(P) => { mountains(P, 206, 20, 27, ramp(['#54609c', '#7c88bc', '#b0b4d8', '#e4d8e8'], 7), { haze: '#c8b0d0', hz: 0.4, hh: 60 }); const q = rnd(6); for (let i = 0; i < 70; i++) { const x = q() * LW; pine(P, x, ridgeY(x, 206, 20, 27) + 5 + q() * 16, 14 + q() * 12, ramp(['#3c4484', '#54609c', '#7480b0'], 4), ramp(['#a4a8d4', '#f0dce4'], 3), i); } mist(P, 190, 250, '#c0acd4', 0.4); }, 0.24],
    [(P) => { const q = rnd(16); mountains(P, 234, 9, 41, ramp(['#6478b4', '#94a8d8', '#ccd8f4', '#ffffff'], 7), { k: 5 }); for (let i = 0; i < 17; i++) { const x = i * 45 + q() * 26; pine(P, x, 240 + q() * 5, 56 + q() * 44, ramp(['#1c2c5c', '#2c4478', '#44649c'], 5), ramp(['#7c9cd4', '#c8dcf8', '#ffffff'], 4), i * 5); } }, 0.5],
  ],
  crystal: [
    [(P) => { sky(P, ['#081030', '#102050', '#1c4080', '#2c68a8', '#1c3c78'], 0, 260); glow(P, 300, 160, 180, '#58c8f0', 0.55); glow(P, 660, 130, 110, '#8a90f8', 0.45); }, 0.04],
    [(P) => { const R = ramp(['#1c3c78', '#2c64a4', '#58a0d0', '#a8e4f4'], 8), q = rnd(9); for (let i = 0; i < 36; i++) crystal(P, i * 22 + q() * 12, 236, 50 + q() * 110, 7 + q() * 9, R, (q() - 0.5) * 0.35); cavern(P, ramp(['#142c60', '#1f4484', '#3468a8', '#5c9ccc'], 7), 21, { top: 84, bot: 222, teeth: 48 }); mist(P, 130, 240, '#3878b4', 0.5); }, 0.16],
    [(P) => { const q = rnd(19); for (let i = 0; i < 13; i++) { const x = i * 60 + q() * 34; for (let k = 0; k < 4; k++) crystal(P, x + (k - 1.5) * 13, 244, 36 + q() * 70 * (k % 2 ? 1 : 0.6), 5 + q() * 6, ramp(i % 4 === 2 ? ['#2c2c78', '#5c54b8', '#a89cf0', '#f4e8ff'] : ['#103c78', '#2078b8', '#60c8e8', '#e8ffff'], 9), (k - 1.5) * 0.18); } }, 0.34],
    [(P) => { cavern(P, ramp(['#081028', '#0f1c40', '#1a3060', '#345890'], 6), 45, { top: 50, bot: 238, teeth: 52 }); }, 0.56],
  ],
  pass: [
    [(P) => { sky(P, ['#070c28', '#101a48', '#1c3468', '#2c5480', '#4c7c98'], 0, 230); stars(P, 240, 15, 170); disc(P, 610, 88, 15, ramp(['#b8c8e8', '#f4f8ff', '#ffffff'], 5)); glow(P, 610, 88, 70, '#c8e0ff', 0.45); }, 0.03],
    [(P) => { mountains(P, 150, 66, 33, ramp(['#0f1c48', '#1c3064', '#2f4c80', '#5478a0'], 7), { k: 8, snow: ['#2f4c84', '#6488b8', '#b4d4ec', '#ecffff'], haze: '#3c6488', hz: 0.75, hh: 90 }); }, 0.1],
    [(P) => { mountains(P, 206, 36, 47, ramp(['#101a40', '#1c2c58', '#304878', '#5c78a0'], 7), { k: 9, snow: ['#40588c', '#7c98c4', '#c4dcf0'], haze: '#28446c', hz: 0.5, hh: 70 }); }, 0.24],
    [(P) => { const T = ramp(['#0c1230', '#182048', '#2c3868', '#5468a0'], 6), q = rnd(12); mountains(P, 238, 12, 57, ramp(['#1c2854', '#34487c', '#6480b0', '#a8c4e4'], 6), { k: 6 }); for (let i = 0; i < 9; i++) { const x = i * 86 + q() * 40; bent(P, x, 244, 50 + q() * 46, T, i); } }, 0.5],
  ],
  castle: [
    [(P) => { sky(P, ['#070c28', '#142050', '#284c80', '#58a098', '#a8e0c0'], 40, 240); stars(P, 200, 25, 180); }, 0.03],
    [(P) => { hall(P, 96, ramp(['#1c2450', '#2c3868', '#44548c', '#6c80b0'], 7), 1); }, 0.2],
    [(P) => { hall(P, 192, ramp(['#101636', '#1c2650', '#30406c', '#5c74a4'], 7), 0); }, 0.42],
  ],
};
function house(P, x, y, s, k) {
  const W = 25 * s, H = 24 * s, wall = ramp(['#8c5a50', '#c89c78', '#f0d4a4'], 6), roof = ramp(k === 1 ? ['#7c2c3c', '#c04c44', '#f08c5c', '#ffcc88'] : k === 2 ? ['#2c4c74', '#3c7898', '#70b4b4', '#c0e8c8'] : ['#7c4428', '#c07c38', '#ecb450', '#fff0a0'], 8), D = C('#4c2c34');
  for (let j = 0; j < H; j++) for (let i = -W; i <= W; i++) P.tone(x + i, y - j, wall, 0.62 - (i / W) * 0.28 - (j > H - 5 ? 0.4 : 0) + (noise((x + i) / 3, j / 1.5, 3) - 0.5) * 0.24, 0.4);
  for (const i of [-W, -W * 0.05, W]) P.rect(x + i - 1, y - H, 3, H, C('#6c4438')); P.rect(x - W, y - 1, W * 2, 2, C('#7c7480'));
  for (let j = 0; j < 30 * s; j++) { const w = (W + 8) * (1 - (j / (30 * s)) ** 1.5 * 0.86); for (let i = -w; i <= w; i++) { const row = Math.floor(j / 4); P.tone(x + i, y - H + 5 - j, roof, 0.66 - (i / w) * 0.3 - ((j % 4) === 0 ? 0.3 : 0) + (hash(Math.floor((i + row * 3) / 6), row, k) - 0.5) * 0.3, 0.3); } }
  P.rect(x + W * 0.4, y - H - 34 * s, 7, 16, C('#7c6068')); P.rect(x + W * 0.4 - 1, y - H - 34 * s, 9, 3, C('#a88c88'));
  P.ell(x - W * 0.5, y - 9 * s, 6, 9, D); P.rect(x - W * 0.5 - 6, y - 9 * s, 13, 9 * s, D); P.rect(x - W * 0.5 - 4, y - 9 * s, 9, 9 * s, C('#7c4c38')); P.rect(x + W * 0.32, y - 17 * s, 11, 10, D); P.rect(x + W * 0.32 + 1, y - 17 * s + 1, 9, 8, C('#ffe08a')); P.rect(x + W * 0.32 + 5, y - 17 * s + 1, 1, 8, D); P.rect(x + W * 0.32 + 1, y - 17 * s + 4, 9, 1, D);
}
function volcanoPeak(P, cx, top, w, s) {
  const R = ramp(['#240e2c', '#3c1636', '#5c223e', '#8c3a44'], 7); for (let y = top; y < LH; y++) { const t = (y - top) / 140, hw = 13 + t ** 1.35 * w; for (let x = Math.floor(cx - hw); x <= cx + hw; x++) { const u = (x - cx) / hw; P.tone(x, y, R, 0.42 - u * 0.36 + (fbm((x + (u < 0 ? 1 : -1) * (y - top) * 0.6) / 13, y / 24, s) - 0.5) * 0.9, 0.5); } }
  const hot = ramp(['#c02c2c', '#ff6a2c', '#ffc04c', '#fff4b8'], 6); for (const [o, a, len] of [[-3, 0.5, 112], [6, -0.7, 76], [-8, 1.3, 54]]) for (let y = 0; y < len; y++) { const x = cx + o + Math.sin(y / 11 + s + a) * 4 + (a * y) / 5, w2 = 2.6 - (y / len) * 1.8; for (let i = -w2; i <= w2; i++) P.tone(x + i, top + y, hot, 0.95 - (y / len) * 0.6 - Math.abs(i) * 0.2, 0.4); }
  for (let i = -13; i <= 13; i++) for (let j = 0; j < 4; j++) P.tone(cx + i, top + j - 1, hot, 0.95 - j * 0.16, 0.4); glow(P, cx, top, 62, '#ff9440', 0.6); for (let i = 0; i < 11; i++) P.clump(cx + i * 7 + Math.sin(i) * 7, top - 12 - i * 7, 11 + i * 2.4, 8 + i * 1.3, ramp(i < 3 ? ['#5c2038', '#c04c3c', '#ffa058'] : ['#2c1430', '#50203e', '#8c3444'], 6), { seed: s + i, grain: 5, tex: 0.5 });
}
function spires(P, s, n, R, k = 1) { const q = rnd(s); for (let i = 0; i < n; i++) { const x = (i + q() * 0.7) * (LW / n), h = (34 + q() * 50) * k, w = (6 + q() * 8) * k; for (let j = 0; j < h; j++) { const t = j / h, hw = 1 + t ** 1.6 * w, X = x + Math.sin(j / 13 + i) * 2 * k; for (let a = -hw; a <= hw; a++) P.tone(X + a, 246 - h + j, R, 0.55 - (a / hw) * 0.42 + (noise((X + a) / 3, j / 6, i) - 0.5) * 0.6 + (a < -hw + 1.2 ? 0.25 : 0), 0.4); } } }
function trees(P, s, n, [w0, w1], T, { canopy, leaf, bush, bh, vines }) {
  const q = rnd(s), R = ramp(T, 7), F = ramp(leaf, 8); const a = []; for (let i = 0; i < n; i++) a.push([(i + 0.15 + q() * 0.7) * (LW / n), w0 + q() * (w1 - w0)]);
  for (const [x, w] of a) { trunk(P, x, 0, 250, w, R, { seed: Math.round(x), lean: (q() - 0.5) * 20, knots: w > 18 && q() < 0.45 ? 1 : 0 }); if (w > 8) { const y = canopy + 20 + q() * 40; branch(P, x, y, -w * 1.8, -w * 1.1, w * 0.3, R); branch(P, x, y + 18, w * 1.9, -w * 1.2, w * 0.26, R); crown(P, x - w * 1.9, y - w * 1.2, w * 0.8, F, Math.round(x), 6); crown(P, x + w * 2, y + 14 - w * 1.2, w * 0.7, F, Math.round(x) + 5, 6); } }
  const m = Math.round(LW / (canopy * 0.42)); for (let i = 0; i < m; i++) crown(P, (i + q() * 0.6) * (LW / m), canopy * 0.42 + q() * canopy * 0.34, canopy * 0.52, F, s + i * 3, 8, 0.6); P.rect(0, 0, LW, canopy * 0.12, F[1]);
  if (vines) for (let i = 0; i < 26; i++) { const x = q() * LW, h = 30 + q() * 70; for (let k = 0; k < h; k++) { P.set(x + Math.sin(k / 12 + i) * 2, canopy * 0.7 + k, F[3]); if (k % 6 === 0) P.rect(x + Math.sin(k / 12 + i) * 2 + (k % 12 ? 1 : -2), canopy * 0.7 + k, 2, 2, F[5]); } }
  bushes(P, bush, bh, F.slice(0, 6), s + 90, Math.round(LW / (bh * 1.9)));
}
function deadTrees(P, s, n, R, k) { const q = rnd(s); for (let i = 0; i < n; i++) { const x = (i + 0.2 + q() * 0.6) * (LW / n), h = (70 + q() * 60) * Math.min(1.5, k), w = 6 * k + q() * 4 * k, d = q() < 0.5 ? -1 : 1; trunk(P, x, 240 - h, 244, w, R, { lean: d * 14 * k, flare: 1.3, seed: i + s, knots: k > 1 ? 1 : 0 }); for (let b = 0; b < 4; b++) { const y = 240 - h + 4 + b * h * 0.16, sd = b % 2 ? 1 : -1, l = (16 + q() * 20) * k, by = -l * (0.3 + q() * 0.6); branch(P, x + d * 14 * k * (1 - (y - 240 + h) / h), y, sd * l, by, w * 0.4, R); if (k > 1) for (let m = 0; m < 3; m++) { const mx = x + sd * l * (0.4 + m * 0.2), ml = 8 + q() * 16 * k; for (let j = 0; j < ml; j++) P.set(mx + Math.sin(j / 5) * 0.8, y + by * (0.4 + m * 0.2) - Math.sin((0.4 + m * 0.2) * 3.14) * (l + Math.abs(by)) * 0.12 + j, R[1 + (j % 3 === 0 ? 1 : 0)]); } } } }
function reeds(P, y, s, R) { const q = rnd(s); for (let i = 0; i < 90; i++) { const x = q() * LW, h = 10 + q() * 28; for (let j = 0; j < h; j++) P.set(x + (j / h) ** 2 * 5 * (i % 2 ? 1 : -1), y - j, R[1 + (i % 3)]); if (i % 3 === 0) P.rect(x + 4 * (i % 2 ? 1 : -1), y - h - 3, 2, 6, R[3]); } P.rect(0, y, LW, LH - y, R[0]); }
function mushrooms(P, s, n, y) { const q = rnd(s); for (let i = 0; i < n; i++) { const v = q(); mushroom(P, q() * LW, y, 7 + q() * 15, 8 + q() * 11, ramp(v < 0.4 ? ['#8a3cb8', '#f090ff'] : ['#1f8aa8', '#a0fff0'], 5), ramp(['#48548c', '#c0d8e8'], 4), i); } }
function bent(P, x, y, h, T, s) { for (let j = 0; j < h; j++) { const t = j / h, X = x - (1 - t) ** 2 * h * 0.5; const w = 1.4 + t * 4; for (let i = -w; i <= w; i++) P.tone(X + i, y - h + j, T, 0.5 - (i / w) * 0.4 + (noise((X + i) / 2, j / 7, s) - 0.5) * 0.5, 0.3); if (j % 9 === 4 && t < 0.75) { branch(P, X, y - h + j, -(16 + t * 18), 3 + t * 4, 3, T); branch(P, X, y - h + j + 3, 9 + t * 6, -3, 2, T); for (let k = 0; k < 14 + t * 14; k++) P.set(X - 2 - k, y - h + j + (k * (3 + t * 4)) / (16 + t * 18) - 1, C('#c8dcf4')); } } }
function hall(P, step, R, windows) { // 성 안: 기둥과 아치, 높은 창
  const D = R[0], Lc = R[R.length - 1]; for (let x = 0; x < LW; x++) { const cx = ((x + step / 2) % step) - step / 2, hw = step * (windows ? 0.23 : 0.33); for (let y = 0; y < LH; y++) { const top = windows ? 70 : 26, a = Math.abs(cx) / hw; const open = a < 1 && y > top + (1 - Math.sqrt(1 - a * a)) * hw * 1.25 && y < (windows ? 196 : 400); if (open) { if (windows) { const m = Math.abs(cx) < 1 || Math.abs(Math.abs(cx) - hw * 0.5) < 0.6 || (y - top) % 26 === 0; if (m) P.set(x, y, D); else if (y > 176) P.set(x, y, R[1]); } continue; } const edge = a < 1.14 && y > top - 6; const row = Math.floor(y / 11), br = y % 11 === 0 || (x + (row % 2) * 12) % 24 === 0; P.tone(x, y, R, (edge ? 0.86 : 0.42) - (br && !edge ? 0.2 : 0) + (fbm((x / LW) * 60, y / 14, 7, 60) - 0.5) * 0.4 - (cx > 0 && a < 1.14 ? 0.24 : 0) - (y > 210 ? 0.15 : 0), 0.4); } }
  for (let i = 0; i < LW / step; i++) { const px = i * step + step / 2; if (!windows) { for (let y = 0; y < 250; y++) for (let k = -13; k <= 13; k++) P.tone(px + k, y, R, 0.56 - (k / 13) * 0.42 + (Math.abs(k) % 6 === 0 ? -0.16 : 0.05), 0.3); for (const y of [22, 214]) for (let k = -17; k <= 17; k++) P.rect(px + k, y, 1, 7, k < 0 ? Lc : R[3]); P.rect(px - 20, 232, 41, 20, R[2]); P.rect(px - 20, 232, 41, 2, Lc); if (i % 2 === 0) { const B = ramp(['#28205c', '#4c3c94', '#8c80d8'], 5); for (let y = 0; y < 86; y++) for (let k = -10; k <= 10; k++) if (y < 74 + Math.abs(k) * 0) P.tone(px + k, 52 + y, B, 0.6 - k / 34 + Math.sin(k / 2.2) * 0.18, 0.3); P.rect(px - 11, 50, 23, 3, C('#d8c078')); P.ell(px, 86, 6, 6, C('#d8ecff')); P.ell(px, 86, 3, 3, C('#4c3c94')); } } }
  if (windows) { mist(P, 150, 250, '#5878ac', 0.35); }
}

// ───── 만들어 두고 다시 쓰기 ─────
const made = {}; const order = [];
export function layers(area) { // 아직 다 안 그려졌으면 지금 그린다
  let m = made[area]; if (!m) { m = made[area] = { out: [] }; } order.splice(order.indexOf(area) >>> 0, order.includes(area) ? 1 : 0); order.push(area); while (order.length > 6) delete made[order.shift()];
  while (m.out.length < L[area].length) warmOne(area); return m.out;
}
function warmOne(area) { const m = made[area] || (made[area] = { out: [] }); if (!order.includes(area)) order.push(area); const i = m.out.length; if (i >= L[area].length) return false; const P = new Px(LW, LH, true); L[area][i][0](P); m.out.push({ c: P.toCanvas(), par: L[area][i][1] }); return true; }
export const warmed = (area) => !!made[area] && made[area].out.length >= L[area].length;
// 맵에 나올 구역을 한 장씩 미리 그린다. 더 할 일이 없으면 false
export function warm(list) { for (const a of list) if (!warmed(a)) return warmOne(a); return false; }
