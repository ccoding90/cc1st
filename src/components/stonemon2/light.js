// 💡 빛 — 어두운 막을 만들고 등불 · 용암 · 버섯 자리만 밝힌 뒤 화면에 곱한다. 빛 번짐은 더하기로 한 번 더 얹는다
import { canvas } from './art.js';
import { bayer } from './px.js';

const orbs = {};
function orb(hex, r) { // 단계가 보이는 도트 빛덩이
  r = Math.max(8, Math.round(r / 4) * 4); const k = `${hex}|${r}`; if (orbs[k]) return orbs[k]; const [c, x] = canvas(r * 2, r * 2), im = x.createImageData(r * 2, r * 2), n = parseInt(hex.slice(1), 16);
  for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) { const d = Math.hypot(i - r + 0.5, j - r + 0.5) / r; if (d >= 1) continue; const v = Math.min(1, Math.floor((1 - d) ** 1.25 * 9 + bayer(i, j) * 0.9) / 8), o = (j * r * 2 + i) * 4; im.data[o] = n >> 16; im.data[o + 1] = (n >> 8) & 255; im.data[o + 2] = n & 255; im.data[o + 3] = v * 255; }
  x.putImageData(im, 0, 0); return (orbs[k] = c);
}
let lay = null, lw = 0, lh = 0, vig = null;
export function applyLight(x, VW, VH, amb, lights, { glow = 0.3 } = {}) {
  if (!lay || lw !== VW || lh !== VH) { lay = canvas(VW, VH); [lw, lh] = [VW, VH]; }
  const [c, l] = lay; l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1; l.fillStyle = amb; l.fillRect(0, 0, VW, VH); l.globalCompositeOperation = 'lighter';
  for (const e of lights) { if (e.x < -e.r || e.x > VW + e.r || e.y < -e.r || e.y > VH + e.r) continue; l.globalAlpha = Math.min(1, e.a ?? 0.8); l.drawImage(orb(e.c, e.r), Math.round(e.x - e.r), Math.round(e.y - e.r)); }
  l.globalAlpha = 1; l.globalCompositeOperation = 'source-over'; x.globalCompositeOperation = 'multiply'; x.drawImage(c, 0, 0); x.globalCompositeOperation = 'lighter';
  for (const e of lights) { if (!e.g || e.x < -e.r || e.x > VW + e.r) continue; const r = Math.max(8, e.r * 0.5); x.globalAlpha = glow * e.g; x.drawImage(orb(e.c, r), Math.round(e.x - r), Math.round(e.y - r)); } x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
}
export function vignette(x, VW, VH, k = 0.5) { // 가장자리를 살짝 어둡게
  if (!vig || vig.w !== VW || vig.h !== VH) { const [c, v] = canvas(VW, VH), im = v.createImageData(VW, VH); for (let j = 0; j < VH; j++) for (let i = 0; i < VW; i++) { const a = (i / VW - 0.5) * 2, b = (j / VH - 0.5) * 2, d = Math.max(0, a * a * 0.75 + b * b * 0.8 - 0.62) * 0.95, o = (j * VW + i) * 4; im.data[o] = 12; im.data[o + 1] = 6; im.data[o + 2] = 26; im.data[o + 3] = Math.min(200, Math.floor(d * 9 + bayer(i, j)) * 22); } v.putImageData(im, 0, 0); vig = { c, w: VW, h: VH }; }
  x.globalAlpha = k; x.drawImage(vig.c, 0, 0); x.globalAlpha = 1;
}
export const lerpHex = (a, b, t) => { const f = (h, s) => (parseInt(h.slice(1), 16) >> s) & 255; return `rgb(${[16, 8, 0].map((s) => Math.round(f(a, s) + (f(b, s) - f(a, s)) * t)).join()})`; };
