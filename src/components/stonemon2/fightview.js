// 🎥 대결 그리기 — 위에서 본 원형장(arena.js)과 세 줄 달리기 트랙(race.js)을 낮은 해상도 캔버스에 그린다
import { Px, C, ramp, noise, fbm, hash2, bayer, mixc } from './px.js';
import { AREAS } from './scenery.js';
import { ELEMENTS } from './species.js';
import { drawMon, drawBack, drawFx, pad, person, rider } from './draw.js';
import { item } from './art.js';
import { applyLight, vignette } from './light.js';
import { ULT_MAX } from './ults.js';
import { ultZone, wellArt, drawGlyph, aura, LOOKS } from './ultart.js';

const M = 56; // 싸움터 둘레의 여백
const kept = {};
const keep = (k, f, max = 40) => { if (kept[k]) return kept[k]; const ks = Object.keys(kept); if (ks.length > max) delete kept[ks[0]]; return (kept[k] = f()); };
const col = (el) => (el && el !== 'primal' ? ELEMENTS[el].color : '#ffe8b0');
const STONY = ['ruins', 'castle', 'scrap', 'neon', 'core'], TREE = { town: ['#2f7a48', '#5fae48', '#a8d858', '#f0f59a'], wood: ['#16484a', '#2c7a54', '#5cac58', '#b8e47c'], mother: ['#7c7c34', '#b8a83c', '#e8d45c', '#fff8b0'], snow: ['#2c4478', '#6484b8', '#c8dcf8', '#ffffff'], origin: ['#5c7048', '#90a050', '#ccc864', '#fff4a0'], cloud: ['#98a8e4', '#c8d0f8', '#f4ecff', '#ffffff'] };

