// 🖌️ 도트 붓 — 픽셀 버퍼에 직접 칠하는 작은 그림 도구. 배경 · 지형 · 장식 · 초상화가 모두 이 붓을 쓴다
import { canvas } from './art.js';

const cc = new Map();
export function C(hex) { let v = cc.get(hex); if (v === undefined) { const n = parseInt(hex.slice(1), 16); v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; cc.set(hex, v); } return v; }
export const mixc = (a, b, t) => { const f = (s) => { const x = (a >>> s) & 255, y = (b >>> s) & 255; return Math.round(x + (y - x) * t) << s; }; return ((a & 0xff000000) | f(0) | f(8) | f(16)) >>> 0; };
// 몇 가지 색을 n단계로 부드럽게 늘린 색표
export function ramp(cols, n) { const k = cols.map(C), out = []; for (let i = 0; i < n; i++) { const v = (i / (n - 1)) * (k.length - 1), a = Math.min(k.length - 2, Math.floor(v)); out.push(mixc(k[a], k[a + 1], v - a)); } return out; }
const B8 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
export const bayer = (x, y) => (B8[(y & 7) * 8 + (x & 7)] + 0.5) / 64;
export const hash2 = (x, y, s = 0) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function rnd(seed) { let a = seed | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// 부드러운 무늬: px 를 주면 가로로 이어진다
export function noise(x, y, s = 0, px = 0) { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = (a) => (px ? ((a % px) + px) % px : a); const a = hash2(w(x0), y0, s), b = hash2(w(x0 + 1), y0, s), c = hash2(w(x0), y0 + 1, s), d = hash2(w(x0 + 1), y0 + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export const fbm = (x, y, s = 0, px = 0) => noise(x, y, s, px) * 0.55 + noise(x * 2, y * 2, s + 1, px * 2) * 0.29 + noise(x * 4, y * 4, s + 2, px * 4) * 0.16;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

export class Px {
  constructor(w, h, wrap = false) { this.w = w; this.h = h; this.wrap = wrap; this.d = new Uint32Array(w * h); this.ox = 0; this.oy = 0; }
  set(x, y, c) { x = Math.round(x) - this.ox; y = Math.round(y) - this.oy; if (this.wrap) x = ((x % this.w) + this.w) % this.w; else if (x < 0 || x >= this.w) return; if (y < 0 || y >= this.h) return; this.d[y * this.w + x] = c; }
  get(x, y) { x = Math.round(x) - this.ox; y = Math.round(y) - this.oy; if (this.wrap) x = ((x % this.w) + this.w) % this.w; else if (x < 0 || x >= this.w) return 0; if (y < 0 || y >= this.h) return 0; return this.d[y * this.w + x]; }
  rect(x, y, w, h, c) { x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  // 값(0~1)을 색표에서 골라 디더로 섞어 찍는다
  tone(x, y, R, v, dith = 0.7) { const k = clamp(v) * (R.length - 1) + (bayer(x, y) - 0.5) * dith; this.set(x, y, R[Math.max(0, Math.min(R.length - 1, Math.round(k)))]); }
  line(x0, y0, x1, y1, c, th = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n; if (th <= 1) this.set(x, y, c); else this.rect(x - th / 2, y - th / 2, th, th, c); } return this; }
  ell(cx, cy, rx, ry, f) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / rx, v = (y - cy) / ry, q = u * u + v * v; if (q <= 1) { if (typeof f === 'number') this.set(x, y, f); else f(x, y, u, v, q); } } return this; }
  // 잎 뭉치 · 구름 · 연기: 왼쪽 위에서 빛을 받는 울퉁불퉁한 덩어리
  clump(cx, cy, rx, ry, R, { seed = 1, rough = 0.34, grain = 3, tex = 0.5, light = 0.55, flat = 0 } = {}) {
    for (let y = Math.floor(cy - ry * 1.2); y <= cy + ry * 1.2; y++) { if (flat && y > cy + ry * flat) break; for (let x = Math.floor(cx - rx * 1.2); x <= cx + rx * 1.2; x++) { const u = (x - cx) / rx, v = (y - cy) / ry, e = 1 - rough * (noise(x / (grain * 1.4), y / (grain * 1.4), seed) - 0.25); if (u * u + v * v > e) continue; this.tone(x, y, R, light - v * 0.42 - u * 0.2 + (noise(x / grain, y / (grain * 0.8), seed + 7) - 0.5) * tex, 0.5); } }
    return this;
  }
  // 바깥 테두리를 한 겹 두른다
  outline(c, diag = false) { const o = this.d.slice(), { w, h } = this; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (o[y * w + x]) continue; let n = 0; for (const [a, b] of diag ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < w && Y < h && o[Y * w + X]) n = 1; } if (n) this.d[y * w + x] = c; } return this; }
  toCanvas() { const [c, x] = canvas(this.w, this.h), im = x.createImageData(this.w, this.h); new Uint32Array(im.data.buffer, im.data.byteOffset, this.d.length).set(this.d); x.putImageData(im, 0, 0); return c; }
}
