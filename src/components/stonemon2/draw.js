// 🖼️ 필드 그리기 — 낮은 해상도(도트 그대로)의 캔버스 한 장에 배경 · 지형 · 캐릭터를 그린다
import { T, TS, ROWS, isSolid, isLiquid } from './stages.js';
import { tile, mon } from './sim.js';
import { SPECIES } from './species.js';
import { monsterCanvas } from './pixel.js';
import { backdrop, BGW, tileImg, liquidColors, heroSprite, trainerSprite, item, THEME, canvas } from './art.js';

const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;
const seats = {};
function seatOf(sid) { // 등 높이를 도트에서 직접 읽어 앉을 자리를 찾는다
  if (seats[sid]) return seats[sid];
  const c = monsterCanvas(sid), n = c.width, d = c.getContext('2d').getImageData(0, 0, n, n).data; const ys = [];
  for (const x of [11, 12, 13, 14]) for (let y = 0; y < n; y++) if (d[(y * n + x) * 4 + 3]) { ys.push(y); break; }
  ys.sort((a, b) => a - b); return (seats[sid] = Math.max(9, Math.min(22, ys[ys.length >> 1] ?? 16)));
}
export function drawMon(x, sid, cx, bottom, t, flip, opt = {}) {
  const c = monsterCanvas(sid, { frame: opt.still ? 0 : Math.floor(t / 28) % 2, white: opt.white, silhouette: opt.silhouette }), s = (opt.size || 32) / 32, w = c.width * s, h = c.height * s;
  x.save(); if (flip) { x.translate(Math.round(cx + w / 2), Math.round(bottom - h + 1.5 * s)); x.scale(-1, 1); } else x.translate(Math.round(cx - w / 2), Math.round(bottom - h + 1.5 * s)); x.drawImage(c, 0, 0, w, h); x.restore();
}
function sprite(x, c, cx, bottom, flip) { x.save(); if (flip) { x.translate(Math.round(cx + c.width / 2), Math.round(bottom - c.height)); x.scale(-1, 1); } else x.translate(Math.round(cx - c.width / 2), Math.round(bottom - c.height)); x.drawImage(c, 0, 0); x.restore(); }