// ───── 바닥 ─────
function tone(area, cap, so, x, y) {
  const n = fbm(x / 34, y / 24, 5), m = noise(x / 6, y / 4, 8), p = fbm(x / 46, y / 34, 17); let v = 0.44 + (n - 0.5) * 0.62 + (m - 0.5) * 0.26, R = cap;
  if (STONY.includes(area)) { const W = area === 'neon' ? 32 : 24, H = area === 'neon' ? 32 : 18, row = Math.floor(y / H), bx = (((x + (area === 'neon' ? 0 : (row % 2) * 12)) % W) + W) % W, by = ((y % H) + H) % H, jn = bx < 1 || by < 1; v = 0.5 + (hash2(Math.floor((x + (row % 2) * 12) / W), row, 4) - 0.5) * 0.24 + (m - 0.5) * 0.16 + (jn ? 0.3 : bx < 2 || by < 2 ? -0.14 : 0); if (p > 0.62) v += 0.12; if (area === 'neon' && jn && (Math.floor(x / 32) + row) % 3 === 0) return C(row % 2 ? '#ff5cc0' : '#5ce8ff'); if ((area === 'scrap' || area === 'core') && bx > 2 && bx < 5 && by > 2 && by < 5) return cap[1]; } else if (p > 0.56) { R = so; v = 0.24 + (n - 0.5) * 0.5 + (m - 0.5) * 0.3 + (p < 0.575 ? 0.2 : 0); }
  if (area === 'ash' && Math.abs(noise(x / 21, y / 15, 31) - 0.5) < 0.016) return C(m > 0.5 ? '#ffb04c' : '#e8502c'); if (area === 'dune' || area === 'canyon') v += Math.sin(y / 3 + n * 16) * 0.05; if (area === 'star' && hash2(x, y, 9) > 0.993) return C('#fff4c0');
  return R[Math.max(0, Math.min(8, Math.round(v * 8 + (bayer(x, y) - 0.5) * 0.7)))];
}
export function floorOf(area, w, h) {
  return keep(`f${area}|${w}|${h}`, () => {
    const A = AREAS[area], P = new Px(w + M * 2, h + M * 2), cap = ramp(A.cap.slice(area === 'cloud' || area === 'snow' ? 0 : 1).concat(area === 'cloud' ? [] : [A.soil[0]]), 9), so = ramp(A.soil.slice(0, 3), 9), dk = C(A.fg[0]), G = TREE[area] ? ramp(TREE[area], 6) : cap; P.ox = -M; P.oy = -M;
    for (let y = -M; y < h + M; y++) for (let x = -M; x < w + M; x++) { const out = Math.max(-x, x - w, 6 - y, y - h) + (noise(x / 9, y / 9, 3) - 0.5) * 9; let c = tone(area, cap, so, x, y); if (out > -4) c = mixc(c, dk, Math.min(0.92, Math.floor(Math.max(0, (out + 4) / 34) * 6 + bayer(x, y)) / 6)); P.set(x, y, c); }
    for (let i = 0; i < (w * h) / 900; i++) { const x = Math.floor(hash2(i, 3, 7) * w), y = 14 + Math.floor(hash2(i, 5, 7) * (h - 16)), k = hash2(i, 9, 7); if (STONY.includes(area) || area === 'star') { if (k < 0.3) P.rect(x, y, 2 + k * 6, 1, so[6]); continue; } if (k < 0.62) for (let j = -2; j <= 2; j++) P.line(x + j, y, x + j * 1.7, y - 3 - ((i + j) % 3), G[2 + ((i + j + 5) % 4)]); else { P.ell(x, y, 2 + k * 2, 1.6, so[6]); P.ell(x, y - 1, 1.6 + k * 1.6, 1.2, so[2]); } }
    return P.toCanvas();
  }, 40);
}
function prop(area, v, r) { // 바위 · 나무 · 기둥
  r = Math.round(r); return keep(`p${area}|${v}|${r}`, () => {
    const w = r * 2 + 16, h = r * 2 + 34, P = new Px(w, h), cx = w / 2, by = h - 5, A = AREAS[area];
    if (TREE[area] && v !== 2) { const F = ramp(TREE[area], 8), T = ramp(['#3c2830', '#7c5440', '#c49468'], 5); for (let j = 0; j < 13; j++) for (let i = -2 - (j < 3 ? 2 : 0); i <= 2 + (j < 3 ? 2 : 0); i++) P.tone(cx + i, by - j, T, 0.6 - i / 9, 0.3); P.clump(cx, by - 13 - r * 0.7, r * 1.25, r * 1.05, F, { seed: v + r, tex: 0.7, grain: 3 }); P.clump(cx - r * 0.3, by - 17 - r * 1.1, r * 0.8, r * 0.6, F, { seed: v + 4, tex: 0.7, light: 0.68 }); } else if (STONY.includes(area) || area === 'star') { const S = ramp(area === 'star' ? ['#241c5c', '#5c50b0', '#b4a4f8', '#ffffff'] : [A.soil[2], A.soil[0], A.cap[1], A.cap[0]], 7), H = 20 + r; for (let j = 0; j < H; j++) { const q = r * (j < 5 || j > H - 5 ? 1.05 : 0.84); for (let i = -q; i <= q; i++) P.tone(cx + i, by - j - Math.sqrt(Math.max(0, 1 - (i / q) ** 2)) * -3, S, 0.6 - (i / q) * 0.42 + (j % 11 === 0 ? -0.16 : 0), 0.3); } P.ell(cx, by - H + 1, r * 1.05, r * 0.42, S[5]); P.ell(cx, by - H + 1, r * 0.7, r * 0.26, area === 'neon' ? C('#5ce8ff') : area === 'core' ? C('#ffb870') : S[3]); } else { const S = ramp(area === 'ash' ? ['#1c0e1c', '#5c3440', '#a86c5c', '#f0b088'] : [A.soil[3], A.soil[1], A.soil[0], A.cap[0]], 8); P.clump(cx, by - r * 0.62, r * 1.12, r * 0.95, S, { seed: v * 7 + r, rough: 0.2, grain: 6, tex: 0.4, light: 0.62 }); P.clump(cx + r * 0.35, by - r * 0.3, r * 0.6, r * 0.5, S, { seed: v + 2, rough: 0.16, grain: 4, tex: 0.4 }); }
    P.outline(C('#1c1428')); return P.toCanvas();
  }, 120);
}
const ring = (x, cx, cy, r, c, step = 0.06, s = 1) => { x.fillStyle = c; for (let a = 0; a < 6.283; a += step) x.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), s, s); };
function zoneArt(x, z, t) {
  if (z.ult && ultZone(x, z, t)) return;
  const on = z.t > z.warn, k = Math.min(1, z.t / Math.max(1, z.warn)), c = col(z.el), warnC = z.from?.me ? '#ffffff' : '#ff4c3c';
  x.save(); x.translate(Math.round(z.x), Math.round(z.y));
  if (z.shape === 'line') {
    x.rotate(z.a); if (!on) { x.globalAlpha = 0.16 + k * 0.2; x.fillStyle = warnC; x.fillRect(0, -z.wide, z.r, z.wide * 2); x.globalAlpha = 0.8; x.fillRect(0, -z.wide, z.r * k, 1); x.fillRect(0, z.wide - 1, z.r * k, 1); if (t % 8 < 5) for (let i = 14; i < z.r; i += 26) x.fillRect(i, -1, 8, 2); } else if (!z.show) { x.globalAlpha = 0.9; const w = z.wide * Math.min(1, (z.life + z.warn - z.t) / 5 + 0.2); x.fillStyle = c; x.fillRect(0, -w, z.r, w * 2); x.fillStyle = '#ffffff'; x.fillRect(0, -w * 0.45, z.r, w * 0.9); }
  } else if (z.shape === 'arc') { x.rotate(z.a); x.globalAlpha = on ? 0.75 : 0.24 + k * 0.2; x.fillStyle = on ? c : warnC; const q = on ? Math.min(1, (z.t - z.warn) / 6) : 1; for (let a = -z.wide; a < -z.wide + z.wide * 2 * q; a += 0.05) for (const r of on ? [0.95, 0.85, 0.72, 0.6] : [0.96, 0.5]) x.fillRect(Math.cos(a) * z.r * r, Math.sin(a) * z.r * r, on ? 4 : 2, on ? 4 : 2); } else if (z.linger && on) {
    const f = Math.min(1, (z.warn + z.life - z.t) / 30); for (let i = 0; i < 40; i++) { const a = i * 2.4 + t / 60, q = z.r * Math.sqrt(((i * 17) % 40) / 40), s = 4 + (i % 3) * 2; x.globalAlpha = 0.34 * f; x.fillStyle = i % 4 ? c : '#ffffff'; x.fillRect(Math.round(Math.cos(a) * q - s / 2), Math.round(Math.sin(a) * q * 0.86 - s / 2), s, s); }
  } else { x.globalAlpha = on ? 0.7 : 0.13 + k * 0.17; x.fillStyle = on ? c : warnC; const R = on ? z.r : z.r * k; for (let j = -R; j <= R; j += 1) { const w = Math.round(Math.sqrt(Math.max(0, R * R - j * j))); x.fillRect(-w, Math.round(j), w * 2, 1); } x.globalAlpha = on ? 1 : 0.9; ring(x, 0, 0, z.r, on ? '#ffffff' : warnC, on ? 0.05 : 0.09, on ? 2 : 1); if (!on && z.fall) { const y = -(1 - k) * 150 - 6; x.globalAlpha = 1; x.fillStyle = '#1c1024'; x.fillRect(-7, y - 7, 14, 14); x.fillStyle = c; x.fillRect(-5, y - 5, 10, 10); x.fillStyle = '#ffffff'; x.fillRect(-4, y - 4, 4, 4); for (let i = 1; i < 5; i++) { x.globalAlpha = 1 - i * 0.2; x.fillStyle = c; x.fillRect(-4 + i, y - 8 - i * 7, 8 - i * 2, 6); } } }
  x.restore(); x.globalAlpha = 1;
}
function shotArt(x, s, t) {
  const X = Math.round(s.x), Y = Math.round(s.y), c = col(s.tint || s.el), a = Math.atan2(s.vy, s.vx);
  if (s.look === 'ghost') { const l = s.vx < 0; for (let k = 2; k >= 0; k--) { x.globalAlpha = k ? 0.3 - k * 0.1 : 0.9; drawMon(x, s.sid, X - Math.cos(a) * k * 11, Y - Math.sin(a) * k * 11 + 12, t * 2, l, { n: 32, size: 32, white: k > 0 }); } x.globalAlpha = 1; return; }
  if (s.ult && LOOKS.includes(s.look)) { x.fillStyle = c; for (let i = 3; i > 0; i--) { x.globalAlpha = 0.6 - i * 0.14; const z = 5 - i; x.fillRect(Math.round(X - Math.cos(a) * i * 5 - z / 2), Math.round(Y - Math.sin(a) * i * 5 - z / 2), z, z); } x.globalAlpha = 1; drawGlyph(x, s.look, s.el, X, Y, t / 6 + s.life, s.orb != null ? 1.7 : 1.3); return; }
  if (s.look === 'roller') { x.fillStyle = '#1c1024'; x.fillRect(X - 9, Y - 9, 18, 18); x.fillStyle = c; x.fillRect(X - 7, Y - 7, 14, 14); x.fillStyle = '#ffffff'; const q = t * 0.3; for (let i = 0; i < 4; i++) x.fillRect(Math.round(X + Math.cos(q + i * 1.57) * 5) - 1, Math.round(Y + Math.sin(q + i * 1.57) * 5) - 1, 3, 3); return; }
  if (s.look === 'wave' && s.ult) { const ux = Math.cos(a), uy = Math.sin(a); for (let k = 5; k >= 0; k--) { x.globalAlpha = k ? 0.62 - k * 0.1 : 1; x.fillStyle = k ? c : '#ffffff'; const z = k ? 13 - k : 7, h = Math.sin(t / 4 + s.y / 9 + s.x / 9) * 2; x.fillRect(Math.round(X - ux * k * 5 - z / 2), Math.round(Y - uy * k * 5 - z / 2 - (k ? 0 : 3) + h), z, z + (k ? 2 : -2)); } x.globalAlpha = 1; return; }
  if (s.look === 'wave') { for (let i = -2; i <= 2; i++) { x.fillStyle = i % 2 ? '#ffffff' : c; x.fillRect(Math.round(X - Math.sin(a) * i * 3 - Math.cos(a) * Math.abs(i) * 2) - 2, Math.round(Y + Math.cos(a) * i * 3 - Math.sin(a) * Math.abs(i) * 2 + Math.sin(t / 3 + i)) - 2, 4, 5); } return; }
  for (let i = 4; i > 0; i--) { x.globalAlpha = 0.7 - i * 0.14; x.fillStyle = c; const z = Math.max(1, s.r * 1.2 - i); x.fillRect(Math.round(X - Math.cos(a) * i * 4 - z / 2), Math.round(Y - Math.sin(a) * i * 4 - z / 2), Math.ceil(z), Math.ceil(z)); } x.globalAlpha = 1; const r = Math.round(s.r); x.fillStyle = '#1c1024'; x.fillRect(X - r, Y - r + 1, r * 2, r * 2 - 2); x.fillRect(X - r + 1, Y - r, r * 2 - 2, r * 2); x.fillStyle = c; x.fillRect(X - r + 1, Y - r + 1, r * 2 - 2, r * 2 - 2); x.fillStyle = '#ffffff'; x.fillRect(X - r + 1, Y - r + 1, r, r);
}

