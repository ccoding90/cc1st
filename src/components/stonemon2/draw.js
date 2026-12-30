// 🖼️ 필드 그리기 — 낮은 해상도(도트 그대로)의 캔버스 한 장에 배경 · 지형 · 캐릭터 · 빛을 차례로 쌓는다
import { T, TS, ROWS, isSolid, isLiquid } from './stages.js';
import { tile, mon } from './sim.js';
import { SPECIES } from './species.js';
import { monsterCanvas } from './pixel.js';
import { tileImg, heroSprite, item, canvas } from './art.js';
import { Px, C, ramp, noise, mixc, bayer, hash2 } from './px.js';
import { AREAS, layers, LW } from './scenery.js';
import { chunk, CW, decoAt, GLOW, areaAt, foreground } from './terrain.js';
import { applyLight, vignette, lerpHex } from './light.js';
import { npcSprite } from './cast.js';

const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
const seats = {};
function seatOf(sid) { // 등 높이를 도트에서 직접 읽어 앉을 자리를 찾는다
  if (seats[sid]) return seats[sid];
  const c = monsterCanvas(sid), n = c.width, d = c.getContext('2d').getImageData(0, 0, n, n).data; const ys = [];
  for (const x of [11, 12, 13, 14]) for (let y = 0; y < n; y++) if (d[(y * n + x) * 4 + 3]) { ys.push(y); break; }
  ys.sort((a, b) => a - b); return (seats[sid] = Math.max(9, Math.min(22, ys[ys.length >> 1] ?? 16)));
}
// opt.n: 그림의 해상도(32 · 48 · 64), opt.size: 화면에 찍는 크기 (보통 n 과 같게)
export function drawMon(x, sid, cx, bottom, t, flip, opt = {}) {
  const n = opt.n || 32, c = monsterCanvas({ sid, n }, { frame: opt.still ? 0 : Math.floor(t / 28) % 2, white: opt.white, silhouette: opt.silhouette }), s = (opt.size || n) / n, w = n * s * (opt.sx || 1), h = n * s * (opt.sy || 1), top = Math.round(bottom - h + 1.5 * (h / 32));
  x.save(); if (flip) { x.translate(Math.round(cx + w / 2), top); x.scale(-1, 1); } else x.translate(Math.round(cx - w / 2), top); x.drawImage(c, 0, 0, Math.round(w), Math.round(h)); x.restore();
}
function sprite(x, c, cx, bottom, flip, sx = 1, sy = 1) { const w = Math.round(c.width * sx), h = Math.round(c.height * sy); x.save(); if (flip) { x.translate(Math.round(cx + w / 2), Math.round(bottom - h)); x.scale(-1, 1); } else x.translate(Math.round(cx - w / 2), Math.round(bottom - h)); x.drawImage(c, 0, 0, w, h); x.restore(); }
export const person = (x, who, cx, bottom, flip, t = 0) => sprite(x, npcSprite(who, Math.floor(t / 40) % 2), cx, bottom + 1, flip);

// ───── 물 · 용암 ───── 깊이에 따라 어두워지는 물결 그림을 미리 그려 둔다
const LIQ = { [T.LAVA]: ['#fff6b0', '#ffc04c', '#ff7a2c', '#d43c2c', '#86202c', '#4c1428'], [T.SWAMP]: ['#ecc0ff', '#a86cd8', '#7444a8', '#4c2c78', '#301c50', '#1c1234'], [T.COLD]: ['#f0ffff', '#84d0f4', '#4488cc', '#2c5c9c', '#1c3868', '#102040'], [T.WATER]: ['#f0ffff', '#7cd8f0', '#3c9cd4', '#2870ac', '#1c4c80', '#123058'] };
export const liquidColors = (t) => [LIQ[t][1], LIQ[t][2], LIQ[t][0]];
const lq = {};
function liquidTile(v, d, ph, f) {
  const k = `${v}|${d}|${ph}|${f}`; if (lq[k]) return lq[k]; const P = new Px(16, 16), R = ramp(LIQ[v], 16), a = (f / 8) * Math.PI * 2, hot = v === T.LAVA;
  for (let i = 0; i < 16; i++) { const wx = ph * 16 + i, w = 3 + Math.round(Math.sin((wx / 64) * Math.PI * 4 + a) * 1.2 + Math.sin((wx / 64) * Math.PI * 6 - a) * 0.8); for (let j = d ? 0 : w; j < 16; j++) { const y = d * 16 + j - (d ? 0 : 0), dep = (y - w) / 78; if (!d && j === w) { P.set(i, j, R[0]); continue; } if (!d && j < w + 2) { P.set(i, j, R[hot ? 2 : 3]); continue; } const n = noise((wx + Math.sin(a + y / 7) * 3) / 8, y / 4.5, 5, 8); let q = (hot ? 0.24 : 0.3) + dep * 0.72 + (n - 0.5) * (hot ? 0.36 : 0.16); if (!hot && n > 0.7 && dep < 0.4) q -= 0.16; if (hot && n > 0.66) q += 0.22; P.set(i, j, R[Math.max(1, Math.min(15, Math.round(q * 15 + (bayer(i, j) - 0.5) * 0.9)))]); } }
  return (lq[k] = P.toCanvas());
}
const depthOf = (g, tx, ty) => { let d = 0; while (d < 4 && (isLiquid(tile(g, tx, ty - d - 1)) || tile(g, tx, ty - d - 1) === T.FROZEN)) d++; return d; };

// ───── 물건 그림 ─────
const SLAB = { town: ['#6b4a34', '#b88c5c', '#e4c088'], ash: ['#3c2430', '#8c5c58', '#d49c84'], wood: ['#3c2c28', '#7c5c3c', '#8cc45c'], hollow: ['#1c2850', '#4c6ca0', '#7ce8e0'], mire: ['#2c2438', '#5c4c5c', '#9ca45c'], mother: ['#4c3028', '#a0743c', '#f0d870'], snow: ['#34508c', '#94bce4', '#ffffff'], crystal: ['#1c4480', '#68b4e4', '#e8fcff'], pass: ['#283868', '#7090c4', '#f0f8ff'], castle: ['#242c54', '#6c80b4', '#dce8ff'] };
const sc = {};
function slab(area, w, kind) { const k = `${area}|${w}|${kind}`; if (sc[k]) return sc[k]; const P = new Px(w + 2, 22), [d, m, l] = SLAB[area].map(C), R = [d, mixc(d, m, 0.5), m, mixc(m, l, 0.5), l], ice = ['snow', 'crystal', 'pass'].includes(area); const hgt = kind === 'log' ? 11 : 8;
  for (let i = 0; i < w; i++) { const b = hgt + (kind === 'log' ? 0 : Math.round(hash2(i >> 1, w, 3) * 4 - (i < 2 || i > w - 3 ? 4 : 0))); for (let j = 0; j < b; j++) { let v = 0.86 - (j / b) * 0.7 + (noise(i / 4, j / 2.4, w) - 0.5) * 0.5; if (j === 0) v = 1; if (kind === 'log' && !ice && area !== 'castle' && j % 4 === 3) v -= 0.25; if (area === 'castle' && (i % 12 === 0 || j === 5)) v -= 0.3; P.set(i, j, R[Math.max(0, Math.min(4, Math.round(v * 4 + (bayer(i, j) - 0.5) * 0.4)))]); } } if (kind === 'crumble') { for (const [a, n] of [[w * 0.3, 6], [w * 0.68, 7]]) { let X = a; for (let j = 1; j < n; j++) { P.set(X, j, d); X += hash2(j, w, 8) > 0.5 ? 1 : -1; } } } if (kind === 'log' && !ice && area !== 'castle') { P.ell(3, 5, 2.6, 5, C('#dcb47c')); P.ell(3, 5, 1.2, 2.6, C('#8c5c3c')); }
  P.outline(C('#1c1428')); return (sc[k] = P.toCanvas()); }