const DECO = {
  village: [['.r.', 'ryr', '.r.', '.g.', '.g.'], ['g.g', '.g.', '.g.'], ['.w.', 'wyw', '.w.', '.g.']], volcano: [['...w..', 'wwwwww', '...w..'], ['.o.', 'ooo', 'oko']],
  forest: [['.mmm.', 'mwmwm', '..w..', '..w..'], ['g...g', '.g.g.', '..g..'], ['.ooo.', 'owoow', '..w..']], winter: [['..ww..', '.wwww.', 'wwwwww'], ['b.b', '.b.']],
};
const DP = { r: '#ff6a7a', y: '#ffd24a', g: '#3f8a3a', w: '#fff4e4', o: '#e8703a', k: '#2a1c2c', m: '#b05ad8', b: '#8a6a58' };
export function drawWorld(x, VW, VH, g, cam, fx, opt = {}) {
  const th = g.theme, t = g.t, ox = Math.round(cam.x), oy = Math.round(cam.y);
  for (const L of backdrop(th)) { const o = -Math.round((ox * L.par) % BGW); const by = Math.round(VH - 320 + (320 - VH - oy) * L.par * 0.6 + Math.max(0, VH - 320)); for (let a = o; a < VW; a += BGW) x.drawImage(L.c, a, by); if (by > 0) { x.fillStyle = THEME[th].sky[0]; x.fillRect(0, 0, VW, by); } }
  x.save(); x.translate(-ox, -oy);
  const x0 = Math.max(0, Math.floor(ox / TS)), x1 = Math.min(g.w - 1, Math.floor((ox + VW) / TS)), y0 = Math.max(0, Math.floor(oy / TS)), y1 = Math.min(ROWS - 1, Math.floor((oy + VH) / TS));
  const vis = (e, m = 60) => e.x > ox - m - (e.w || 0) && e.x < ox + VW + m;

  // 뒤쪽 물건
  for (const e of g.ents) {
    if (e.kind === 'vine' && vis(e, 100)) { const bx = e.x + 8; for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#2f7a46' : '#4aa054'; x.fillRect(bx - 22 + i * 9, e.y - 10 + (i % 2) * 4, 13, 9); } x.fillStyle = '#7a5a3a'; x.fillRect(bx - 30, e.y - 14, 60, 5); x.fillStyle = '#9a7a4a'; x.fillRect(bx - 30, e.y - 14, 60, 1); for (let k = 0; k <= e.len; k += 2) { const vx = bx + Math.sin(e.a) * k, vy = e.y + Math.cos(e.a) * k; x.fillStyle = k % 8 < 4 ? '#3f9a4a' : '#2a6a3a'; x.fillRect(Math.round(vx) - 1, Math.round(vy), 3, 3); if (k % 14 === 0) { x.fillStyle = '#8ad86a'; x.fillRect(Math.round(vx) + (k % 28 ? 2 : -4), Math.round(vy), 3, 2); } } x.fillStyle = '#c8f07a'; x.fillRect(Math.round(bx + Math.sin(e.a) * e.len) - 3, Math.round(e.y + Math.cos(e.a) * e.len), 7, 5); }
    if (e.kind === 'goal' && vis(e)) drawGoal(x, e, t);
    if (e.kind === 'flag' && vis(e)) { x.fillStyle = '#2a1c2c'; x.fillRect(e.x + 6, e.y - 36, 4, 36); x.fillStyle = '#d8c8a8'; x.fillRect(e.x + 7, e.y - 35, 2, 35); const w = e.on ? Math.round(Math.sin(t / 9) * 1.5) : 0, y = e.on ? e.y - 34 : e.y - 18; for (let i = 0; i < 14; i++) { x.fillStyle = e.on ? (i > 3 && i < 9 ? '#fff2c0' : '#ff7038') : '#7a7088'; x.fillRect(e.x + 10 + i, y + Math.round(Math.sin(i / 3 + t / 8) * w), 1, 11 - Math.floor(i / 4)); } }
    if (e.kind === 'sign' && vis(e)) x.drawImage(item('sign'), Math.round(e.x + 1), e.y - 11);
    if (e.kind === 'egg' && vis(e)) { x.fillStyle = '#5a5068'; x.fillRect(e.x - 4, e.y - 7, 24, 7); x.fillStyle = '#8a80a0'; x.fillRect(e.x - 4, e.y - 7, 24, 2); if (!e.done) { drawMon(x, e.sid, e.x + 8, e.y - 7, t + e.id * 9, true); } else if (!e.s) x.drawImage(item('egg'), e.x, e.y - 21); }
  }
  // 지형
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const v = tile(g, tx, ty); if (!v) continue; const X = tx * TS, Y = ty * TS, h = hash(tx, ty);
    if (isLiquid(v)) { drawLiquid(x, g, v, tx, ty, t); continue; }
    if (v === T.SOLID || v === T.ICE) {
      const up = tile(g, tx, ty - 1), open = !isSolid(up) || up === T.FENCE || up === T.DUMMY || up === T.ROCK || up === T.ICEBLK;
      let k; if (open && ty > 0) k = v === T.ICE ? 'ice' : 'top'; else { const d = isSolid(tile(g, tx, ty - 3)) || ty < 3; k = d ? 'in' : 'mid'; }
      x.drawImage(tileImg(th, k, h % 5), X, Y);
      x.fillStyle = THEME[th].d; if (!isSolid(tile(g, tx - 1, ty))) x.fillRect(X, Y + (open ? 3 : 0), 1, 16); if (!isSolid(tile(g, tx + 1, ty))) x.fillRect(X + 15, Y + (open ? 3 : 0), 1, 16);
      const dn = tile(g, tx, ty + 1); if (!isSolid(dn)) { x.fillRect(X, Y + 14, 16, 2); if (th === 'winter') { x.fillStyle = '#e8f8ff'; x.fillRect(X + (h % 9), Y + 16, 2, 3 + (h % 3)); } if (th === 'forest') { x.fillStyle = '#3f9a52'; x.fillRect(X + (h % 11), Y + 16, 1, 4 + (h % 6)); } }
      if (open && k === 'top' && h % 7 < 3 && !up) { const D = DECO[th], d = D[(h >>> 4) % D.length]; d.forEach((r, a) => { for (let b = 0; b < r.length; b++) if (DP[r[b]]) { x.fillStyle = DP[r[b]]; x.fillRect(X + 2 + (h % 8) + b, Y - d.length + a, 1, 1); } }); }
    } else if (v === T.DUMMY) { if (tile(g, tx - 1, ty) !== T.DUMMY && tile(g, tx, ty + 1) !== T.DUMMY) x.drawImage(item('dummy'), X + 8, Y); if (tile(g, tx - 1, ty) !== T.DUMMY && tile(g, tx, ty + 1) === T.DUMMY) x.drawImage(tileImg(th, 'fence'), X + 8, Y); } else {
      const k = { [T.ROCK]: 'rock', [T.ICEBLK]: 'iceblk', [T.THORN]: 'thorn', [T.SPIKE]: 'spike', [T.FENCE]: 'fence', [T.BRIDGE]: 'bridge', [T.FROZEN]: 'ice' }[v];
      const life = v >= 30 ? g.temp.find((a) => a.x === tx && a.y === ty)?.life ?? 99 : 99; if (k && !(life < 60 && Math.floor(life / 5) % 2)) x.drawImage(tileImg(th, k, k === 'thorn' ? h % 3 : 0), X, Y);
    }
  }
  // 앞쪽 물건
  for (const e of g.ents) {
    if (!vis(e, 120) && !e.list) continue;
    switch (e.kind) {
      case 'heart': if (!e.s) x.drawImage(item('heart'), e.x + 4, Math.round(e.y - 12 + Math.sin(t / 14) * 2)); break;
      case 'crumble': if (e.s < 2 || e.t < 60) { const j = e.s === 1 ? (t % 4 < 2 ? 1 : -1) : 0; for (let i = 0; i < e.w; i += 16) { const X = Math.round(e.x + i + j), Y = Math.round(e.y); x.fillStyle = '#2a1c2c'; x.fillRect(X, Y, 16, 9); x.fillStyle = th === 'winter' ? '#b8e0f6' : '#9a8478'; x.fillRect(X + 1, Y + 1, 14, 7); x.fillStyle = th === 'winter' ? '#f4fcff' : '#c8b0a0'; x.fillRect(X + 1, Y + 1, 14, 2); x.fillStyle = th === 'winter' ? '#5a94c8' : '#4a3638'; x.fillRect(X + 5, Y + 2, 1, 4); x.fillRect(X + 6, Y + 5, 3, 1); x.fillRect(X + 11, Y + 3, 1, 5); } } break;
      case 'log': { const X = Math.round(e.x), Y = Math.round(e.y); x.fillStyle = '#2a1c18'; x.fillRect(X, Y, e.w, 12); x.fillStyle = '#8a5c34'; x.fillRect(X + 1, Y + 1, e.w - 2, 10); x.fillStyle = '#b8824a'; x.fillRect(X + 1, Y + 1, e.w - 2, 3); x.fillStyle = '#5f9a44'; for (let i = 3; i < e.w - 8; i += 11) x.fillRect(X + i, Y, 6, 2); x.fillStyle = '#e8c088'; x.fillRect(X + 1, Y + 2, 5, 8); x.fillStyle = '#a8744a'; x.fillRect(X + 3, Y + 4, 1, 4); break; }
      case 'geyser': { const w = e.w; if (e.ice > 0) break; if (e.s === 1) for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#ffe08a' : '#ff8a2a'; x.fillRect(Math.round(e.x + ((t * 3 + i * 11) % w)), Math.round(e.y - ((t * 2 + i * 7) % 16)), 3, 3); } if (e.s === 2) { const h = e.h; for (let yy = 0; yy < h; yy += 3) { const s = Math.sin(yy / 6 + t / 3) * 2; x.fillStyle = '#e8401e'; x.fillRect(Math.round(e.x + 1 + s), Math.round(e.y - yy), w - 2, 3); x.fillStyle = '#ff9a2a'; x.fillRect(Math.round(e.x + 4 + s), Math.round(e.y - yy), w - 8, 3); x.fillStyle = '#ffe89a'; x.fillRect(Math.round(e.x + w / 2 - 2 + s), Math.round(e.y - yy), 4, 3); } x.fillStyle = '#ff9a2a'; x.fillRect(e.x - 2, Math.round(e.y - h - 3), w + 4, 6); } break; }
      case 'meteor': for (const r of e.list || []) { if (r.t < 34 || r.y < 30) { let gy = 0; for (let k = 5; k < ROWS; k++) if (isSolid(tile(g, Math.floor((r.tx - 20) / TS), k))) { gy = k * TS; break; } if (gy && t % 8 < 5) { x.fillStyle = '#ff5a3a'; x.fillRect(Math.round(r.tx - 34), gy - 2, 24, 2); } } if (r.t >= 34) { for (let k = 1; k < 7; k++) { x.fillStyle = k < 3 ? '#ffd24a' : k < 5 ? '#ff8a2a' : '#c8321e'; x.fillRect(Math.round(r.x + k * 3.4 - 3), Math.round(r.y - k * 8 - 3), 8 - k, 8 - k); } x.fillStyle = '#2a1220'; x.fillRect(Math.round(r.x) - 7, Math.round(r.y) - 7, 14, 14); x.fillStyle = '#8a4a40'; x.fillRect(Math.round(r.x) - 6, Math.round(r.y) - 6, 12, 12); x.fillStyle = '#ffb04a'; x.fillRect(Math.round(r.x) - 6, Math.round(r.y) + 2, 12, 4); x.fillStyle = '#5a2a30'; x.fillRect(Math.round(r.x) - 3, Math.round(r.y) - 4, 4, 3); } } break;
      case 'spore': { x.fillStyle = '#f4e8d8'; x.fillRect(e.x + 5, e.y - 8, 6, 8); x.fillStyle = '#6a2a8a'; x.fillRect(e.x, e.y - 13, 16, 6); x.fillStyle = '#a04ad0'; x.fillRect(e.x + 1, e.y - 14, 14, 5); x.fillStyle = '#e8b0ff'; x.fillRect(e.x + 3, e.y - 13, 3, 2); x.fillRect(e.x + 10, e.y - 12, 2, 2); if (e.k > 70 && e.k < 95 && t % 6 < 3) { x.fillStyle = '#e8b0ff'; x.fillRect(e.x + 7, e.y - 18, 2, 2); } if (e.r > 2) for (let i = 0; i < 26; i++) { const a = i * 2.4 + t / 40, q = e.r * Math.sqrt(((i * 37) % 26) / 26); x.globalAlpha = 0.62; x.fillStyle = i % 3 ? '#a85ad8' : '#d8a0ff'; const s = 5 + (i % 3) * 2; x.fillRect(Math.round(e.x + 8 + Math.cos(a) * q - s / 2), Math.round(e.y - 14 + Math.sin(a) * q - s / 2), s, s); x.globalAlpha = 1; } break; }
      case 'icicle': if (e.s < 3) { const j = e.s === 1 ? (t % 4 < 2 ? 1 : -1) : 0; for (let i = 0; i < 20; i++) { const w = Math.max(1, Math.round((1 - i / 20) * 9)); x.fillStyle = '#d8f4ff'; x.fillRect(Math.round(e.x + 8 - w / 2 + j), Math.round(e.y + i), w, 1); x.fillStyle = '#5a9ad0'; x.fillRect(Math.round(e.x + 8 + w / 2 - 1 + j), Math.round(e.y + i), 1, 1); } } break;
      case 'wild': if (!e.s) { drawMon(x, e.sid, e.x + 8, e.y, t + e.id * 13, true); if (t % 90 < 45) x.drawImage(item('heart'), e.x + 5, e.y - 44 + Math.round(Math.sin(t / 10))); } break;
      case 'trainer': if (!e.done || e.s < 60) { const dx = e.done ? e.s * 1.6 : 0; x.globalAlpha = e.done ? 1 - e.s / 60 : 1; sprite(x, trainerSprite(th), e.x + 8 + dx, e.y + 1, !e.done); if (!e.done) drawMon(x, e.sid, e.x + 34, e.y, t, true, { size: e.boss ? 48 : 32 }); x.globalAlpha = 1; } break;
      default: break;
    }
  }
  for (const s of g.shots) { x.fillStyle = '#e8401e'; x.fillRect(Math.round(s.x) - 5, Math.round(s.y) - 4, 10, 9); x.fillStyle = '#ffb02a'; x.fillRect(Math.round(s.x) - 3, Math.round(s.y) - 3, 7, 7); x.fillStyle = '#fff2b0'; x.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 4, 4); }
  if (!opt.noHero) drawPlayer(x, g);
  drawFx(x, fx);
  x.restore();
  if (g.gust) { x.globalAlpha = Math.min(0.8, Math.abs(g.gust)); x.fillStyle = '#ffffff'; for (let i = 0; i < 46; i++) { const sp = 5 + (i % 4), a = (((i * 97 + t * sp * Math.sign(g.gust)) % (VW + 40)) + VW + 40) % (VW + 40) - 20; x.fillRect(Math.round(a), Math.round((i * 53 + Math.sin(t / 20 + i) * 8) % VH), 9 + (i % 5) * 3, 1 + (i % 7 === 0 ? 1 : 0)); } x.globalAlpha = 1; }
  if (th === 'winter') { x.fillStyle = '#ffffff'; for (let i = 0; i < 34; i++) x.fillRect(Math.round((((i * 61 - t * 0.5 - ox * 0.6) % VW) + VW) % VW), Math.round((i * 43 + t * (0.5 + (i % 3) * 0.3)) % VH), 1 + (i % 4 === 0 ? 1 : 0), 1 + (i % 4 === 0 ? 1 : 0)); }
  if (th === 'volcano') for (let i = 0; i < 24; i++) { x.fillStyle = i % 3 ? '#ff8a3a' : '#ffd24a'; x.fillRect(Math.round((((i * 71 + Math.sin(t / 30 + i) * 10 - ox * 0.7) % VW) + VW) % VW), Math.round(VH - ((i * 37 + t * (0.4 + (i % 3) * 0.25)) % VH)), 1, 1); }
  if (th === 'forest') for (let i = 0; i < 16; i++) { if ((t + i * 23) % 90 < 60) { x.fillStyle = '#e8ff9a'; x.fillRect(Math.round((((i * 89 + Math.sin(t / 50 + i) * 20 - ox * 0.8) % VW) + VW) % VW), Math.round((i * 47 + Math.cos(t / 40 + i) * 12) % VH), 1, 1); } }
}
function drawLiquid(x, g, v, tx, ty, t) {
  const [a, b, c] = liquidColors(v), X = tx * TS, Y = ty * TS, top = !isLiquid(tile(g, tx, ty - 1)) && tile(g, tx, ty - 1) !== T.FROZEN;
  if (!top) { x.fillStyle = b; x.fillRect(X, Y, 16, 16); if (hash(tx, ty + Math.floor(t / 40)) % 9 === 0) { x.fillStyle = a; x.fillRect(X + (hash(tx, ty) % 10), Y + 6, 4, 2); } return; }
  for (let i = 0; i < 16; i += 2) { const w = Math.round(Math.sin((X + i) / 9 + t / 16) * 1.5) + 4; x.fillStyle = b; x.fillRect(X + i, Y + w, 2, 16 - w); x.fillStyle = a; x.fillRect(X + i, Y + w, 2, 5); x.fillStyle = c; x.fillRect(X + i, Y + w, 2, 1); }
  if (v === T.LAVA || v === T.SWAMP) { const k = (t + tx * 37) % 100; if (k < 26 && tx % 3 === 0) { x.fillStyle = c; x.fillRect(X + 6, Y + 8 - Math.floor(k / 5), 3, 3); } }
}
function drawGoal(x, e, t) {
  const X = e.x, Y = e.y; x.fillStyle = '#2a1c2c'; x.fillRect(X - 4, Y - 46, 38, 46); x.fillStyle = '#7a7490'; x.fillRect(X - 3, Y - 45, 36, 45); x.fillStyle = '#b0aac8'; x.fillRect(X - 3, Y - 45, 36, 3); x.fillRect(X - 3, Y - 45, 3, 45);
  x.fillStyle = '#1a1030'; x.fillRect(X + 4, Y - 37, 22, 37); for (let i = 0; i < 22; i++) { const a = i * 0.9 + t / 12, r = (i * 0.8 + t / 6) % 17; x.fillStyle = ['#4fd0b8', '#a0fff0', '#5a7aff'][i % 3]; const px = X + 15 + Math.cos(a) * r * 0.6, py = Y - 19 + Math.sin(a) * r; if (px > X + 4 && px < X + 25 && py > Y - 37 && py < Y - 1) x.fillRect(Math.round(px), Math.round(py), 2, 2); }
  x.fillStyle = '#4fd0b8'; for (const [a, b] of [[-1, 36], [30, 30], [29, 12], [-1, 16], [13, 44]]) x.fillRect(X + a, Y - b, 3, 3);
}
function drawPlayer(x, g) {
  const p = g.p, cx = p.x + p.w / 2, b = p.y + p.h, flip = p.face < 0; if (p.inv > 0 && p.freeze < 900 && Math.floor(p.inv / 4) % 2 && p.hurt <= 0) return;
  if (p.surf > 0) { x.fillStyle = '#a0e8ff'; for (let i = 0; i < 5; i++) x.fillRect(Math.round(cx - 18 + i * 8), Math.round(b - 1 + Math.sin(g.t / 4 + i) * 2), 6, 3); }
  if (p.ride && mon(g)) {
    const sid = mon(g).sid, moving = Math.abs(p.vx) > 0.2 && p.ground, bob = moving ? Math.floor(p.run / 9) % 2 : 0, seat = seatOf(sid), air = !p.ground;
    if (p.dash > 0) for (let k = 1; k < 4; k++) { x.globalAlpha = 0.28 - k * 0.06; drawMon(x, sid, cx - p.face * k * 11, b - bob, g.t, flip, { still: true }); x.globalAlpha = 1; }
    const seatX = SPECIES[sid].arch === 'sauropod' ? 2 : 3;
    sprite(x, heroSprite('ride'), cx - p.face * seatX, b - 32 + 1.5 + seat + 6 - bob, flip);
    drawMon(x, sid, cx, b - bob, p.glide || air ? g.t * 2.4 : moving ? p.run * 2.2 : g.t, flip);
    if (p.shield > 0) { x.strokeStyle = p.shield < 40 && g.t % 8 < 4 ? '#ffffff' : '#ffe08a'; x.globalAlpha = 0.85; x.lineWidth = 2; x.beginPath(); x.ellipse(Math.round(cx), Math.round(b - 17), 23, 23, 0, 0, 6.3); x.stroke(); x.globalAlpha = 0.18; x.fillStyle = '#ffe08a'; x.fill(); x.globalAlpha = 1; }
    return;
  }
  let n = 'idle'; if (p.hurt > 0) n = 'hurt'; else if (p.hang || p.vine >= 0) n = 'hang'; else if (!p.ground) n = p.vy < 0 ? 'jump' : 'fall'; else if (Math.abs(p.vx) > 0.25) n = ['run0', 'run1', 'run2', 'run1'][Math.floor(p.run / 9) % 4];
  sprite(x, heroSprite(n), cx, b + (n === 'hang' ? 2 : 1), flip);
}