// ───── 원형장 ─────
const tall = (z) => z.ult && (z.fall || ['jaw', 'pillar', 'arc', 'slash'].includes(z.look)); // 스톤몬 앞에 그리는 필살기
export function drawArena(x, VW, VH, g, b, cam, fx, { cy = 0.5, ghost, foot = 0 } = {}) {
  const t = b.t, me = b.me, F = floorOf(b.area, b.w, b.h), L = [], A = AREAS[b.area]; const tx = me.x - VW / 2, ty = me.y - 10 - VH * cy; if (cam.b !== b) { cam.b = b; cam.x = b.w / 2 - VW / 2; cam.y = b.h / 2 - VH * cy; }
  if (cam.t !== t) { cam.t = t; const k = b.phase === 'intro' && b.pt < 60 ? 0.02 : 0.1; cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; } const fit = (v, size, view, lo, hi) => (size + lo + hi <= view ? (size - view) / 2 : Math.max(-lo, Math.min(size + hi - view, v))); const ox = Math.round(fit(cam.x, b.w, VW, M - 8, M - 8)), oy = Math.round(fit(cam.y, b.h, VH, M - 8, M + VH * (1 - cy) * 0.5 + foot)); b.ox = ox; b.oy = oy;
  x.fillStyle = A.fg[0]; x.fillRect(0, 0, VW, VH); x.save(); x.translate(-ox, -oy); x.drawImage(F, -M, -M); const light = (X, Y, r, c, a = 0.8, gl = 0.5) => L.push({ x: X - ox, y: Y - oy, r, c, a, g: gl });
  for (const z of b.zones) if (!tall(z) && (!z.beam || z.t <= z.warn)) zoneArt(x, z, t);
  for (const w of b.wells) { wellArt(x, w, t); light(w.x, w.y, w.r, col(w.c.el), 0.8, 0.7); }
  const list = [...b.obs.map((o) => [o.y, 0, o]), ...b.items.map((o) => [o.y, 1, o]), ...b.fs.filter((f) => f.out < 34).map((f) => [f.y, 2, f])].sort((p, q) => p[0] - q[0]);
  for (const [, k, o] of list) {
    if (k === 0) { const c = prop(b.area, o.v, o.r); pad(x, o.x, o.y + 2, o.r * 1.15, o.r * 0.4); x.drawImage(c, Math.round(o.x - c.width / 2), Math.round(o.y - c.height + 9 + o.r * 0.3)); if (b.area === 'neon') light(o.x, o.y - 20, 34, '#5ce8ff', 0.6, 0.5); if (b.area === 'core') light(o.x, o.y - 20, 36, '#ffa060', 0.7, 0.5); continue; }
    if (k === 1) { const Y = o.y - 5 + Math.sin(o.t / 12) * 2; pad(x, o.x, o.y + 3, 6, 2); x.drawImage(item(o.kind === 'berry' ? 'heart' : 'stone'), Math.round(o.x - 3), Math.round(Y - 4)); light(o.x, Y, 24, o.kind === 'berry' ? '#ff7c8c' : '#ffd86c', 0.8, 0.8); continue; }
    fighterArt(x, b, o, t, light, ghost);
  }
  for (const z of b.zones) if (tall(z) || (z.beam && z.t > z.warn)) zoneArt(x, z, t);
  for (const z of b.zones) if (z.t > z.warn && !z.show && z.shape !== 'line' && !z.dead) light(z.x, z.y, z.r * 1.5, col(z.el), 0.8, 0.8);
  for (const s of b.shots) { shotArt(x, s, t); light(s.x, s.y, s.r * 5 + 8, col(s.tint || s.el), 0.7, 0.8); }
  if (b.aim && !b.aim.out && b.phase === 'fight') { const o = b.aim, r = o.r + 9 + Math.sin(t / 8) * 1.5; x.fillStyle = '#ffffff'; for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const X = Math.round(o.x + a * r), Y = Math.round(o.y - o.n * 0.3 + c * r); x.fillRect(X - (a > 0 ? 4 : 0), Y, 5, 1); x.fillRect(X, Y - (c > 0 ? 4 : 0), 1, 5); } }
  drawFx(x, fx); x.restore();
  if (b.ring.r < 2000) storm(x, VW, VH, b, ox, oy, t, A);
  light(me.x, me.y - 10, 74, '#fff4e0', 0.5, 0); applyLight(x, VW, VH, A.cave || ['castle', 'pass', 'neon', 'star'].includes(b.area) ? '#a8a4cc' : '#dcd4e0', L, { glow: 0.36 }); vignette(x, VW, VH, 0.55);
}
function fighterArt(x, b, f, t, light, ghost) {
  const X = f.x + (f.shake > 0 ? (f.shake % 4 < 2 ? 1 : -1) : 0), z = (f.z || 0) + (f.drop > 0 ? f.drop * f.drop * 0.16 : 0), Y = f.y, walk = Math.abs(f.vx) + Math.abs(f.vy) > 0.3 && !z, bob = walk ? Math.floor((f.walk || 0) / 8) % 2 : 0;
  if (f.hide) { for (let i = 0; i < 9; i++) { x.fillStyle = AREAS[b.area].soil[i % 3]; x.fillRect(Math.round(X - 14 + ((i * 13 + t) % 28)), Math.round(Y - 2 - ((i * 7 + t * 2) % 8)), 4, 4); } pad(x, X, Y, 17, 6); return; }
  if (f.out) { x.globalAlpha = Math.max(0, 1 - f.out / 34); drawMon(x, f.sid, X, Y + 3, 0, f.face < 0, { n: f.n >= 48 ? 64 : 32, size: f.n, still: true, white: f.out % 6 < 3, sy: 1 - f.out / 50, mech: f.mech }); x.globalAlpha = 1; return; }
  pad(x, X, Y + 1, f.r * 1.15, f.r * 0.42); if (f.me) ring(x, X, Y + 1, f.r + 4, '#ffffff', 0.35); if (f.drop > 0 && f.drop > 45) return; if (f.inv > 0 && f.me && !f.roll && !f.leap && !f.dash && !b.casts.length && !b.cut && Math.floor(t / 3) % 2) return;
  const fl = f.flash > 0 && f.flash % 4 < 2, n = f.n >= 48 ? 64 : f.n === 40 ? 48 : 32, lx = f.lunge > 0 ? Math.cos(f.a) * Math.sin((f.lunge / 8) * 3.14) * 4 : 0, ly = f.lunge > 0 ? Math.sin(f.a) * Math.sin((f.lunge / 8) * 3.14) * 3 : 0; if (f.dash > 0 || f.roll > 0) { const A = f.dash > 0 ? f.da : f.ra; for (let k = 3; k > 0; k--) { x.globalAlpha = 0.34 - k * 0.08; drawMon(x, f.sid, X - Math.cos(A) * k * 9, Y - Math.sin(A) * k * 9 + 2, t, f.face < 0, { n, size: f.n, white: true, still: true }); } x.globalAlpha = 1; }
  if (f.me && !fl && !f.roll) rider(x, f.sid, X + lx, Y + 2 - z - bob + ly, f.face < 0, f.stun > 0 ? 'hurt' : 'ride');
  drawMon(x, f.sid, X + lx, Y + 2 - z - bob + ly, walk ? (f.walk || 0) * 2 : t + f.id * 17, f.face < 0, { n, size: f.n, white: fl, mech: f.mech, sy: f.roll > 0 ? 0.72 : f.act?.n === 'charge' && !f.dash ? 0.9 : 1 });
  if (f.me && f.ult >= ULT_MAX && b.phase === 'fight') { aura(x, f, t, f.el); light(X, Y - 10, 50, col(f.el), 0.7, 0.7); }
  if (f.shield > 0) { ring(x, X, Y - f.n * 0.34, f.n * 0.62, f.shield < 30 && t % 8 < 4 ? '#ffffff' : '#ffd86c', 0.12, 2); light(X, Y - 10, 44, '#ffe08c', 0.7, 0.6); } if (f.power > 0 && t % 4 < 2) { x.fillStyle = '#ffd86c'; x.fillRect(Math.round(X - 8 + ((t * 7) % 17)), Math.round(Y - 4 - ((t * 3) % 22)), 1, 3); } if (f.slow > 0) { x.fillStyle = '#c8f4ff'; for (let i = 0; i < 3; i++) x.fillRect(Math.round(X - 8 + i * 7), Math.round(Y - 2 - ((t + i * 9) % 12)), 2, 2); } if (f.stun > 0) for (let i = 0; i < 3; i++) { const a = t / 9 + i * 2.1; x.fillStyle = '#fff08c'; x.fillRect(Math.round(X + Math.cos(a) * 9), Math.round(Y - f.n * 0.86 + Math.sin(a) * 3), 2, 2); }
  if (!f.me && !f.boss && b.mode !== 'dodge' && !f.drop) { const w = f.minion ? 14 : 22; x.fillStyle = '#1c1024'; x.fillRect(Math.round(X - w / 2 - 1), Math.round(Y - f.n * 0.92 - z), w + 2, 4); x.fillStyle = f.hp / f.max > 0.4 ? '#ff9c5c' : '#ff4c4c'; x.fillRect(Math.round(X - w / 2), Math.round(Y - f.n * 0.92 - z) + 1, Math.max(1, Math.round((w * f.hp) / f.max)), 2); }
  if (f.boss) light(X, Y - f.n * 0.4, 62, '#ffd8b0', 0.5, 0.2);
}
function storm(x, VW, VH, b, ox, oy, t, A) { // 좁아지는 폭풍: 원 밖을 흐리고 거센 입자를 날린다
  const R = b.ring, cx = R.x - ox, cy = R.y - oy, c = { ash: '#c8402c', dune: '#b8783c', ruins: '#5c3c50', canyon: '#b05c34', snow: '#7c90d0', crystal: '#4c78c0', pass: '#5468a8', castle: '#4c5ca8', mire: '#5c2c84', wood: '#3c2c74', hollow: '#2c3c84', mother: '#5c3c74', neon: '#6c1c74', scrap: '#7c3c34', core: '#8c3034', star: '#3c2c9c', cloud: '#7c84d8', origin: '#6c3c8c' }[b.area] || '#5c4c94';
  x.fillStyle = c; for (let y = 0; y < VH; y++) { const d = R.r * R.r - (y - cy) ** 2; const w = d > 0 ? Math.sqrt(d) + Math.sin(y / 5 + t / 7) * 1.6 : -1; x.globalAlpha = 0.5; if (w < 0) { x.fillRect(0, y, VW, 1); continue; } const l = Math.round(cx - w), r = Math.round(cx + w); if (l > 0) x.fillRect(0, y, l, 1); if (r < VW) x.fillRect(r, y, VW - r, 1); x.globalAlpha = 0.9; x.fillStyle = A.mist; if (l > 0) x.fillRect(l - 2, y, 2, 1); if (r < VW) x.fillRect(r, y, 2, 1); x.fillStyle = c; } x.globalAlpha = 1;
  for (let i = 0; i < 90; i++) { const X = (((i * 61 - t * (3 + (i % 3))) % (VW + 40)) + VW + 40) % (VW + 40) - 20, Y = (i * 37 + Math.sin(t / 11 + i) * 9 + VH) % VH; if (Math.hypot(X - cx, Y - cy) < R.r + 4) continue; x.fillStyle = i % 3 ? A.mist : '#ffffff'; x.globalAlpha = 0.6; x.fillRect(Math.round(X), Math.round(Y), 6 + (i % 4) * 4, 1); } x.globalAlpha = 1;
  if (R.show && b.phase === 'fight') { x.globalAlpha = 0.8; ring(x, R.tx - ox, R.ty - oy, R.tr, '#ffffff', Math.max(0.02, 3 / R.tr)); x.globalAlpha = 1; }
}

