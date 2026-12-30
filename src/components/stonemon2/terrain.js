// ⛰️ 지형 그리기 — 타일 판정은 네모지만 그림은 이어진 땅으로 칠한다. 8칸씩 묶어 한 번만 그려 두고 다시 쓴다
import { T, TS, ROWS } from './stages.js';
import { Px, C, mixc, ramp, noise, fbm, rnd, hash2, bayer } from './px.js';
import { AREAS } from './scenery.js';

export const CW = 8;
const store = new WeakMap(); // 그려 둔 땅은 맵 데이터와 따로 보관한다
const rc = (g) => { let v = store.get(g.tiles); if (!v) store.set(g.tiles, (v = { deco: new Map(), chunks: new Map(), busy: null })); return v; };
const firm = (t) => t === T.SOLID || t === T.ICE;
export function areaAt(g, tx) { const a = g.areas; let k = a[0]; for (const e of a) if (e.x <= tx) k = e; return k.id; }
const at = (g, x, y) => (x < 0 || x >= g.w ? T.SOLID : y < 0 ? (firm(g.tiles[x]) ? T.SOLID : T.AIR) : y >= ROWS ? T.SOLID : g.tiles[y * g.w + x]);

// ───── 장식 배치 ─────  칸마다 정해진 난수라 언제 봐도 같은 자리에 같은 것이 있다
const DECO = { // [이름, 비율]
  town: [['tuft', 5], ['flower', 5], ['bush', 2], ['stone', 1], ['fence', 1], ['barrel', 0.6], ['lamp', 0.7]], ash: [['shard', 3], ['stone', 3], ['ember', 2], ['bones', 1], ['stump', 0.6]],
  wood: [['tuft', 4], ['fern', 5], ['flower', 2], ['cap', 2], ['bush', 2], ['stone', 2], ['stump', 0.8], ['log', 0.7]], hollow: [['glowcap', 7], ['stone', 2], ['crystal', 1.4], ['fern', 1], ['bones', 0.6]],
  mire: [['reed', 5], ['tuft', 2], ['cap', 3], ['bones', 1], ['stump', 1.4], ['grave', 0.5]], mother: [['tuft', 4], ['flower', 5], ['fern', 3], ['cap', 1.5], ['lantern', 1.3], ['root', 1.6]],
  snow: [['mound', 5], ['twig', 3], ['stone', 2], ['sapling', 2], ['berry', 1.4]], crystal: [['crystal', 6], ['stone', 2], ['mound', 1], ['bones', 0.7]], pass: [['mound', 3], ['twig', 4], ['stone', 3], ['cairn', 1], ['blade', 0.7]], castle: [['candle', 2.4], ['rubble', 2], ['blade', 0.7], ['statue', 1], ['crystal', 0.8]],
  dune: [['cactus', 3], ['stone', 3], ['bones', 1.4], ['dry', 4], ['pot', 0.7]], ruins: [['pot', 3], ['rubble', 3], ['statue', 1], ['candle', 1.6], ['bones', 1.2]], canyon: [['dry', 4], ['stone', 4], ['cairn', 1.4], ['bones', 1.4], ['cactus', 1]],
  scrap: [['cog', 4], ['pipe', 2.4], ['drum', 2], ['rubble', 1.6], ['bulb', 1.4]], neon: [['bulb', 2.6], ['drum', 1.4], ['panel', 2.4], ['cog', 1]], core: [['tube', 3.4], ['cog', 3], ['pipe', 2], ['panel', 1]],
  cloud: [['puff', 6], ['flower', 3], ['tuft', 2]], star: [['crystal', 4], ['starlet', 5], ['cairn', 1]], origin: [['tuft', 4], ['flower', 5], ['eggs', 2.4], ['fern', 2], ['starlet', 1]],
};
export const GLOW = { glowcap: ['#5ae8e0', 30], crystal: ['#7ac8ff', 28], lantern: ['#ffd070', 40], lamp: ['#ffd890', 34], candle: ['#ffc870', 44], ember: ['#ff7a30', 22], bulb: ['#8ce8ff', 34], panel: ['#ff6cc8', 26], tube: ['#ffa060', 40], starlet: ['#fff0a0', 24], eggs: ['#ffd090', 26] };
export function decoAt(g, tx) {
  const K = rc(g), m = K.deco; let d = m.get(tx); if (d !== undefined) return d; d = null;
  if (!K.busy) { K.busy = new Set(); for (const e of g.ents) if (!['zone', 'meteor', 'wind', 'scene', 'chase', 'icicle', 'vine', 'heart', 'shard'].includes(e.kind)) for (let i = -1; i <= (e.w ? Math.ceil(e.w / TS) : 2); i++) K.busy.add(Math.floor(e.x / TS) + i); }
  for (let y = 5; y < ROWS; y++) if (firm(at(g, tx, y)) && at(g, tx, y - 1) === T.AIR && at(g, tx, y - 2) === T.AIR) {
    const a = areaAt(g, tx), h = hash2(tx, y, 7), D = DECO[a]; if (K.busy.has(tx) || h > (AREAS[a].brick ? 0.3 : 0.52)) break; const sum = D.reduce((s, e) => s + e[1], 0); let k = hash2(tx, 3, 11) * sum; for (const [n, w] of D) { k -= w; if (k <= 0) { d = { n, y: y * TS, x: tx * TS + 3 + Math.floor(hash2(tx, 5, 2) * 10), s: hash2(tx, 9, 4), a }; break; } } break;
  }
  m.set(tx, d); return d;
}
const rp = {}; const R = (k, cols, n = 6) => rp[k] || (rp[k] = ramp(cols, n));
const GREEN = { town: ['#2a6a4a', '#4c9c4c', '#8ccc58', '#d8f08c'], wood: ['#16484a', '#2c7a54', '#5cac58', '#b8e47c'], mire: ['#2c3440', '#4c5c4c', '#7c8c50', '#b8c070'], mother: ['#4a5a34', '#849440', '#c4bc4c', '#fff09c'], hollow: ['#1c3c64', '#2c6c8c', '#4cb4b8', '#a0f8e8'], dune: ['#5c4428', '#94703c', '#c8a45c', '#f0dc9c'], canyon: ['#4c2c24', '#844c34', '#bc7c4c', '#ecb87c'], cloud: ['#6c9cc0', '#98d0c0', '#c8f0c8', '#f8fff0'], origin: ['#4c6450', '#80a05c', '#c0cc6c', '#fff4a8'], star: ['#3c3480', '#6c60c0', '#a89cf0', '#f0ecff'] };
function paintDeco(P, d) {
  const { x, y, a, s } = d, q = rnd(Math.floor(s * 9999)), G = R(`g${a}`, GREEN[a] || GREEN.wood), W = R('wood', ['#2c1c24', '#5c3a34', '#8c5c40', '#c49460']), S = R(`s${a}`, a === 'ash' ? ['#241422', '#4c2c3c', '#7c4c50', '#b88478'] : ['snow', 'crystal', 'pass', 'castle'].includes(a) ? ['#26305c', '#4c5c90', '#8498c8', '#dce8ff'] : ['dune', 'canyon', 'ruins'].includes(a) ? ['#4c2828', '#8c5438', '#cc9058', '#ffdc9c'] : ['scrap', 'neon', 'core'].includes(a) ? ['#1c1a28', '#444658', '#84889c', '#dce4ec'] : a === 'star' || a === 'cloud' ? ['#383078', '#7068b8', '#b8b0f0', '#ffffff'] : ['#2c2834', '#5c5864', '#8c8c90', '#ccd0c4']);
  switch (d.n) {
    case 'tuft': for (let i = 0; i < 8; i++) { const h = 4 + q() * 7, l = (q() - 0.5) * 7; P.line(x + i - 3, y, x + i - 3 + l * 0.6, y - h, G[1 + (i % 4)]); } break;
    case 'fern': for (let i = -3; i <= 3; i++) { const l = 10 + q() * 5; for (let k = 0; k < l; k++) { const X = x + (i * k) / 3.2, Y = y - Math.sin((k / l) * 2.1) * l * 0.85 + Math.abs(i) * (k / l) * 1.6; P.set(X, Y, G[2]); if (k > 2) { P.set(X, Y - 1, G[4]); P.set(X + (i < 0 ? 1 : -1), Y + 1, G[1]); } } } break;
    case 'flower': for (let i = 0; i < 4; i++) { const h = 6 + q() * 7, X = x + i * 4 - 5; P.line(X, y, X + 1, y - h, G[2]); const c = [['#ff7a8c', '#ffd0d0'], ['#ffd85c', '#fff8d0'], ['#9c8cff', '#e8e0ff'], ['#ffffff', '#ffe08a']][Math.floor(q() * 4)].map(C); P.rect(X, y - h - 2, 3, 3, c[0]); P.set(X + 1, y - h - 1, c[1]); P.set(X, y - h - 2, 0); P.set(X + 2, y - h - 2, c[1]); } break;
    case 'bush': P.clump(x - 5, y - 4, 8, 6, G, { seed: x, tex: 0.8 }); P.clump(x + 6, y - 5, 9, 8, G, { seed: x + 2, tex: 0.8 }); P.clump(x, y - 9, 9, 7, G, { seed: x + 4, tex: 0.8 }); break;
    case 'stone': { const r = 4 + s * 6; P.clump(x, y - r * 0.4, r * 1.3, r * 0.85, S, { seed: x, rough: 0.16, grain: 5, tex: 0.4, light: 0.6 }); if (!['ash', 'castle'].includes(a)) for (let i = -r; i < r; i++) if (q() < 0.6) P.set(x + i, y - r * 1.02 + Math.abs(i) * 0.35, a === 'snow' || a === 'pass' ? C('#ffffff') : G[3]); break; }
    case 'cap': case 'glowcap': for (let i = 0; i < 3; i++) { const X = x + i * 7 - 7, h = 5 + q() * (d.n === 'cap' ? 5 : 13), w = 3 + q() * 3, c = d.n === 'cap' ? (a === 'mire' ? ['#6a2c74', '#c060b8', '#ffc0f0'] : ['#b83c34', '#ec7048', '#ffd8a8']) : i === 1 ? ['#8c3cc0', '#dc7cf4', '#fff0ff'] : ['#1c8ca4', '#5ce4d8', '#f0fffc'], M = ramp(c, 5); P.rect(X, y - h, 2, h, C('#e8dcc8')); P.set(X + 1, y - 1, C('#a89c90')); for (let j = 0; j < w; j++) { const k = Math.round(Math.sqrt(1 - ((w - 1 - j) / w) ** 2) * w) + 1; for (let e = -k; e <= k; e++) P.tone(X + 0.5 + e, y - h - w + j + 1, M, 0.85 - (j / w) * 0.55 - (e / k) * 0.2, 0.2); } P.set(X - 1, y - h - w * 0.5, C('#ffffff')); } break;
    case 'reed': for (let i = 0; i < 6; i++) { const h = 10 + q() * 16, X = x + i * 3 - 8; P.line(X, y, X + (q() - 0.4) * 5, y - h, G[1 + (i % 3)]); if (i % 2) P.rect(X + 1, y - h - 1, 2, 6, W[3]); } break;
    case 'stump': for (let j = 0; j < 9; j++) for (let i = -6 - (j < 3 ? 3 - j : 0); i <= 6 + (j < 3 ? 3 - j : 0); i++) P.tone(x + i, y - j, W, 0.55 - i / 16 + (hash2(x + i, 1) - 0.5) * 0.4, 0.3); P.ell(x, y - 9, 6, 2.4, W[5]); P.ell(x, y - 9, 3, 1.2, W[3]); break;
    case 'log': for (let i = -13; i <= 13; i++) for (let j = 0; j < 8; j++) P.tone(x + i, y - j, W, 0.2 + j / 11 + (hash2(Math.floor((x + i) / 3), j) - 0.5) * 0.34, 0.3); P.ell(x + 13, y - 4, 2.6, 4, W[5]); P.ell(x + 13, y - 4, 1.2, 2, W[3]); for (let i = 0; i < 12; i++) P.set(x - 10 + i * 1.6, y - 8, G[3 + (i % 2)]); break;
    case 'root': for (let t = 0; t < 1; t += 0.02) { const X = x - 14 + t * 28, h = Math.sin(t * 3.14) * 11; for (let k = 0; k < 4; k++) P.set(X, y - h + k, W[4 - k]); } break;
    case 'fence': for (const i of [-9, 0, 9]) { P.rect(x + i, y - 11, 3, 11, W[3]); P.rect(x + i, y - 11, 1, 11, W[5]); } P.rect(x - 11, y - 8, 25, 2, W[4]); P.rect(x - 11, y - 4, 25, 2, W[3]); break;
    case 'barrel': for (let j = 0; j < 12; j++) for (let i = -5; i <= 5; i++) P.tone(x + i, y - j, W, 0.72 - (i + 5) / 15 - (j === 3 || j === 9 ? 0.45 : 0), 0.2); break;
    case 'lamp': case 'lantern': { const H = d.n === 'lamp' ? 30 : 22; P.rect(x, y - H, 2, H, W[1]); P.rect(x, y - H, 1, H, W[3]); P.rect(x - 1, y - H, 8, 2, W[2]); P.rect(x + 3, y - H + 2, 5, 7, C('#3c2830')); P.rect(x + 4, y - H + 3, 3, 5, C('#ffe89c')); P.set(x + 5, y - H + 5, C('#ffffff')); break; }
    case 'shard': case 'crystal': { const M = d.n === 'shard' ? S : R(a === 'hollow' ? 'cv' : 'cc', a === 'hollow' ? ['#3c2c84', '#7c5cd0', '#c8b0ff', '#ffffff'] : ['#1c5c9c', '#3ca0d8', '#a0ecff', '#ffffff']); for (let k = 0; k < 4; k++) { const h = 7 + q() * 15, w = 2 + q() * 2, X = x + k * 5 - 7, l = (k - 1.5) * 0.16; for (let j = 0; j < h; j++) { const t = j / h, hw = Math.min(w, (t * h) / 2.4); for (let i = -hw; i <= hw; i++) P.tone(X + i + l * (h - j), y - h + j, M, i < -hw * 0.2 ? 0.92 - t * 0.35 : 0.5 - t * 0.34, 0.25); } } break; }
    case 'ember': for (let i = -7; i < 8; i++) { P.set(x + i, y - 1, C(i % 3 ? '#ff8c3c' : '#ffd86c')); if (i % 4 === 0) P.set(x + i, y - 2, C('#c83c2c')); } P.clump(x, y - 1, 6, 4, S, { seed: x }); P.rect(x - 2, y - 3, 4, 1, C('#ffb04c')); break;
    case 'bones': { const c = C('#e8dcc8'), k = C('#a08c88'); for (let i = 0; i < 5; i++) { const h = 9 - Math.abs(i - 2) * 1.6; for (let t = 0; t < h; t++) P.set(x - 9 + i * 4 + Math.sin(t / 3.4) * 2.6, y - t, t % 5 === 4 ? k : c); } P.ell(x + 12, y - 4, 4, 3.4, c); P.set(x + 13, y - 4, C('#3c2830')); P.rect(x + 12, y - 1, 5, 1, k); break; }
    case 'grave': case 'cairn': for (let i = 0; i < 4; i++) P.clump(x + (i % 2), y - 2 - i * 5, 8 - i * 1.7, 3.6, S, { seed: x + i, rough: 0.12, light: 0.62 }); break;
    case 'blade': P.rect(x, y - 15, 2, 15, S[5]); P.rect(x + 1, y - 15, 1, 15, S[3]); P.rect(x - 3, y - 17, 8, 2, C('#b89448')); P.rect(x, y - 21, 2, 4, W[3]); break;
    case 'mound': P.clump(x, y, 12 + s * 8, 5 + s * 4, R('snowm', ['#94acd8', '#c8daf4', '#f4faff', '#ffffff']), { seed: x, rough: 0.12, grain: 8, tex: 0.2, light: 0.7, flat: 0.1 }); break;
    case 'twig': case 'berry': { const h = 11 + s * 9; P.line(x, y, x - 2, y - h, W[1]); for (let k = 0; k < 4; k++) { const Y = y - 4 - (k * h) / 5, dr = k % 2 ? 1 : -1; P.line(x - 1, Y, x - 1 + dr * (6 - k), Y - 5, W[1]); P.set(x - 1 + dr * (5 - k), Y - 5, C('#ffffff')); if (d.n === 'berry') P.rect(x - 1 + dr * (6 - k), Y - 4, 2, 2, C('#e8485c')); } break; }
    case 'sapling': { const M = R('sap', ['#1c3464', '#34588c', '#5c84b4']), h = 18 + s * 12; for (let k = 0; k < 4; k++) for (let j = 0; j < h / 3; j++) { const w = 2 + j * (0.5 + k * 0.16); for (let i = -w; i <= w; i++) P.set(x + i, y - h + (k * h) / 4.6 + j, j < 2 || (i < 0 && j < 3) ? C('#f4faff') : M[i < 0 ? 4 : 2]); } P.rect(x, y - 3, 2, 3, W[1]); break; }
    case 'candle': for (const [i, h] of [[-5, 7], [0, 12], [5, 9]]) { P.rect(x + i - 1, y - h, 3, h, C('#f0e4d0')); P.rect(x + i + 1, y - h, 1, h, C('#b8a4a0')); P.rect(x + i, y - h - 3, 1, 3, C('#ffd060')); P.set(x + i, y - h - 2, C('#ffffff')); } P.rect(x - 8, y - 1, 17, 1, C('#8c7050')); break;
    case 'rubble': for (let i = 0; i < 6; i++) { const w = 3 + q() * 5; P.rect(x - 10 + i * 4, y - 2 - q() * 4, w, 4, S[1 + (i % 3)]); P.rect(x - 10 + i * 4, y - 3 - q() * 3, w, 1, S[4]); } break;
    case 'statue': for (let j = 0; j < 30; j++) { const w = j < 6 ? 8 : j < 20 ? 5 + Math.sin(j / 3) : j < 28 ? 3.4 : 2; for (let i = -w; i <= w; i++) P.tone(x + i, y - j, S, 0.6 - (i / w) * 0.4 + (noise((x + i) / 3, j / 3, 5) - 0.5) * 0.3, 0.3); } P.rect(x - 9, y - 6, 19, 1, S[5]); break;
    case 'cactus': { const M = R('cac', ['#1c4440', '#34744c', '#7cb058', '#dce884']), h = 15 + s * 12; for (const [o, y0, y1, w] of [[0, h, 0, 3], [-7, h * 0.7, h * 0.34, 1.6], [7, h * 0.86, h * 0.46, 1.6]]) for (let j = y1; j < y0; j++) for (let i = -w; i <= w; i++) P.tone(x + o + i, y - j, M, 0.62 - (i / w) * 0.36, 0.3); P.rect(x - 7, y - h * 0.36, 7, 3, M[2]); P.rect(x, y - h * 0.48, 7, 3, M[2]); P.rect(x - 1, y - h - 2, 3, 2, C('#ff7c9c')); break; }
    case 'dry': for (let i = 0; i < 7; i++) P.line(x + i - 3, y, x + (i - 3) * 2.2, y - 5 - q() * 7, G[1 + (i % 4)]); break;
    case 'pot': for (let j = 0; j < 12; j++) { const w = j < 9 ? 3 + Math.sin((j / 9) * 3) * 3 : 3; for (let i = -w; i <= w; i++) P.tone(x + i, y - j, R('pot', ['#5c2c24', '#a85c3c', '#e4a064', '#ffdca0']), 0.66 - (i / w) * 0.4 + (j === 5 ? 0.3 : 0), 0.3); } break;
    case 'cog': { const r = 5 + s * 5; for (let a = 0; a < 6.283; a += 0.05) for (let k = r * 0.4; k < r + ((a * 1.6) % 1 < 0.5 ? 2 : 0); k++) P.tone(x + Math.cos(a) * k, y - r * 0.6 + Math.sin(a) * k, S, 0.6 - Math.cos(a) * 0.2 - Math.sin(a) * 0.3, 0.3); break; }
    case 'pipe': for (let j = 0; j < 16; j++) for (let i = -3; i <= 3; i++) P.tone(x + i, y - j, S, 0.7 - i / 9 + (j > 12 ? 0.2 : 0), 0.3); for (let i = 0; i < 12; i++) for (let j = 0; j < 6; j++) P.tone(x + i, y - 16 - j, S, 0.3 + j / 9, 0.3); break;
    case 'drum': { const M = R('drum', ['#4c1c28', '#a43c34', '#e88448', '#ffd48c']); for (let j = 0; j < 15; j++) for (let i = -6; i <= 6; i++) P.tone(x + i, y - j, M, 0.66 - i / 15 - (j % 5 === 4 ? 0.28 : 0), 0.2); P.rect(x - 6, y - 15, 13, 1, M[5]); break; }
    case 'bulb': P.rect(x, y - 26, 2, 26, S[2]); P.rect(x, y - 26, 1, 26, S[4]); P.rect(x - 2, y - 32, 6, 6, C('#7ce0ff')); P.rect(x - 1, y - 31, 4, 4, C('#ffffff')); P.rect(x - 3, y - 33, 8, 1, S[3]); break;
    case 'panel': P.rect(x - 8, y - 14, 17, 12, S[1]); P.rect(x - 7, y - 13, 15, 10, C('#140c24')); for (let i = 0; i < 9; i++) P.rect(x - 6 + (i % 3) * 5, y - 12 + Math.floor(i / 3) * 3, 1 + q() * 4, 1, C(['#ff6cc8', '#6ce8ff', '#fff08c'][i % 3])); P.rect(x - 1, y - 2, 3, 2, S[2]); break;
    case 'tube': for (let j = 0; j < 24; j++) for (let i = -6; i <= 6; i++) { if (j < 3 || j > 20) P.tone(x + i, y - j, S, 0.7 - i / 16, 0.2); else if (Math.abs(i) > 4) P.set(x + i, y - j, C(i < 0 ? '#ffe0c0' : '#7c5c64')); else P.set(x + i, y - j, C(j < 14 ? '#5c2c34' : '#3c2430')); } P.ell(x, y - 11, 3.4, 4.4, C('#ffb870')); P.ell(x - 1, y - 12, 1.4, 1.8, C('#ffffff')); break;
    case 'puff': P.clump(x, y - 1, 11 + s * 8, 6 + s * 4, R('puff', ['#b4bcf0', '#e0e0fc', '#ffffff', '#ffffff']), { seed: x, rough: 0.2, grain: 6, tex: 0.2, light: 0.7, flat: 0.1 }); break;
    case 'starlet': { const h = 8 + s * 9; P.line(x, y, x, y - h, G[2]); const c = C('#fff0a0'); P.rect(x - 2, y - h - 1, 5, 1, c); P.rect(x, y - h - 3, 1, 5, c); P.set(x, y - h - 1, C('#ffffff')); break; }
    case 'eggs': for (const [i, r] of [[-7, 4], [1, 6], [9, 3.4]]) P.ell(x + i, y - r, r * 0.8, r, (a, b2, u, v) => P.tone(a, b2, R('egs', ['#7c6480', '#c8a8a8', '#fff0d0']), 0.72 - u * 0.3 - v * 0.3 - (noise(a / 2, b2 / 2, 4) > 0.62 ? 0.25 : 0), 0.3)); break;
    default: break;
  }
}
// 가까이 선 큰 나무 · 기둥 (땅 바로 뒤)
function backdropProp(P, g, tx) {
  const a = areaAt(g, tx), step = { wood: 19, mire: 23, mother: 27, castle: 16, hollow: 21, town: 0, pass: 0, ruins: 18, core: 20, star: 24, scrap: 26 }[a]; if (!step || tx % step !== 7) return; let y = 0; for (let r = 6; r < ROWS; r++) if (firm(at(g, tx, r)) && at(g, tx, r - 1) === T.AIR) { y = r * TS; break; } if (!y || !firm(at(g, tx + 1, y / TS)) || !firm(at(g, tx - 1, y / TS))) return;
  const x = tx * TS + 8, s = tx; if (a === 'scrap' || a === 'core') { const M = R(`pp${a}`, ['#1c1624', '#4c3c44', '#8c6c60', '#dcb088']); for (let j = 0; j < y; j++) for (let i = -7; i <= 7; i++) P.tone(x + i, y - j, M, 0.66 - (i / 7) * 0.5 + (j % 44 < 4 ? 0.2 : 0), 0.3); P.rect(x - 11, y - 7, 23, 7, M[3]); P.rect(x - 11, y - 7, 23, 1, M[5]); return; }
  if (['castle', 'ruins', 'star'].includes(a)) { const M = R(`pil${a}`, a === 'ruins' ? ['#2c1c24', '#5c3c34', '#94684c', '#d8a874'] : a === 'star' ? ['#1c1650', '#3c3084', '#6c5cc0', '#c0b0ff'] : ['#141a3c', '#2c3868', '#506098', '#8ca4d4']); for (let j = 0; j < y; j++) for (let i = -11; i <= 11; i++) P.tone(x + i, y - j, M, 0.62 - (i / 11) * 0.46 + (Math.abs(i) % 5 === 0 ? -0.18 : 0.06) + (j < 10 || j % 60 < 2 ? 0.16 : 0), 0.3); P.rect(x - 15, y - 9, 31, 9, M[3]); P.rect(x - 15, y - 9, 31, 2, M[5]); return; }
  if (a === 'hollow') { const M = R('hc', ['#14507c', '#2094ac', '#54dcd4', '#d0fff4'], 8), St = R('hs', ['#2c3468', '#5c6ca0', '#a0c0dc', '#e4f8ff']); const h = 58 + hash2(s, 1) * 30, w = 44 + hash2(s, 2) * 22; for (let j = 0; j < h; j++) { const t = j / h, hw = 4 + t * 4; for (let i = -hw; i <= hw; i++) P.tone(x + i + Math.sin(t * 2) * 5, y - h + j, St, 0.6 - (i / hw) * 0.4, 0.4); } for (let j = -w * 0.36; j <= 3; j++) { const t = (j + w * 0.36) / (w * 0.36 + 3), hw = (w / 2) * Math.sqrt(1 - (1 - t) ** 2.2); for (let i = -hw; i <= hw; i++) P.tone(x + i, y - h + j, M, 0.95 - t * 0.6 - (i / hw) * 0.24 + (hash2(Math.round(i / 5), Math.round(j / 4), s) > 0.84 ? 0.3 : 0), 0.4); } return; }
  const w = a === 'mother' ? 34 : a === 'mire' ? 20 : 26, M = R(`t${a}`, a === 'mire' ? ['#1c1830', '#3c3450', '#645870', '#a098a0'] : a === 'mother' ? ['#3c2830', '#7c5440', '#bc8850', '#f4d088'] : ['#142c34', '#2c5048', '#5c8058', '#a8c878'], 8);
  for (let j = 0; j < y + 4; j++) { const f = Math.max(0, 1 - j / 34), hw = w / 2 + f * f * w * 0.75 + Math.sin(j / 23 + s) * 1.4; for (let i = -hw; i <= hw; i++) { const u = i / hw, b = noise((x + i) / 2.6 + Math.sin(j / 15) * 0.9, j / 13, s) - 0.5; P.tone(x + i, y + 3 - j, M, 0.5 - u * 0.36 + b * 0.75 + (u < -0.86 ? 0.2 : 0), 0.3); } }
  const gl = R(`g${a}`, GREEN[a]); for (let i = 0; i < 26; i++) { const h2 = hash2(i, s, 3) * 70; P.set(x - w / 2 + hash2(i, s) * w * 0.6, y - h2, gl[3]); P.set(x - w / 2 + 1 + hash2(i, s) * w * 0.6, y - h2, gl[2]); }
}