// ───── 튀는 조각 · 반짝임 ─────
const FX = {
  dust: [5, ['#ffffff', '#d8d0c0'], 0.8, 18, -0.02], puff: [8, ['#ffffff', '#c8f0ff'], 1.4, 20, 0.02], poof: [12, ['#ffffff', '#c6d2e0', '#4fd0b8'], 1.7, 22, 0], hit: [10, ['#ffffff', '#ffd24a', '#ff5a4a'], 2.4, 20, 0.05], rock: [6, ['#a89080', '#6a5450', '#cdb8a4'], 2, 34, 0.18], ice: [7, ['#ffffff', '#a8dcf8', '#74b4e0'], 2, 30, 0.16], leaf: [6, ['#4aa054', '#8ad86a', '#e84a7a'], 1.6, 34, 0.08], burst: [12, ['#ffe08a', '#ff8a2a', '#e8401e'], 2.4, 24, 0.06], heal: [14, ['#ff7a9a', '#ffffff', '#ffd24a'], 1.3, 36, -0.05], splash: [14, null, 2.6, 28, 0.16],
  sk_dash: [10, ['#ffffff', '#ffd24a'], 2, 18, 0], sk_shield: [12, ['#ffe08a', '#ffffff'], 1.6, 24, 0], sk_neck: [10, ['#6aaae4', '#ffffff'], 1.6, 24, 0], sk_glide: [12, ['#ffffff', '#a0f0d8'], 2, 22, 0], sk_fire: [8, ['#ffe08a', '#ff8a2a'], 1.6, 18, 0], sk_freeze: [26, ['#ffffff', '#a8e8ff', '#74b4e0'], 3.4, 34, 0], sk_quake: [22, ['#a89080', '#d8c8b0', '#6a5450'], 3, 32, 0.16], sk_bounce: [16, ['#d8a0ff', '#a85ad8', '#ffffff'], 1.8, 30, 0], sk_blink: [18, ['#ffe03a', '#ffffff'], 2.8, 18, 0], sk_surf: [16, ['#a0e8ff', '#ffffff', '#5ac0f0'], 2, 26, 0.08],
};
export function addFx(list, e) {
  const d = FX[e.name]; if (!d) return; const cols = d[1] || liquidColors(e.liquid); for (let i = 0; i < d[0]; i++) { const a = Math.random() * 6.28, v = d[2] * (0.4 + Math.random() * 0.6); let vx = Math.cos(a) * v, vy = Math.sin(a) * v - (d[4] > 0.1 ? 1.4 : 0); if (e.name === 'sk_freeze') { vx = Math.abs(vx) * (e.face || 1) * 1.4; vy *= 0.35; } list.push({ x: e.x, y: e.y, vx, vy, g: d[4], life: d[3] * (0.6 + Math.random() * 0.4), c: cols[i % cols.length], s: 1 + Math.floor(Math.random() * 3) }); } if (list.length > 260) list.splice(0, list.length - 260);
}
export function stepFx(list) { for (let i = list.length - 1; i >= 0; i--) { const f = list[i]; f.x += f.vx; f.y += f.vy; f.vy += f.g; f.vx *= 0.97; if (--f.life <= 0) list.splice(i, 1); } }
export function drawFx(x, list) { for (const f of list) { x.fillStyle = f.c; const s = f.life < 8 ? 1 : f.s; x.fillRect(Math.round(f.x), Math.round(f.y), s, s); } }