// ───── 달리기 트랙 ─────
const LH = 27;
function track(area) {
  return keep(`t${area}`, () => { const A = AREAS[area], P = new Px(512, LH * 3 + 70, true), cap = ramp(A.cap.concat([A.soil[0]]), 9), so = ramp(A.soil, 9); for (let y = 0; y < P.h; y++) for (let x = 0; x < 512; x++) { const lane = Math.floor((y - 8) / LH), on = y > 8 && lane < 3, n = noise((x / 512) * 60, y / 6, 4, 60), m = noise((x / 512) * 180, y / 3, 6, 180); let v = (on ? 0.46 : 0.62) + (n - 0.5) * 0.4 + (m - 0.5) * 0.24 + (on && lane % 2 ? 0.06 : 0); const e = (y - 8) % LH; P.set(x, y, on ? (e < 1.5 && (x % 32) < 20 ? cap[0] : (n > 0.7 ? so : cap)[Math.max(0, Math.min(8, Math.round(v * 8 + (bayer(x, y) - 0.5) * 0.7)))]) : (y < 8 ? cap : so)[Math.max(0, Math.min(8, Math.round((y < 8 ? 0.12 + y / 22 + (m - 0.5) * 0.3 : 0.2 + (y - 90) / 90 + (n - 0.5) * 0.4) * 8 + (bayer(x, y) - 0.5) * 0.7)))]); } return P.toCanvas(); });
}
export function drawRace(x, VW, VH, g, b, fx, { cy = 0.52, sky = 0 } = {}) {
  const t = b.t, me = b.me, A = AREAS[b.area], L = [], cam = Math.max(-VW * 0.2, me.x + me.v * 6 - VW * 0.32), top = Math.round(VH * cy); b.cam = cam; b.top = top;
  x.fillStyle = A.fg[0]; x.fillRect(0, 0, VW, VH); drawBack(x, VW, VH, b.area, cam * 0.8 + 300, 224 - top, t); const T = track(b.area), o = -(((Math.round(cam) % 512) + 512) % 512); for (let i = o; i < VW; i += 512) x.drawImage(T, i, top - 6); if (top - 6 + T.height < VH) { x.fillStyle = A.soil[4]; x.fillRect(0, top - 6 + T.height, VW, VH); }
  const Yof = (l) => top + 2 + l * LH + 20, light = (X, Y, r, c, a = 0.7, gl = 0.6) => L.push({ x: X, y: Y, r, c, a, g: gl });
  for (const X0 of [150, b.len]) { const X = Math.round(X0 - cam); if (X > -30 && X < VW + 30) { for (let j = 0; j < LH * 3; j += 6) for (let i = 0; i < 3; i++) { x.fillStyle = (j / 6 + i) % 2 ? '#ffffff' : '#2c2030'; x.fillRect(X + i * 5, top + 2 + j, 5, 6); } x.fillStyle = '#2c2030'; x.fillRect(X - 3, top - 52, 4, 56); x.fillRect(X + 16, top - 52, 4, 56); x.fillStyle = X0 === 150 ? '#3c9c6c' : '#e0483a'; x.fillRect(X - 6, top - 60, 30, 14); x.fillStyle = '#fff4d8'; for (let i = 0; i < 5; i++) x.fillRect(X - 3 + i * 5, top - 57 + (i % 2) * 4, 4, 4); } }
  const tr = g.ents[b.entId]; for (const X0 of [110, b.len + 46]) { const X = X0 - cam; if (X > -30 && X < VW + 30) person(x, tr.who || 'rider', X, top + 1, X0 > 200, t); }
  for (let l = 0; l < 3; l++) {
    for (const i of b.items) { if (i.lane !== l) continue; const X = Math.round(i.x - cam), Y = Yof(l); if (X < -30 || X > VW + 30) continue;
      if (i.kind === 'hurdle') { if (i.hit) { x.fillStyle = A.cap[1]; x.fillRect(X - 7, Y - 2, 6, 3); x.fillRect(X + 3, Y - 1, 5, 2); } else { const c = prop(b.area, 2, 6); pad(x, X, Y, 9, 3); x.drawImage(c, X - c.width / 2, Y - c.height + 8); } }
      if (i.kind === 'mud') { x.fillStyle = A.soil[3]; for (let j = -4; j <= 4; j++) { const w = Math.round(Math.sqrt(16.5 - j * j) * 4.4); x.fillRect(X - w, Y + j - 1, w * 2, 1); } x.fillStyle = A.soil[1]; x.fillRect(X - 9, Y - 2, 6, 1); x.fillRect(X + 2, Y + 1, 8, 1); }
      if (i.kind === 'pad') { for (let k = 0; k < 3; k++) { x.fillStyle = Math.floor(t / 5 + k) % 3 === 0 ? '#ffffff' : '#ffc83c'; for (let j = 0; j < 7; j++) x.fillRect(X - 14 + k * 9 + (j < 4 ? j : 6 - j), Y - 6 + j, 4, 1); } light(X, Y - 2, 28, '#ffd04c', 0.7, 0.6); }
      if (i.kind === 'orb' && !(i.got || []).includes(me)) { const yy = Y - 11 + Math.sin(t / 10 + i.x) * 2; x.drawImage(item('stone'), X - 3, Math.round(yy)); light(X, yy + 3, 18, '#5cf0d0', 0.7, 0.8); } }
    for (const r of [b.foe, me]) { if (Math.round(r.ly) !== l) continue; const X = r.x - cam, Y = top + 2 + r.ly * LH + 20, mv = r.v > 0.3, bob = mv && !r.y ? Math.floor(r.x / 13) % 2 : 0; if (X < -40 || X > VW + 40) continue; pad(x, X, Y + 1, 12, 4); if (r.boost > 0) for (let k = 3; k > 0; k--) { x.globalAlpha = 0.32 - k * 0.07; drawMon(x, r.sid, X - k * 12, Y + 2 - r.y, 0, false, { white: true, still: true }); x.globalAlpha = 1; } if (r.inv > 0 && r.stun <= 0 && Math.floor(t / 4) % 2) continue;
      if (r.me) rider(x, r.sid, X, Y + 2 - r.y - bob, false, r.stun > 0 ? 'hurt' : 'ride'); drawMon(x, r.sid, X, Y + 2 - r.y - bob, mv ? r.x * 2.4 : t, false, { mech: !r.me && b.mech, sy: r.stun > 0 ? 0.84 : 1 }); if (r.me) for (let k = 0; k < 4; k++) { x.fillStyle = '#ffffff'; x.fillRect(Math.round(X - 3 + k), Math.round(Y - r.y - 44 + k), 7 - k * 2 > 0 ? 7 - k * 2 : 1, 1); } if (mv && !r.y && t % 5 === 0) fx.push({ x: r.x - 12, y: Y, vx: -0.3, vy: -0.4, g: 0.02, life: 16, c: A.cap[1], s: 2 }); if (r.stun > 0) for (let i = 0; i < 3; i++) { const a = t / 8 + i * 2.1; x.fillStyle = '#fff08c'; x.fillRect(Math.round(X + Math.cos(a) * 10), Math.round(Y - 36 + Math.sin(a) * 3), 2, 2); } light(X, Y - 14, 46, '#fff4e0', 0.6, 0); }
  }
  x.save(); x.translate(-Math.round(cam), 0); drawFx(x, fx); x.restore(); if (me.boost > 0) { x.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { x.globalAlpha = 0.35; x.fillRect((((i * 71 - t * 13) % (VW + 60)) + VW + 60) % (VW + 60) - 40, (i * 47) % VH, 26 + (i % 4) * 10, 1); } x.globalAlpha = 1; } void sky;
  applyLight(x, VW, VH, A.cave || ['castle', 'pass', 'neon', 'star'].includes(b.area) ? '#a8a4cc' : '#e4dce4', L, { glow: 0.34 }); vignette(x, VW, VH, 0.55);
}