// ───── 땅 한 묶음 ─────
const soilR = {}, capR = {};
function paintChunk(g, cx) {
  const X0 = cx * CW * TS, P = new Px(CW * TS, ROWS * TS); P.ox = X0;
  for (let tx = cx * CW - 4; tx < (cx + 1) * CW + 4; tx++) if (tx >= 0 && tx < g.w) backdropProp(P, g, tx);
  for (let tx = cx * CW; tx < (cx + 1) * CW; tx++) {
    if (tx >= g.w) break; const a = areaAt(g, tx), A = AREAS[a], rampS = (id) => soilR[id] || (soilR[id] = ramp(AREAS[id].soil, 9)), rampC = (id) => capR[id] || (capR[id] = ramp(AREAS[id].cap, 6)), S0 = rampS(a), C0 = rampC(a), edge = g.areas.findIndex((e, k) => k && Math.abs(e.x - tx - 0.5) < 6), eL = edge > 0 ? g.areas[edge - 1].id : a, eR = edge > 0 ? g.areas[edge].id : a, eX = edge > 0 ? g.areas[edge].x * TS : 0; let So = S0, Ca = C0; const icy = ['snow', 'crystal', 'pass', 'castle'].includes(a);
    for (let ty = 0; ty < ROWS; ty++) {
      const t0 = at(g, tx, ty); if (!firm(t0)) continue; const air = []; for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) if ((b || c) && !firm(at(g, tx + b, ty + c))) air.push([b * 16, c * 16]);
      const up = !firm(at(g, tx, ty - 1)), dn = !firm(at(g, tx, ty + 1)), lf = !firm(at(g, tx - 1, ty)), rt = !firm(at(g, tx + 1, ty)), up2 = !up && !firm(at(g, tx, ty - 2)); const X = tx * TS, Y = ty * TS, ice = t0 === T.ICE && (up || up2);
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
        const wx = X + i, wy = Y + j; if (up && ((lf && i + j < 3) || (rt && 15 - i + j < 3))) continue; if (dn && ((lf && i + 15 - j < 4) || (rt && 30 - i - j < 4))) continue;
        let d = 99; for (const [b, c] of air) { const dx = b > 0 ? b - i : b < 0 ? i - b - 15 : 0, dy = c > 0 ? c - j : c < 0 ? j - c - 15 : 0, e = Math.sqrt(dx * dx + dy * dy); if (e < d) d = e; }
        let c; if (edge > 0) { const right = bayer(wx, wy) * 0.7 + hash2(wx, wy, 3) * 0.3 < 0.5 + (wx - eX) / 170; So = rampS(right ? eR : eL); Ca = rampC(right ? eR : eL); } // 구역 경계는 흙빛이 점점이 섞여 넘어간다
        const depth = up ? j : up2 ? j + 16 : 99, capH = A.brick ? 5 : (icy ? 6 : 5) + (noise(wx / 5, tx > 0 ? 1 : 1, 3) * 5) + (hash2(wx, 2) > 0.7 ? 2 : 0);
        if (ice && depth < 11) { const gl = (wx + wy * 2) % 37; c = depth < 1 ? C('#ffffff') : depth < 2 ? C('#d8f6ff') : gl < 3 || gl === 6 ? C('#c4f0ff') : mixc(C('#8cd4f4'), C('#3c7cc0'), Math.min(1, Math.floor((depth / 11) * 5 + bayer(wx, wy)) / 5)); } else if (A.brick) {
          const row = Math.floor(wy / 8), bx = (wx + (row % 2) * 8) % 16, jn = wy % 8 === 0 || bx === 0; if (depth < capH) c = depth < 1 ? Ca[5 - 5] : depth < 4 ? Ca[1 + (wx % 24 < 1 ? 2 : 0)] : Ca[4]; else { const v = d / 40 + (hash2(Math.floor((wx + (row % 2) * 8) / 16), row, 5) - 0.5) * 0.18 + (jn ? 0.22 : 0) - (wy % 8 === 1 ? 0.07 : 0); c = So[Math.max(0, Math.min(8, Math.round(v * 8 + (bayer(wx, wy) - 0.5) * 0.4)))]; }
        } else if (depth < capH) { const v = depth / capH; c = depth < 1 ? Ca[0] : Ca[Math.max(0, Math.min(5, Math.round(0.6 + v * 4.6 + (noise(wx / 2.3, wy / 1.6, 5) - 0.5) * 3.4)))]; } else {
          const n = fbm(wx / 13, wy / 9, 21), sten = noise(wx / 6.5, wy / 5, 31); let v = d / 33 + (n - 0.5) * 0.42; if (sten > 0.66 && d > 5 && d < 34) v += sten > 0.71 ? -0.13 : 0.16; if (d < 1.5 && !up) v = lf || dn ? 0.02 : 0.34; if (depth < capH + 2.2) v = 0.5; v = Math.min(1, v); c = So[Math.max(0, Math.min(8, Math.round(v * 8 + (bayer(wx, wy) - 0.5) * 0.7)))];
          if (a === 'ash' && noise(wx / 7, wy / 11, 77) > 0.47 && noise(wx / 7, wy / 11, 77) < 0.5 && d < 26) c = C(d < 12 ? '#ff8c3c' : '#a83430');
          if (a === 'hollow' && hash2(wx, wy, 9) > 0.996 && d < 30) c = C('#6ce8e0'); if (a === 'crystal' && hash2(wx, wy, 9) > 0.994 && d < 30) c = C('#a0ecff');
        }
        P.set(wx, wy, c);
      }
      // 아래로 늘어지는 것
      if (dn && ty < ROWS - 1 && !['scrap', 'neon', 'core', 'cloud', 'star'].includes(a)) for (let i = 1; i < 15; i++) { const h = hash2(X + i, ty, 13); if (h > 0.42) continue; const L = (icy ? 4 : 3) + h * (A.cave || icy ? 34 : 22); if (icy) { if (i % 4 !== 1) continue; for (let k = 0; k < L; k++) { const w = Math.max(0, 1.6 * (1 - k / L)); for (let e = -w; e <= w; e++) P.set(X + i + e, Y + 16 + k, C(e < 0 ? '#eafcff' : k < L * 0.5 ? '#9cd4f4' : '#d0f4ff')); } } else if (i % 3 === 0) for (let k = 0; k < L; k++) P.set(X + i + Math.sin(k / 5 + i) * 1.2, Y + 15 + k, Ca[Math.min(5, 2 + (k % 5 === 0 ? 0 : 1) + (k < 3 ? 1 : 0))]); }
    }
  }
  for (let tx = cx * CW - 2; tx < (cx + 1) * CW + 2; tx++) if (tx >= 0 && tx < g.w) { const d = decoAt(g, tx); if (d) paintDeco(P, d); }
  return P.toCanvas();
}
export function chunk(g, cx) { const m = rc(g).chunks; let c = m.get(cx); if (!c) { c = paintChunk(g, cx); m.set(cx, c); if (m.size > 16) { let far = null, fd = -1; for (const k of m.keys()) { const d = Math.abs(k - cx); if (d > fd) { fd = d; far = k; } } m.delete(far); } } return c; }
export const hasChunk = (g, cx) => cx < 0 || cx * CW >= g.w || rc(g).chunks.has(cx);