const small = {};
const once = (k, w, h, f) => small[k] || (small[k] = (() => { const P = new Px(w, h); f(P); return P.toCanvas(); })());
const shroomImg = () => once('shroom', 28, 20, (P) => { const M = ramp(['#8c2c8c', '#dc54b8', '#ff9cdc', '#fff0ff'], 7), S = ramp(['#8c84b0', '#e8dcf4'], 4); P.rect(10, 10, 8, 9, S[2]); P.rect(10, 10, 2, 9, S[3]); P.rect(16, 10, 2, 9, S[0]); for (let j = 0; j < 11; j++) { const hw = Math.sqrt(1 - ((10 - j) / 11) ** 2) * 13; for (let i = -hw; i <= hw; i++) P.tone(13.5 + i, 1 + j, M, 0.94 - j / 17 - i / 60, 0.3); } for (const [a, b, r] of [[8, 6, 2], [15, 4, 2.4], [21, 8, 1.6]]) P.ell(a, b, r, r * 0.8, C('#fff4ff')); P.outline(C('#3c1450')); });
const shardImg = () => once('shard', 15, 19, (P) => { const M = ramp(['#4c5cc8', '#7cc8f8', '#ecffff'], 6); for (let j = 0; j < 17; j++) { const hw = j < 6 ? j : (16 - j) * 0.56; for (let i = -hw; i <= hw; i++) P.set(7 + i, 1 + j, M[i < -hw * 0.3 ? 5 : i < hw * 0.3 ? 3 : 1]); } P.outline(C('#ffffff')); });
const goalImg = () => once('goal', 52, 62, (P) => { const S = ramp(['#2c2444', '#5c5484', '#9c94bc', '#e8e0f4'], 7); for (let j = 0; j < 60; j++) for (let i = 0; i < 48; i++) { const u = (i - 23.5) / 23.5, v = j < 24 ? Math.hypot(u, (24 - j) / 24) : Math.abs(u); if (v > 1 || v < 0.62) continue; const br = (j % 9 === 0 || (i + (Math.floor(j / 9) % 2) * 5) % 11 === 0) && j > 22; P.tone(i + 2, j + 1, S, 0.72 - u * 0.3 - (br ? 0.3 : 0) + (noise(i / 3, j / 3, 6) - 0.5) * 0.4, 0.3); } for (const [a, b] of [[25, 6], [8, 20], [42, 20], [6, 42], [44, 42]]) { P.rect(a - 1, b, 3, 4, C('#5ce8d0')); P.rect(a, b + 1, 1, 2, C('#ffffff')); } P.outline(C('#1c1428')); });
const iceStatue = (sid) => once(`ice${sid}`, 48, 52, (P) => { const m = monsterCanvas({ sid, n: 32 }), d = m.getContext('2d').getImageData(0, 0, 32, 32).data, I = ramp(['#2c64a8', '#68b4e4', '#bcecff', '#ffffff'], 8); for (let j = 0; j < 50; j++) { const hw = j < 9 ? 8 + j * 1.5 : 21 + Math.sin(j / 6) * 1.4; for (let i = -hw; i <= hw; i++) { const x = 24 + i, y = j + 1; let v = 0.52 - i / 70 + (noise(x / 7, (y + i) / 13, sid) - 0.5) * 0.4; if (Math.abs((x + y * 0.6) % 23) < 2) v += 0.24; const mx = Math.floor(x - 8), my = Math.floor(y - 17), o = (my * 32 + mx) * 4; if (mx >= 0 && my >= 0 && mx < 32 && my < 32 && d[o + 3]) P.set(x, y, mixc((0xff000000 | (d[o + 2] << 16) | (d[o + 1] << 8) | d[o]) >>> 0, C('#7cc0ec'), 0.5)); else P.tone(x, y, I, v, 0.4); if (i < -hw + 1.2) P.set(x, y, I[7]); } } });