// ───── 대결 화면 배경 ─────
const arenas = {};
export function arena(th, VW, VH) {
  const k = `${th}|${VW}|${VH}`; if (arenas[k]) return arenas[k]; for (const o in arenas) delete arenas[o];
  const [c, x] = canvas(VW, VH), P = THEME[th]; x.fillStyle = P.sky[0]; x.fillRect(0, 0, VW, VH); for (const L of backdrop(th)) for (let a = -60; a < VW; a += BGW) x.drawImage(L.c, a, VH * 0.52 - 236);
  const gy = Math.round(VH * 0.5); x.fillStyle = P.topD; x.fillRect(0, gy, VW, VH - gy); x.fillStyle = P.top; for (let y = gy; y < VH; y += 1) { const k2 = (y - gy) / (VH - gy); if ((y - gy) % 6 < 3 - k2 * 2) x.fillRect(0, y, VW, 1); }
  for (let i = 0; i < 70; i++) { const h = hash(i, 7); x.fillStyle = h % 2 ? P.topL : P.b; x.fillRect(h % VW, gy + ((h >>> 8) % Math.max(1, VH - gy)), 3 + (h % 5), 1); }
  return (arenas[k] = c);
}
export function pad(x, cx, cy, rx, ry, th) { const P = THEME[th]; for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - (y / (ry + 0.5)) ** 2)); x.fillStyle = y < -ry * 0.3 ? P.topL : y > ry * 0.55 ? P.c : P.a; x.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2, 1); } }