// ───── 맨 앞 그림자 풍경 ───── 화면 아래를 스쳐 가는 검은 잎 · 바위
const fgc = {};
export function foreground(area) {
  if (fgc[area]) return fgc[area]; const A = AREAS[area], P = new Px(640, 72, true), c = A.fg.map(C), q = rnd(area.length * 77 + area.charCodeAt(0)); const base = 60;
  for (let i = 0; i < 7; i++) { const x = i * 92 + q() * 30; if (['town', 'wood', 'mother', 'mire', 'origin'].includes(area)) { for (let k = 0; k < 13; k++) { const a = -2.7 + (k / 12) * 2.3, l = 26 + q() * 26; for (let t = 0; t < l; t++) { const w = Math.sin((t / l) * 3.14) * 3.4, X = x + Math.cos(a) * t, Y = base + 8 + Math.sin(a) * t + (t / l) ** 2 * 13; P.rect(X, Y, 1.6 + w, 1.6 + w * 0.7, c[k % 2]); } } } else if (['ash', 'pass', 'snow', 'dune', 'canyon', 'cloud'].includes(area)) P.clump(x, base + 14, 34 + q() * 20, 22 + q() * 12, [c[1], c[0]], { seed: i, rough: 0.2, grain: 9 }); else for (let k = 0; k < 4; k++) { const h = 20 + q() * 34, w = 5 + q() * 7; for (let j = 0; j < h; j++) P.rect(x + k * 12 - (w * j) / h / 1, base + 12 - h + j, ((w * j) / h) * 2 + 1, 1, c[k % 2]); } }
  return (fgc[area] = P.toCanvas());
}