// ───── 바람 · 눈 · 잎 ───── 구역마다 떠다니는 것
function air(x, VW, VH, g, kind, ox, oy, a, lights) {
  const t = g.t; x.globalAlpha = a; const wrap = (v, m) => ((v % m) + m) % m;
  if (kind === 'snow' || kind === 'blizzard') { const B = kind === 'blizzard', gs = B ? 1.6 + Math.abs(g.gust) * 3 : 0.35; for (let i = 0; i < (B ? 110 : 70); i++) { const z = 0.4 + (i % 5) * 0.22, s = z > 1 ? 2 : 1; x.fillStyle = z > 0.9 ? '#ffffff' : z > 0.6 ? '#d4e0f8' : '#9cb0dc'; x.fillRect(Math.round(wrap(i * 61.7 - t * gs * z * (g.gust > 0 ? -1 : 1) - ox * z * 0.8 + Math.sin(t / 40 + i) * 6, VW + 8) - 4), Math.round(wrap(i * 43.3 + t * (0.35 + z * 0.5) - oy * z * 0.5, VH + 6) - 3), B ? s + 1 : s, s); } }
  if (kind === 'ember') for (let i = 0; i < 38; i++) { const z = 0.5 + (i % 4) * 0.25, X = wrap(i * 71 + Math.sin(t / 30 + i) * 12 - ox * z, VW), Y = VH - wrap(i * 37 + t * (0.3 + z * 0.5), VH), fl = (t + i * 13) % 50 < 38; if (!fl) continue; x.fillStyle = i % 3 ? '#ff8c3c' : '#ffe08c'; x.fillRect(Math.round(X), Math.round(Y), z > 1 ? 2 : 1, z > 1 ? 2 : 1); if (i % 6 === 0) lights.push({ x: X, y: Y, r: 10, c: '#ff8c3c', a: 0.35, g: 0.5 }); }
  if (kind === 'leaf') for (let i = 0; i < 16; i++) { const z = 0.6 + (i % 3) * 0.3, X = wrap(i * 89 - t * 0.35 * z - ox * z, VW + 20) - 10, Y = wrap(i * 53 + t * 0.4 * z + Math.sin(t / 24 + i) * 8, VH + 10) - 5, r = Math.floor(t / 9 + i) % 4; x.fillStyle = ['#8cd45c', '#d8ec7c', '#5cac58'][i % 3]; x.fillRect(Math.round(X), Math.round(Y), r % 2 ? 3 : 2, r % 2 ? 1 : 2); }
  if (kind === 'leaf' || kind === 'pollen' || kind === 'spark' || kind === 'spore' || kind === 'dust') { const col = { leaf: '#f0ff9c', pollen: '#fff4b0', spark: '#8cf4ec', spore: '#e0a8ff', dust: '#c8d8ff' }[kind]; for (let i = 0; i < 26; i++) { const z = 0.5 + (i % 4) * 0.2, X = wrap(i * 97 + Math.sin(t / 60 + i * 2) * 26 - ox * z, VW), Y = wrap(i * 47 + Math.cos(t / 47 + i) * 18 - t * (kind === 'spore' ? 0.14 : 0.05), VH), p = (Math.sin(t / 26 + i * 1.7) + 1) / 2; if (p < 0.3) continue; x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), p > 0.75 && z > 0.8 ? 2 : 1, p > 0.75 && z > 0.8 ? 2 : 1); if (i % 5 === 0 && kind !== 'dust') lights.push({ x: X, y: Y, r: 12, c: col, a: 0.3 * p * a, g: 0.7 * p * a }); } }
  x.globalAlpha = 1;
}
function sunbeams(x, VW, VH, t, ox, col, a) { x.globalCompositeOperation = 'lighter'; x.fillStyle = col; for (let i = 0; i < 6; i++) { const X = ((i * 131 - ox * 0.22) % (VW + 220) + VW + 220) % (VW + 220) - 160, w = 14 + (i % 3) * 12, k = 0.5 + Math.sin(t / 90 + i * 2) * 0.5; for (let s = 0; s < 3; s++) { x.globalAlpha = a * k * (0.05 + s * 0.03); x.beginPath(); x.moveTo(X + s * 3, -4); x.lineTo(X + w - s * 3, -4); x.lineTo(X + w + VH * 0.52 - s * 3, VH); x.lineTo(X + VH * 0.52 - 12 + s * 5, VH); x.fill(); } } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
function aurora(x, VW, t, ox, a, y0 = 26) { x.globalCompositeOperation = 'lighter'; for (let b = 0; b < 3; b++) for (let i = 0; i < VW; i += 2) { const u = (i + ox * 0.05) / 90 + b * 2.1, y = y0 + b * 13 + Math.sin(u + t / 130) * 15 + Math.sin(u * 2.3 - t / 90) * 6, h = 26 + Math.sin(u * 1.7 + t / 70) * 14 + (hash(i >> 1, b) % 9), k = 0.5 + 0.5 * Math.sin(u * 0.8 + t / 110 + b); x.fillStyle = b === 1 ? '#7c6cf0' : b ? '#3cb8d8' : '#4cf0a8'; x.globalAlpha = a * k * 0.2; x.fillRect(i, Math.round(y), 2, Math.round(h)); x.globalAlpha = a * k * 0.26; x.fillRect(i, Math.round(y + h * 0.55), 2, Math.round(h * 0.45)); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }

// 배경 여러 겹을 카메라에 맞춰 깐다. 구역 경계에서는 두 풍경을 겹쳐 천천히 바꾼다
const LEAF = { wood: ['#1c5c48', '#12443c', '#0a2c30'], mother: ['#8c8034', '#5c5c2c', '#343c24'] };
export function drawBack(x, VW, VH, area, ox, oy, t, a = 1) {
  const oy0 = VH > 320 ? 320 - VH : Math.max(0, Math.min(320 - VH, 320 - VH * 0.98 - 14)); x.globalAlpha = a; const Ls = layers(area);
  for (let k = 0; k < Ls.length; k++) { const l = Ls[k], o = -Math.round((((ox * l.par) % LW) + LW) % LW), yy = Math.round(-(oy0 + (oy - oy0) * l.par)), y = VH > 320 ? yy : Math.min(0, yy); for (let i = o; i < VW; i += LW) { if (y > 0) { const leaf = LEAF[area]; if (k && !leaf && area !== 'ash') { x.save(); x.translate(0, y); x.scale(1, -1); x.drawImage(l.c, 0, 0, LW, y, i, 0, LW, y); x.restore(); } else if (!k || leaf) x.drawImage(l.c, 0, 0, LW, 1, i, 0, LW, y); } x.drawImage(l.c, i, y); } if (k === 0 && (area === 'pass' || area === 'castle')) { aurora(x, VW, t, ox, a, area === 'castle' ? 58 : 24); x.globalAlpha = a; } if (k === 1 && (area === 'wood' || area === 'mother')) { sunbeams(x, VW, VH, t, ox, area === 'wood' ? '#e8ffb0' : '#fff0b0', a); x.globalAlpha = a; } } x.globalAlpha = 1;
  if (VH > 320 && LEAF[area]) { const top = Math.round(-(oy0 + (oy - oy0) * 0.5)); x.globalAlpha = a; for (let r = 0; r < 3; r++) for (let i = -((Math.round(ox * (0.3 + r * 0.2))) % 24) - 24; i < VW + 24; i += 24) { const h = Math.max(0, top) + 34 - r * 22 + Math.round(Math.sin((i + Math.round(ox * (0.3 + r * 0.2))) * 0.9 + r * 2) * 7); if (h <= 0) continue; x.fillStyle = LEAF[area][r]; x.fillRect(i, 0, 24, h); x.fillRect(i + 3, h, 18, 4); x.fillRect(i + 7, h + 4, 9, 3); } x.globalAlpha = 1; } // 세로 화면 위쪽은 잎 그늘로 덮는다
}
export function blendAt(g, cx) { // 화면 가운데가 어느 구역인지, 옆 구역과 얼마나 섞을지
  const A = g.areas; let i = 0; for (let k = 0; k < A.length; k++) if (A[k].x * TS <= cx) i = k; const w = 110, L = A[i].x * TS, N = A[i + 1] && A[i + 1].x * TS; if (i > 0 && cx - L < w) return [A[i - 1].id, A[i].id, 0.5 + (cx - L) / w / 2]; if (N && N - cx < w) return [A[i].id, A[i + 1].id, 0.5 - (N - cx) / w / 2]; return [A[i].id, A[i].id, 1];
}

export function drawWorld(x, VW, VH, g, cam, fx, opt = {}) {
  const t = g.t, ox = Math.round(cam.x), oy = Math.round(cam.y), L = [], [A0, A1, mixK] = blendAt(g, ox + VW / 2), here = mixK > 0.5 ? A1 : A0;
  if (oy < 0) { x.fillStyle = '#0c0a1c'; x.fillRect(0, 0, VW, -oy + 1); }
  drawBack(x, VW, VH, A0 === A1 ? A1 : A0, ox, oy, t); if (A0 !== A1) drawBack(x, VW, VH, A1, ox, oy, t, mixK);
  x.save(); x.translate(-ox, -oy);
  const x0 = Math.max(0, Math.floor(ox / TS)), x1 = Math.min(g.w - 1, Math.floor((ox + VW) / TS)), y0 = Math.max(0, Math.floor(oy / TS)), y1 = Math.min(ROWS - 1, Math.floor((oy + VH) / TS));
  const vis = (e, m = 60) => e.x > ox - m - (e.w || 0) && e.x < ox + VW + m, light = (X, Y, r, c, a = 0.8, gl = 0.6) => L.push({ x: X - ox, y: Y - oy, r, c, a, g: gl });
  // 땅 (큰 나무와 장식 포함)
  for (let c = Math.floor(x0 / CW); c <= Math.floor(x1 / CW); c++) { const k = chunk(g, c); x.drawImage(k, c * CW * TS, 0); if (oy < 0) x.drawImage(k, 0, 0, k.width, 1, c * CW * TS, oy, k.width, -oy); }
  for (let tx = Math.max(0, x0 - 3); tx <= Math.min(g.w - 1, x1 + 3); tx++) { const d = decoAt(g, tx); if (d && GLOW[d.n]) { const [c, r] = GLOW[d.n], f = 0.86 + Math.sin(t / 11 + tx) * 0.1; light(d.x + (d.n === 'lamp' || d.n === 'lantern' ? 5 : 0), d.y - (d.n === 'lamp' ? 24 : d.n === 'lantern' ? 17 : 8), r * (d.n === 'candle' ? f + 0.1 : 1), c, 0.75 * f, 0.8); } const a = areaAt(g, tx); if (AREAS[a].cave && tx % 21 === 7) light(tx * TS + 8, 150, 70, '#4cc8d8', 0.35, 0.25); if (a === 'castle' && tx % 12 === 3) light(tx * TS, 110, 80, '#8cc0ff', 0.4, 0.2); }

  // 뒤쪽 물건
  for (const e of g.ents) {
    if (e.kind === 'vine' && vis(e, 100)) { const bx = e.x + 8, G = ['#1c4c40', '#3c8c4c', '#9cd85c']; x.fillStyle = '#3c2c28'; x.fillRect(bx - 34, e.y - 15, 68, 7); x.fillStyle = '#7c5c3c'; x.fillRect(bx - 34, e.y - 15, 68, 3); x.fillStyle = '#b48c58'; x.fillRect(bx - 34, e.y - 15, 68, 1); for (let i = 0; i < 11; i++) { x.fillStyle = G[i % 3]; x.fillRect(bx - 34 + i * 6, e.y - 17 + (i % 2) * 5, 9, 7 + (i % 4) * 2); } for (let k = 0; k <= e.len; k += 2) { const vx = bx + Math.sin(e.a) * k, vy = e.y + Math.cos(e.a) * k; x.fillStyle = k % 8 < 4 ? '#5cac58' : '#2c6c44'; x.fillRect(Math.round(vx) - 1, Math.round(vy), 3, 3); if (k % 14 === 0) { x.fillStyle = '#b8e47c'; x.fillRect(Math.round(vx) + (k % 28 ? 2 : -4), Math.round(vy), 3, 2); } } const ex = Math.round(bx + Math.sin(e.a) * e.len), ey = Math.round(e.y + Math.cos(e.a) * e.len); x.fillStyle = '#e8ff9c'; x.fillRect(ex - 3, ey, 7, 5); light(ex, ey, 26, '#d8ff8c', 0.5, 0.6); }
    if (e.kind === 'goal' && vis(e)) drawGoal(x, e, t, light);
    if (e.kind === 'flag' && vis(e)) drawFlag(x, e, t, light);
    if (e.kind === 'sign' && vis(e)) x.drawImage(item('sign'), Math.round(e.x + 1), e.y - 11);
    if (e.kind === 'frozen' && vis(e)) { x.drawImage(iceStatue(e.sid), Math.round(e.x - 16), e.y - 49); light(e.x + 8, e.y - 26, 40, '#9ce8ff', 0.6, 0.5); if ((t + e.id * 31) % 140 < 10) { x.fillStyle = '#ffffff'; x.fillRect(e.x + ((e.id * 7) % 20), e.y - 34, 1, 5); x.fillRect(e.x - 2 + ((e.id * 7) % 20), e.y - 32, 5, 1); } }
    if (e.kind === 'npc' && vis(e) && !e.gone) { const X = e.x + 8 + (e.walk || 0); if (e.fly) { const Y = e.y - e.fly + Math.sin(t / 16) * 4; sprite(x, npcSprite(e.who, Math.floor(t / 5) % 2), X, Y + 6, e.flip); light(X, Y, 62, '#ffe08c', 0.95, 0.9); } else sprite(x, npcSprite(e.who, Math.floor(t / (e.walk ? 8 : 40)) % 2), X, e.y + 1, e.walk ? false : e.flip); }
    if (e.kind === 'egg' && vis(e)) { x.fillStyle = '#2c2438'; x.fillRect(e.x - 5, e.y - 8, 26, 8); x.fillStyle = '#7c7494'; x.fillRect(e.x - 4, e.y - 7, 24, 7); x.fillStyle = '#c8c0dc'; x.fillRect(e.x - 4, e.y - 7, 24, 2); if (!e.done) { drawMon(x, e.sid, e.x + 8, e.y - 7, t + e.id * 9, true); light(e.x + 8, e.y - 20, 34, '#fff0b0', 0.3, 0.5); } else if (!e.s) x.drawImage(item('egg'), e.x, e.y - 21); }
  }
  // 스킬로 바뀌는 칸 · 물
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const v = tile(g, tx, ty); if (!v || v === T.SOLID || v === T.ICE) continue; const X = tx * TS, Y = ty * TS;
    if (isLiquid(v)) { const d = depthOf(g, tx, ty); x.drawImage(liquidTile(v, Math.min(4, d), tx % 4, Math.floor(t / 7) % 8), X, Y); if (d === 0) { if (v === T.LAVA) { if (tx % 2 === 0) light(X + 8, Y + 6, 46, '#ff8c3c', 0.75, 0.55); } else if (v === T.SWAMP && tx % 3 === 0) light(X + 8, Y + 6, 30, '#b06cf0', 0.45, 0.3); else if (v === T.COLD && tx % 3 === 0) light(X + 8, Y + 4, 30, '#5cb0f0', 0.4, 0.2); const k = (t + tx * 37) % 110; if ((v === T.LAVA || v === T.SWAMP) && k < 26 && tx % 3 === 0) { x.fillStyle = LIQ[v][1]; x.fillRect(X + 6, Y + 8 - Math.floor(k / 5), 3, 3); x.fillStyle = LIQ[v][0]; x.fillRect(X + 6, Y + 8 - Math.floor(k / 5), 1, 1); } } continue; }
    const th = here;
    if (v === T.PLAT) { if (tile(g, tx - 1, ty) !== T.PLAT) { let n = 1; while (tile(g, tx + n, ty) === T.PLAT) n++; x.drawImage(slab(areaAt(g, tx), n * 16, 'log'), X, Y); } if (tile(g, tx - 1, ty) !== T.PLAT && tx === x0) { /* 화면 왼쪽 끝 */ } else if (tx === x0) { let s = tx; while (tile(g, s - 1, ty) === T.PLAT) s--; let n = 1; while (tile(g, s + n, ty) === T.PLAT) n++; x.drawImage(slab(areaAt(g, s), n * 16, 'log'), s * TS, Y); } continue; }
    if (v === T.DUMMY) { if (tile(g, tx - 1, ty) !== T.DUMMY && tile(g, tx, ty + 1) !== T.DUMMY) x.drawImage(item('dummy'), X + 8, Y); if (tile(g, tx - 1, ty) !== T.DUMMY && tile(g, tx, ty + 1) === T.DUMMY) x.drawImage(tileImg('village', 'fence'), X + 8, Y); continue; }
    const k = { [T.ROCK]: 'rock', [T.ICEBLK]: 'iceblk', [T.THORN]: 'thorn', [T.SPIKE]: 'spike', [T.FENCE]: 'fence', [T.BRIDGE]: 'bridge', [T.FROZEN]: 'ice' }[v]; const life = v >= 30 ? g.temp.find((a) => a.x === tx && a.y === ty)?.life ?? 99 : 99; if (k && !(life < 60 && Math.floor(life / 5) % 2)) x.drawImage(tileImg('winter', k, k === 'thorn' ? hash(tx, ty) % 3 : 0), X, Y); if (v === T.ICEBLK && ty % 2 && tx % 2) light(X + 8, Y + 8, 26, '#9ce0ff', 0.4, 0.2); void th;
  }
  grass(x, g, x0, x1, t);
  // 앞쪽 물건
  for (const e of g.ents) {
    if (!vis(e, 120) && !e.list) continue; const ar = ['crumble', 'log'].includes(e.kind) ? areaAt(g, Math.floor((e.x0 ?? e.x) / TS)) : '';
    switch (e.kind) {
      case 'heart': if (!e.s) { const Y = Math.round(e.y - 12 + Math.sin(t / 14) * 2); x.drawImage(item('heart'), e.x + 4, Y); light(e.x + 8, Y + 4, 20, '#ff6c7c', 0.5, 0.7); } break;
      case 'shard': if (!e.s) { const Y = Math.round(e.y - 10 + Math.sin(t / 18) * 3), s = Math.abs(Math.cos(t / 34)); sprite(x, shardImg(), e.x + 8, Y + 19, false, 0.35 + s * 0.65); light(e.x + 8, Y + 9, 44, '#a0dcff', 0.8, 0.9); for (let i = 0; i < 3; i++) { const a = t / 20 + i * 2.1; x.fillStyle = '#e8fcff'; x.fillRect(Math.round(e.x + 8 + Math.cos(a) * 13), Math.round(Y + 9 + Math.sin(a) * 6), 1, 1); } } break;
      case 'shroom': { const q = e.t > 0 ? Math.sin((e.t / 22) * 3.14 * 3) * (e.t / 22) * 0.34 : Math.sin(t / 30 + e.id) * 0.03; sprite(x, shroomImg(), e.x + 8, e.y + 1, false, 1 + q * 0.5, 1 - q); light(e.x + 8, e.y - 9, 38, '#ff8cdc', 0.7, 0.7); break; }
      case 'crumble': if (e.s < 2 || e.t < 60) x.drawImage(slab(ar, e.w, 'crumble'), Math.round(e.x + (e.s === 1 ? (t % 4 < 2 ? 1 : -1) : 0)), Math.round(e.y)); break;
      case 'log': if (ar === 'castle') { x.fillStyle = '#6c80b4'; for (const o of [4, e.w - 6]) for (let k = 0; k < 160; k += 4) x.fillRect(Math.round(e.x + o), Math.round(e.y - k - 3), k % 8 ? 2 : 1, 3); } x.drawImage(slab(ar, e.w, 'log'), Math.round(e.x), Math.round(e.y)); break;
      case 'geyser': { const w = e.w; if (e.ice > 0) break; light(e.x + w / 2, e.y - (e.s === 2 ? e.h / 2 : 0), e.s === 2 ? 74 : 34, '#ff9c4c', 0.8, 0.8); if (e.s === 1) for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#ffe89c' : '#ff8c3c'; x.fillRect(Math.round(e.x + ((t * 3 + i * 11) % w)), Math.round(e.y - ((t * 2 + i * 7) % 18)), 2 + (i % 2), 2 + (i % 2)); } if (e.s === 2) { const h = e.h; for (let yy = 0; yy < h; yy += 2) { const s = Math.sin(yy / 6 + t / 3) * 2, n = 1 - (yy / h) * 0.25; for (const [c, p] of [['#c4302c', 0], ['#ff7a2c', 3], ['#ffc04c', 6], ['#fff6b0', w / 2 - 2]]) { x.fillStyle = c; x.fillRect(Math.round(e.x + w / 2 - (w / 2 - p) * n + s), Math.round(e.y - yy), Math.max(1, Math.round((w - p * 2) * n)), 2); } } for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#ffc04c' : '#ff7a2c'; const a = i * 0.7 + t / 5; x.fillRect(Math.round(e.x + w / 2 + Math.cos(a) * (w * 0.6)), Math.round(e.y - h - 2 + Math.sin(a) * 4), 4, 4); } } break; }
      case 'meteor': for (const r of e.list || []) { if (r.t < 34 || r.y < 30) { let gy = 0; for (let k = 5; k < ROWS; k++) if (isSolid(tile(g, Math.floor((r.tx - 20) / TS), k))) { gy = k * TS; break; } if (gy && t % 8 < 5) { x.fillStyle = '#ff5a3a'; x.fillRect(Math.round(r.tx - 34), gy - 2, 24, 2); light(r.tx - 22, gy, 24, '#ff5a3a', 0.6, 0.7); } } if (r.t >= 34) { light(r.x, r.y, 60, '#ff9c4c', 0.9, 0.9); for (let k = 1; k < 9; k++) { x.fillStyle = k < 3 ? '#fff0a0' : k < 5 ? '#ffb04c' : k < 7 ? '#ff6a2c' : '#a82c34'; const s = 10 - k; x.fillRect(Math.round(r.x + k * 3.2 - s / 2 + Math.sin(t / 2 + k)), Math.round(r.y - k * 7.6 - s / 2), s, s); } x.fillStyle = '#1c1024'; x.fillRect(Math.round(r.x) - 7, Math.round(r.y) - 5, 14, 11); x.fillRect(Math.round(r.x) - 5, Math.round(r.y) - 7, 10, 15); x.fillStyle = '#7c3c40'; x.fillRect(Math.round(r.x) - 5, Math.round(r.y) - 5, 10, 10); x.fillStyle = '#ffb04c'; x.fillRect(Math.round(r.x) - 5, Math.round(r.y) + 2, 10, 4); x.fillStyle = '#c86c54'; x.fillRect(Math.round(r.x) - 4, Math.round(r.y) - 5, 4, 3); } } break;
      case 'spore': drawSpore(x, e, t, light); break;
      case 'icicle': if (e.s < 3) { const j = e.s === 1 ? (t % 4 < 2 ? 1 : -1) : 0; for (let i = 0; i < 20; i++) { const w = Math.max(1, Math.round((1 - i / 20) * 9)), X = Math.round(e.x + 8 - w / 2 + j), Y = Math.round(e.y + i); x.fillStyle = '#74bce8'; x.fillRect(X, Y, w, 1); x.fillStyle = '#ecfcff'; x.fillRect(X, Y, Math.max(1, Math.round(w * 0.4)), 1); x.fillStyle = '#3c78b8'; x.fillRect(X + w - 1, Y, 1, 1); } if (e.s === 1) light(e.x + 8, e.y + 10, 24, '#ffffff', 0.7, 0.8); } break;
      case 'wild': if (!e.s) { drawMon(x, e.sid, e.x + 8, e.y, t + e.id * 13, true); light(e.x + 8, e.y - 16, 44, '#fff0c0', 0.6, 0.35); if (t % 90 < 45) x.drawImage(item('heart'), e.x + 5, e.y - 44 + Math.round(Math.sin(t / 10))); } break;
      case 'trainer': if (!e.done || (e.s < 60 && !e.stay) || (e.stay && !e.left)) { const dx = e.done && !e.stay ? e.s * 1.6 : 0; x.globalAlpha = e.done && !e.stay ? 1 - e.s / 60 : 1; const who = e.who || 'rider'; sprite(x, npcSprite(who, Math.floor(t / 36) % 2), e.x + 8 + dx, e.y + 1, !dx); if (!e.done) { const n = e.boss ? 64 : 32; drawMon(x, e.sid, e.x + (e.boss ? 52 : 36), e.y, t, true, { n }); light(e.x + 30, e.y - 24, e.boss ? 100 : 64, e.boss ? '#ffd8b0' : '#fff0d0', 0.7, 0.25); } x.globalAlpha = 1; } break;
      default: break;
    }
  }
  for (const s of g.shots) { x.fillStyle = '#d43c2c'; x.fillRect(Math.round(s.x) - 6, Math.round(s.y) - 4, 11, 9); x.fillStyle = '#ffb04c'; x.fillRect(Math.round(s.x) - 4, Math.round(s.y) - 3, 8, 7); x.fillStyle = '#fff6c0'; x.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 4, 4); for (let k = 1; k < 5; k++) { x.fillStyle = k < 3 ? '#ff8c3c' : '#a82c34'; x.fillRect(Math.round(s.x - Math.sign(s.vx) * k * 5), Math.round(s.y - 1 + Math.sin(t + k) * 2), 5 - k, 5 - k); } light(s.x, s.y, 66, '#ffa04c', 1, 1); }
  if (!opt.noHero) drawPlayer(x, g, light);
  if (opt.lumi) { const p = g.p, m = opt.lumi, tx2 = p.x + p.w / 2 - p.face * 20, ty2 = p.y - 12; if (Math.abs(m.x - tx2) > 260) { m.x = tx2; m.y = ty2; } if (m.t !== t) { m.x += (tx2 - m.x) * 0.07; m.y += (ty2 - m.y) * 0.07; m.t = t; } const Y = m.y + Math.sin(t / 15) * 4; sprite(x, npcSprite('lumi', Math.floor(t / 5) % 2), m.x, Y + 6, p.face < 0); light(m.x, Y, AREAS[here].cave ? 108 : 64, '#ffe8a8', 1, 0.75); if (t % 6 === 0 && fx) fx.push({ x: m.x, y: Y + 4, vx: 0, vy: 0.25, g: 0, life: 26, c: '#ffe89c', s: 1 }); }
  { const p = g.p; light(p.x + p.w / 2, p.y + p.h / 2, 56, '#fff0d8', 0.55, 0); }
  drawFx(x, fx);
  for (const e of g.ents) if (e.kind === 'chase' && e.s === 1) drawChase(x, e, t, oy, VH, light);
  // 물 위에 비친 모습
  x.restore(); reflect(x, opt.cv, VW, VH, g, ox, oy, x0, x1);
  if (A0 !== A1 && AREAS[A0].air !== AREAS[A1].air) { air(x, VW, VH, g, AREAS[A0].air, ox, oy, 1 - mixK, L); air(x, VW, VH, g, AREAS[A1].air, ox, oy, mixK, L); } else air(x, VW, VH, g, AREAS[A1].air, ox, oy, 1, L);
  if (g.gust) { x.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { x.globalAlpha = Math.min(0.55, Math.abs(g.gust) * (0.25 + (i % 4) * 0.12)); const sp = 6 + (i % 4) * 2, a = (((i * 97 + t * sp * Math.sign(g.gust)) % (VW + 60)) + VW + 60) % (VW + 60) - 40; x.fillRect(Math.round(a), Math.round((i * 53 + Math.sin(t / 20 + i) * 8) % VH), 16 + (i % 5) * 9, 1); } x.globalAlpha = 1; }
  const amb = lerpHex(AREAS[A0].amb, AREAS[A1].amb, mixK); applyLight(x, VW, VH, amb, L, { glow: 0.34 });
  const F = foreground(here), fo = -Math.round((((ox * 1.45) % 640) + 640) % 640); x.globalAlpha = A0 === A1 ? 1 : Math.abs(mixK - 0.5) * 2; if (!opt.noFg) for (let i = fo; i < VW; i += 640) x.drawImage(F, i, VH - 44 + Math.round((60 - oy) * 0.35)); x.globalAlpha = 1;
  vignette(x, VW, VH, AREAS[here].cave || here === 'castle' || here === 'pass' ? 0.85 : 0.6);
}
function grass(x, g, x0, x1, t) { // 바람과 발걸음에 눕는 풀
  const C2 = { town: ['#4c9c4c', '#8ccc58', '#d8f08c'], wood: ['#2c7a54', '#5cac58', '#b8e47c'], mire: ['#4c5c4c', '#7c8c50', '#a8b068'], mother: ['#849440', '#c4bc4c', '#fff09c'], hollow: ['#2c6c8c', '#4cb4b8', '#a0f8e8'] }; const p = g.p, px = p.x + p.w / 2;
  for (let tx = x0; tx <= x1; tx++) { const c = C2[areaAt(g, tx)]; if (!c) continue; for (let ty = 5; ty < ROWS; ty++) { if (tile(g, tx, ty) !== T.SOLID) continue; if (tile(g, tx, ty - 1)) break; for (let i = 0; i < 5; i++) { const h = hash(tx * 5 + i, ty), H = 2 + (h % 5), X = tx * TS + i * 3 + (h % 3), d = X - px, near = Math.abs(d) < 15 && Math.abs(p.y + p.h - ty * TS) < 6 ? (d < 0 ? -1 : 1) * (1 - Math.abs(d) / 15) * 4 : 0, s = Math.sin(t / 22 + X / 26) * 1.3 + near; x.fillStyle = c[h % 3]; for (let k = 0; k < H; k++) x.fillRect(Math.round(X + (s * k * k) / (H * H)), ty * TS - k, 1, 1); } break; } }
}
function reflect(x, cv, VW, VH, g, ox, oy, x0, x1) {
  if (!cv) return; for (let tx = x0; tx <= x1; tx++) for (let ty = 8; ty < ROWS; ty++) { const v = tile(g, tx, ty); if (isSolid(v)) break; if (!isLiquid(v)) continue; if (v === T.LAVA) break; let n = 1; while (tx + n <= x1 && tile(g, tx + n, ty) === v && !isLiquid(tile(g, tx + n, ty - 1))) n++; const Y = ty * TS - oy + 6, X = Math.max(0, tx * TS - ox), W = Math.min(VW, (tx + n) * TS - ox) - X, h = Math.min(26, VH - Y, Y); if (h > 4 && W > 0) { x.save(); x.globalAlpha = v === T.SWAMP ? 0.16 : 0.26; for (let k = 0; k < h; k += 2) { const s = Math.round(Math.sin(k / 3 + g.t / 14) * (0.6 + k / 14)); x.drawImage(cv, Math.max(0, X + s), Y - 4 - k * 1.4, W, 2, X, Y + k, W, 2); } x.restore(); } tx += n - 1; break; }
}
function drawFlag(x, e, t, light) { // 깃발: 켜지면 등불이 함께 켜진다
  const X = e.x, Y = e.y; x.fillStyle = '#1c1428'; x.fillRect(X + 5, Y - 42, 5, 42); x.fillStyle = '#8c5c40'; x.fillRect(X + 6, Y - 41, 3, 41); x.fillStyle = '#dcb47c'; x.fillRect(X + 6, Y - 41, 1, 41); x.fillStyle = '#5c5470'; x.fillRect(X + 1, Y - 4, 13, 4); x.fillStyle = '#a89cc0'; x.fillRect(X + 1, Y - 4, 13, 1); x.fillStyle = '#ffd86c'; x.fillRect(X + 5, Y - 45, 5, 4);
  const y = e.on ? Y - 39 : Y - 20; for (let i = 0; i < 20; i++) { const w = Math.round(Math.sin(i / 3.4 - t / 8) * (e.on ? 2.2 * (i / 20 + 0.2) : 0.4)), h = 14 - Math.floor(i / 5) - (i > 15 ? (i % 2) * 2 : 0); x.fillStyle = e.on ? '#c8342c' : '#5c5470'; x.fillRect(X + 10 + i, y + w, 1, h); x.fillStyle = e.on ? (Math.sin(i / 3.4 - t / 8) > 0.2 ? '#ff9c54' : '#f0603c') : '#8c84a4'; x.fillRect(X + 10 + i, y + w, 1, h - 3); if (e.on && i > 5 && i < 12) { x.fillStyle = '#fff4c8'; x.fillRect(X + 10 + i, y + w + 4, 1, 4); } }
  if (e.on) light(X + 8, Y - 38, 58 + Math.sin(t / 9) * 3, '#ffc070', 0.85, 0.7);
}
function drawGoal(x, e, t, light) {
  const X = e.x - 10, Y = e.y - 61, cx = X + 26, cy = Y + 34; x.fillStyle = '#0c1030'; x.fillRect(X + 11, Y + 20, 30, 41); x.fillRect(X + 15, Y + 13, 22, 10); const c = ['#5ce8d0', '#c8fff4', '#6c8cff', '#a86cf0']; for (let i = 0; i < 64; i++) { const a = i * 0.62 + t / 26, r = ((i * 1.7 + t / 5) % 26), px = cx + Math.cos(a) * r * 0.56, py = cy + Math.sin(a) * r; x.fillStyle = c[i % 4]; const s = r < 9 ? 3 : 2; if (py < Y + 60) x.fillRect(Math.round(px), Math.round(py), s, s); }
  x.drawImage(goalImg(), X, Y); light(cx, cy, 88 + Math.sin(t / 20) * 5, '#6cf0dc', 0.95, 0.8);
}
function drawSpore(x, e, t, light) {
  x.fillStyle = '#f4e8d8'; x.fillRect(e.x + 5, e.y - 9, 6, 9); x.fillStyle = '#c8b0b8'; x.fillRect(e.x + 9, e.y - 9, 2, 9); const sw = e.k > 70 && e.k < 95 ? Math.sin(t / 2) : 0; for (const [a, b, w, h, c] of [[-2, 14, 20, 6, '#4c1c68'], [-1, 16, 18, 7, '#8c3cb4'], [1, 18, 14, 4, '#c878e8'], [3, 17, 4, 2, '#f8d8ff'], [10, 15, 3, 2, '#f8d8ff']]) { x.fillStyle = c; x.fillRect(Math.round(e.x + a + sw), e.y - b, w, h); }
  light(e.x + 8, e.y - 12, 22 + e.r * 0.8, '#d070ff', 0.6, 0.5); if (e.r > 2) for (let i = 0; i < 44; i++) { const a = i * 2.4 + t / 46, q = e.r * Math.sqrt(((i * 37) % 44) / 44); x.globalAlpha = 0.3 + (i % 3) * 0.12; x.fillStyle = i % 4 === 0 ? '#f0c0ff' : i % 3 ? '#9c4cd0' : '#c47cf0'; const s = 4 + (i % 4) * 2; x.fillRect(Math.round(e.x + 8 + Math.cos(a) * q - s / 2), Math.round(e.y - 14 + Math.sin(a) * q - s / 2), s, s); } x.globalAlpha = 1;
}
function drawChase(x, e, t, oy, VH, light) { // 밀려오는 안개 · 눈사태
  const snow = e.look === 'snow', F = snow ? ['#5c74ac', '#94b0dc', '#d4e4fa', '#ffffff'] : ['#1c1030', '#3c1c58', '#6c3494', '#b46ce0']; x.fillStyle = F[0]; x.fillRect(e.cx - 700, oy, 660, VH);
  for (let l = 0; l < 4; l++) { x.fillStyle = F[l]; x.globalAlpha = snow ? 1 : 0.9 - l * 0.16; for (let i = 0; i < 24; i++) { const y = oy + (i / 23) * VH, r = 26 - l * 5 + (hash(i, l) % 11), X = e.cx - 46 + l * 11 + Math.sin(t / (13 - l) + i * 1.9 + l) * 9 - (snow ? (1 - (y - oy) / VH) * 44 : 0); const n = Math.floor(r / 3); for (let k = -n; k <= n; k++) { const w = Math.sqrt(1 - (k / (n + 1)) ** 2) * r; x.fillRect(Math.round(X - w), Math.round(y + k * 3), Math.round(w * 2), 3); } } } x.globalAlpha = 1;
  for (let i = 0; i < 16; i++) { x.fillStyle = F[2 + (i % 2)]; x.fillRect(Math.round(e.cx + ((i * 23 + t * 2) % 60) - 10), Math.round(oy + ((i * 61 - t * (snow ? -2 : 1)) % VH + VH) % VH), 2 + (i % 3), 2 + (i % 3)); } light(e.cx - 10, oy + VH * 0.6, 110, snow ? '#c8e0ff' : '#a050e0', 0.7, 0.3);
}
function drawScarf(x, g, nx, ny) { // 바람에 날리는 목도리
  const p = g.p; let s = g.scarf; if (!s || Math.abs(s[0][0] - nx) > 80) s = g.scarf = Array.from({ length: 8 }, (_, i) => [nx - p.face * i * 2, ny + i]);
  if (g.scarfT !== g.t) { g.scarfT = g.t; s[0][0] = nx; s[0][1] = ny; for (let i = 1; i < s.length; i++) { const a = s[i], b = s[i - 1]; a[0] += -p.face * 0.5 - p.vx * 0.16 + (g.gust || 0) * 1.1; a[1] += 0.62 + Math.sin(g.t / 6 + i) * 0.34 - Math.min(1.1, Math.abs(p.vx) * 0.3) - p.vy * 0.05; const dx = a[0] - b[0], dy = a[1] - b[1], d = Math.hypot(dx, dy) || 1; if (d > 2.5) { a[0] = b[0] + (dx / d) * 2.5; a[1] = b[1] + (dy / d) * 2.5; } } }
  for (let i = s.length - 1; i > 0; i--) { x.fillStyle = '#7c1c2c'; x.fillRect(Math.round(s[i][0]) - 1, Math.round(s[i][1]), 3, 4); } for (let i = s.length - 1; i > 0; i--) { x.fillStyle = i % 3 ? '#e8483c' : '#ff8c5c'; x.fillRect(Math.round(s[i][0]) - 1, Math.round(s[i][1]), 3, 2); }
}
function drawPlayer(x, g, light) {
  const p = g.p, cx = p.x + p.w / 2, b = p.y + p.h, flip = p.face < 0; if (p.inv > 0 && p.freeze < 900 && Math.floor(p.inv / 4) % 2 && p.hurt <= 0) return;
  if (p.surf > 0) { for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#9ce4ff'; x.fillRect(Math.round(cx - 22 + i * 7), Math.round(b - 1 + Math.sin(g.t / 4 + i) * 2), 6, 3); } light(cx, b, 40, '#7cd4ff', 0.6, 0.5); }
  // 땅 그림자
  if (p.ground) { x.globalAlpha = 0.3; x.fillStyle = '#0c0818'; x.fillRect(Math.round(cx - (p.ride ? 11 : 6)), Math.round(b), p.ride ? 22 : 12, 2); x.globalAlpha = 1; }
  // 착지하면 납작, 뛰면 길쭉
  if (g.sqT !== g.t) { g.sqT = g.t; const was = g.wasG; if (p.ground && !was) g.sq = Math.min(1, (g.lastVy || 0) / 6); if (!p.ground && was && p.vy < -3) g.sq = -0.8; g.sq = (g.sq || 0) * 0.8; g.wasG = p.ground; g.lastVy = p.vy; } const q = g.sq || 0, sx = 1 + q * 0.16, sy = 1 - q * 0.16;
  if (p.ride && mon(g)) {
    const sid = mon(g).sid, moving = Math.abs(p.vx) > 0.2 && p.ground, bob = moving ? Math.floor(p.run / 9) % 2 : 0, seat = seatOf(sid), isAir = !p.ground;
    if (p.dash > 0) for (let k = 1; k < 5; k++) { x.globalAlpha = 0.3 - k * 0.055; drawMon(x, sid, cx - p.face * k * 11, b - bob, g.t, flip, { still: true, white: k > 2 }); x.globalAlpha = 1; }
    const seatX = SPECIES[sid].arch === 'sauropod' ? 2 : 3, hx = cx - p.face * seatX, hb = b - 32 + 1.5 + seat + 6 - bob + (1 - sy) * 14; drawScarf(x, g, hx - p.face * 4, hb - 9);
    sprite(x, heroSprite('ride'), hx, hb, flip); drawMon(x, sid, cx, b - bob, p.glide || isAir ? g.t * 2.4 : moving ? p.run * 2.2 : g.t, flip, { sx, sy });
    if (p.shield > 0) { const bl = p.shield < 40 && g.t % 8 < 4; light(cx, b - 17, 46, '#ffe08c', 0.7, 0.7); for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283 + g.t / 60; x.fillStyle = bl || i % 5 === 0 ? '#ffffff' : '#ffd86c'; x.fillRect(Math.round(cx + Math.cos(a) * 23) - 1, Math.round(b - 17 + Math.sin(a) * 23) - 1, 2, 2); } x.globalAlpha = 0.14; x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(Math.round(cx), Math.round(b - 17), 22, 0, 6.3); x.fill(); x.globalAlpha = 1; }
    return;
  }
  let n = 'idle'; if (p.hurt > 0) n = 'hurt'; else if (p.hang || p.vine >= 0) n = 'hang'; else if (!p.ground) n = p.vy < 0 ? 'jump' : 'fall'; else if (Math.abs(p.vx) > 0.25) n = ['run0', 'run1', 'run2', 'run1'][Math.floor(p.run / 9) % 4];
  drawScarf(x, g, cx - p.face * 4, b - (n === 'hang' ? 5 : 8)); const br = n === 'idle' ? Math.sin(g.t / 26) * 0.02 : 0; sprite(x, heroSprite(n), cx, b + (n === 'hang' ? 2 : 1), flip, sx, sy + br);
}

// ───── 튀는 조각 · 반짝임 ─────
const FX = {
  dust: [5, ['#ffffff', '#d8d0c0'], 0.8, 18, -0.02], puff: [8, ['#ffffff', '#c8f0ff'], 1.4, 20, 0.02], poof: [12, ['#ffffff', '#c6d2e0', '#4fd0b8'], 1.7, 22, 0], hit: [10, ['#ffffff', '#ffd24a', '#ff5a4a'], 2.4, 20, 0.05], rock: [6, ['#a89080', '#6a5450', '#cdb8a4'], 2, 34, 0.18], ice: [7, ['#ffffff', '#a8dcf8', '#74b4e0'], 2, 30, 0.16], leaf: [6, ['#4aa054', '#8ad86a', '#e84a7a'], 1.6, 34, 0.08], burst: [12, ['#ffe08a', '#ff8a2a', '#e8401e'], 2.4, 24, 0.06], heal: [14, ['#ff7a9a', '#ffffff', '#ffd24a'], 1.3, 36, -0.05], splash: [14, null, 2.6, 28, 0.16],
  sk_dash: [10, ['#ffffff', '#ffd24a'], 2, 18, 0], sk_shield: [12, ['#ffe08a', '#ffffff'], 1.6, 24, 0], sk_neck: [10, ['#6aaae4', '#ffffff'], 1.6, 24, 0], sk_glide: [12, ['#ffffff', '#a0f0d8'], 2, 22, 0], sk_fire: [8, ['#ffe08a', '#ff8a2a'], 1.6, 18, 0], sk_freeze: [26, ['#ffffff', '#a8e8ff', '#74b4e0'], 3.4, 34, 0], sk_quake: [22, ['#a89080', '#d8c8b0', '#6a5450'], 3, 32, 0.16], sk_bounce: [16, ['#d8a0ff', '#a85ad8', '#ffffff'], 1.8, 30, 0], sk_blink: [18, ['#ffe03a', '#ffffff'], 2.8, 18, 0], sk_surf: [16, ['#a0e8ff', '#ffffff', '#5ac0f0'], 2, 26, 0.08],
};
export function addFx(list, e) {
  const d = FX[e.name]; if (!d) return; const cols = d[1] || liquidColors(e.liquid); for (let i = 0; i < d[0]; i++) { const a = Math.random() * 6.28, v = d[2] * (0.4 + Math.random() * 0.6); let vx = Math.cos(a) * v, vy = Math.sin(a) * v - (d[4] > 0.1 ? 1.4 : 0); if (e.name === 'sk_freeze') { vx = Math.abs(vx) * (e.face || 1) * 1.4; vy *= 0.35; } list.push({ x: e.x, y: e.y, vx, vy, g: d[4], life: d[3] * (0.6 + Math.random() * 0.4), c: cols[i % cols.length], s: 1 + Math.floor(Math.random() * 3) }); } if (list.length > 320) list.splice(0, list.length - 320);
}
export function stepFx(list) { for (let i = list.length - 1; i >= 0; i--) { const f = list[i]; f.x += f.vx; f.y += f.vy; f.vy += f.g; f.vx *= 0.97; if (--f.life <= 0) list.splice(i, 1); } }
export function drawFx(x, list) { for (const f of list) { x.fillStyle = f.c; const s = f.life < 8 ? 1 : f.s; x.fillRect(Math.round(f.x), Math.round(f.y), s, s); } }

// ───── 대결 화면 배경 ───── 대결은 두 배 가까이서 본 장면이라 풍경도 그만큼 크게 보인다
const arenas = {};
export function arena(area, VW, VH, ox) {
  const k = `${area}|${VW}|${VH}`; if (arenas[k]) return arenas[k]; for (const o in arenas) delete arenas[o]; const [c, x] = canvas(VW, VH), A = AREAS[area], gy = Math.round(VH * 0.5), Ls = layers(area);
  Ls.forEach((l, i) => { const o = -Math.round((((ox * l.par + 60 * i) % LW) + LW) % LW); for (let a = o; a < VW; a += LW) x.drawImage(l.c, a, gy - 232 + (i ? 0 : 20)); });
  const P = new Px(VW, VH), cap = ramp(A.cap, 8), so = ramp(A.soil, 8); for (let y = gy; y < VH; y++) { const d = (y - gy) / (VH - gy), z = 0.35 + d * 1.5; for (let i = 0; i < VW; i++) { const u = (i - VW / 2) / z, n = noise(u / 11, 9 / z, 5) * 0.6 + noise(u / 4, 22 / z, 8) * 0.4, v = 0.3 + d * 0.34 + (n - 0.5) * 0.7 + Math.abs(i - VW / 2) / VW * 0.24; if (A.brick) { const e = Math.floor(9 / z * 2.2), jn = Math.abs(((u / 15 + (e % 2) * 0.5) % 1 + 1) % 1) < 0.07 || (9 / z * 2.2) % 1 < 0.09; P.set(i, y, cap[Math.max(0, Math.min(7, Math.round((v * 0.8 + 0.22 + (jn ? 0.2 : 0)) * 7 + (bayer(i, y) - 0.5) * 0.6)))]); } else P.set(i, y, (n > 0.66 && d > 0.1 ? so : cap)[Math.max(0, Math.min(7, Math.round(v * 7 + (bayer(i, y) - 0.5) * 0.8)))]); } }
  for (let i = 0; i < VW; i++) for (let j = 0; j < 3 + hash2(i, 3) * 3; j++) P.set(i, gy - j, cap[1 + (j % 3)]); x.drawImage(P.toCanvas(), 0, 0); return (arenas[k] = c);
}
export function pad(x, cx, cy, rx, ry) { x.fillStyle = '#0c0818'; for (const [k, a] of [[1, 0.2], [0.78, 0.26]]) { x.globalAlpha = a; for (let y = -ry * k; y <= ry * k; y++) { const w = Math.round(rx * k * Math.sqrt(1 - (y / (ry * k + 0.5)) ** 2)); x.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); } } x.globalAlpha = 1; }
