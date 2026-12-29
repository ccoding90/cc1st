// 🎨 스톤몬스터2 도트 그림 — 외부 이미지 없이 '도트 배열'과 무늬 규칙으로 캐릭터 · 타일 · 함정 · 배경을 그린다
import { T } from './stages.js';

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
export function rng(s) { s = s % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// ───── 도트 배열 → 캔버스 ─────  글자 하나가 도트 하나, '.' 은 투명
export function dots(rows, pal) {
  const [c, x] = canvas(Math.max(...rows.map((r) => r.length)), rows.length);
  rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) { const col = pal[r[i]]; if (col) { x.fillStyle = col; x.fillRect(i, y, 1, 1); } } });
  return c;
}

// ───── 주인공 스톤이 (16x22) ───── 돌알 모자를 눌러쓴 꼬마 탐험가
const HERO_PAL = { k: '#2a1c2c', h: '#8f9bb0', H: '#c6d2e0', d: '#66718a', c: '#4fd0b8', s: '#ffd3ab', S: '#eaa983', e: '#2a1c2c', w: '#ffffff', p: '#ff9a8a', r: '#ff7038', R: '#c8462a', t: '#c98a4a', T: '#94602f', b: '#5a4030', y: '#ffd24a' };
const HEAD = [
  '.....kkkkkk.....',
  '...kkHHHhhhkk...',
  '..kHHHhhhchhhk..',
  '..kHHhhhcchhdk..',
  '.kHHhhhhhchhhdk.',
  '.khhcchhhhhhhdk.',
  '.kdhhcddddddddk.',
  '.kkkkkkkkkkkkkk.',
  '..kSssssssssk...',
  '..kSssesssesk...',
  '..kSssesssesk...',
  '..kSspssssspk...',
  '...kkSsssskk....',
];
const HEAD_HURT = HEAD.slice(0, 9).concat(['..kSseesseesk...', '..kSssssssssk...', '..kSssskksssk...', '...kkSsssskk....']);
const BODY = {
  idle: ['..kRrrrrrrrk....', '.krkttttttksk...', '.kRkttyyttksk...', '..k.kttttttk....', '....kTTTTTTk....', '....kTk..kTk....', '....kbk..kbk....', '....kbbk.kbbk...', '................'],
  run0: ['.kkRrrrrrrrk....', 'krrkttttttkssk..', 'kRk.kttyyttksk..', '.k.sktttttttk...', '....kTTTTTTTk...', '...kTTk..kTTk...', '..kbbk....kbbk..', '..kbk......kbbk.', '................'],
  run1: ['..kRrrrrrrrk....', 'kkrkttttttksk...', 'krRkttyyttksk...', '.kk.kttttttk....', '....kTTTTTTk....', '.....kTTTTk.....', '.....kbkkbk.....', '.....kbbkbbk....', '................'],
  run2: ['.kkRrrrrrrrk....', 'krrkttttttksk...', 'kRkskttyyttk....', '.kkskttttttk....', '....kTTTTTTk....', '....kTTk.kTTk...', '...kbbk...kbbk..', '...kbbk....kbk..', '................'],
  jump: ['.kkRrrrrrrrkkk..', 'krrkttttttkssk..', 'kRk.kttyyttkk...', '.k..kttttttk....', '....kTTTTTTTk...', '....kTTk.kTTk...', '...kbbk...kbbk..', '..kbbk.....kk...', '................'],
  fall: ['krkRrrrrrrrk.kk.', 'kRrkttttttkkssk.', '.kk.kttyyttkkk..', '....kttttttk....', '....kTTTTTTk....', '...kTTk.kTTk....', '...kbk...kbk....', '...kbbk..kbbk...', '................'],
  ride: ['..kRrrrrrrrk....', '.krkttttttkssk..', '.kRkttyyttkssk..', '..k.kttttttkk...', '....kTTTTTTTk...', '.....kkTTTTTbk..', '.......kkkkbbk..', '..........kkk...', '................'],
};
const HANG = [
  '..........kk.kk.', '.........kssksk.',
  ...HEAD.map((r) => r).slice(0, 13).map((r, i) => (i < 6 ? r.slice(0, 13) + (i < 5 ? 'ksk'.slice(0, 3) : r.slice(13)) : r)),
  '..kRrrrrrrrk....', '.krkttttttk.....', '.kRkttyyttk.....', '....kttttttk....', '....kTTTTTTk....', '....kTk.kTk.....', '....kbk.kbk.....',
];
let HERO = null;
export function heroSprite(name) {
  if (!HERO) { HERO = {}; for (const k in BODY) HERO[k] = dots(HEAD.concat(BODY[k]), HERO_PAL); HERO.hurt = dots(HEAD_HURT.concat(BODY.fall), HERO_PAL); HERO.hang = dots(HANG, HERO_PAL); }
  return HERO[name] || HERO.idle;
}

// ───── 조련사 (16x22) ───── 색만 바꿔 지역별로 쓴다
const TRAINER = [
  '......kkkk......', '....kkaaaakk....', '...kaaaaaaaak...', '..kaaAAAAAaaak..', '..kaAkkkkkkAak..', '..kaksssssskak..', '..kakssessesk...', '..kakssessesk...', '..kakssssssk....', '...kkkssskkk....',
  '...kgggggggk....', '..kaakggggkaak..', '.kaaakaaaakaaak.', '.kaakaaaaaakaak.', '.kskkaaggaakksk.', '..k.kaaggaak.k..', '....kaaaaaak....', '....kAAAAAAk....', '....kAk..kAk....', '....kbk..kbk....', '....kbbk.kbbk...', '................',
];
const TPAL = { village: ['#6ab86a', '#3f8a4a', '#ffe08a'], volcano: ['#c23a34', '#7a1f2a', '#ffb23a'], forest: ['#6a4ab0', '#432a7a', '#9ae05a'], winter: ['#4a7ac8', '#2a4a8a', '#e8f8ff'] };
const tcache = {};
export function trainerSprite(theme) { return (tcache[theme] = tcache[theme] || dots(TRAINER, { k: '#1e1424', s: '#f4c49a', e: '#1e1424', b: '#3a2a30', a: TPAL[theme][0], A: TPAL[theme][1], g: TPAL[theme][2] })); }

// ───── 작은 물건 ─────
export const ITEMS = {
  heart: ['.kk.kk.', 'krrkrrk', 'krwrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'],
  heart0: ['.kk.kk.', 'kddkddk', 'kdddddk', 'kdddddk', '.kdddk.', '..kdk..', '...k...'],
  stone: ['..kkk..', '.kHhhk.', 'kHhchhk', 'khcchdk', 'khhhcdk', '.kdddk.', '..kkk..'],
  egg: ['.....kkkkkk.....', '....kHHHhhhk....', '...kHHhhhchhk...', '..kHHhhhcchhhk..', '..kHhhchhchhdk..', '.kHhhcchhhhhhdk.', '.kHhhchhhhhchdk.', '.khhhhhhchhcchdk', '.khhchhcchhchhdk', '.khhcchhhhhhhhdk', '..khhchhhhchhdk.', '..kkhhhhhhhhddk.', '....kddddddkk...', '.....kkkkkk.....'],
  sign: ['kkkkkkkkkkkkkk', 'kLlllllllllllk', 'klkkklkkkklklk', 'klllllllllllLk', 'klkkkklkklkklk', 'klllllllllllMk', 'kkkkkkkkkkkkkk', '.....kMMk.....', '.....kMMk.....', '.....kMMk.....', '.....kMMk.....'],
  dummy: ['....kkkkkk......', '..kkyyyyyykk....', '.kyyYyyyyYyyk...', '.kkkkkkkkkkkk...', '..kLlkllklLk....', '..kllkllkllk....', '..kllllllllk....', '...kkrrrrkk.....', 'kkkkkrRRrkkkkk..', 'klMlkrrrrklMlk..', 'kkkkkrRRrkkkkk..', '....krrrrk......', '....kkMMkk......', '......MM........', '......MM........', '.....kMMk.......'],
};
const IPAL = { k: '#2a1c2c', r: '#ff4a5a', R: '#b82a40', w: '#ffe0e0', d: '#5a4a60', H: '#c6d2e0', h: '#8f9bb0', c: '#4fd0b8', L: '#f0c888', l: '#d8a060', M: '#8a5a30', y: '#ffd86a', Y: '#d8a030' };
const icache = {};
export function item(name) { return (icache[name] = icache[name] || dots(ITEMS[name], name === 'heart0' ? { ...IPAL, d: '#4a3e54' } : IPAL)); }

// ───── 지형 타일 16x16 ─────
export const THEME = {
  village: { a: '#a8743f', b: '#8a5a30', c: '#6b4224', d: '#4e2e1a', top: '#7ed04a', topD: '#4a9a34', topL: '#c0f07a', sky: ['#5ab4f0', '#8fd2f6', '#c4ecf8', '#f4f8d8'], liq: ['#5ac0f0', '#3a90d8', '#d8f8ff'] },
  volcano: { a: '#6a4a50', b: '#523640', c: '#3c2530', d: '#281822', top: '#8a6a68', topD: '#5a4048', topL: '#c09a8a', sky: ['#3a1028', '#7a1c2c', '#c83c2c', '#ff9a4a'], liq: ['#ff8a2a', '#e8401e', '#ffe08a'] },
  forest: { a: '#6a5438', b: '#50402c', c: '#3a3022', d: '#262018', top: '#3f9a52', topD: '#236a42', topL: '#8ad86a', sky: ['#0f3440', '#1c5a54', '#3f8a62', '#a8cc74'], liq: ['#8a5ac0', '#5a3490', '#d8b0ff'] },
  winter: { a: '#7a94b8', b: '#5f789e', c: '#485e84', d: '#334564', top: '#f4fbff', topD: '#b8d4ec', topL: '#ffffff', sky: ['#1e2e60', '#3a5a98', '#7aa4d4', '#dceefa'], liq: ['#4a90d0', '#2a5aa0', '#c8f0ff'] },
};
function rockFace(x, th, r, depth) {
  const P = THEME[th];
  x.fillStyle = depth ? P.c : P.b; x.fillRect(0, 0, 16, 16);
  for (let i = 0; i < 26; i++) { x.fillStyle = r() < 0.5 ? (depth ? P.b : P.a) : (depth ? P.d : P.c); const px = Math.floor(r() * 16), py = Math.floor(r() * 16); x.fillRect(px, py, 1 + Math.floor(r() * 3), 1); }
  // 박힌 돌
  for (let i = 0; i < 2; i++) { const px = 1 + Math.floor(r() * 10), py = 3 + Math.floor(r() * 9); x.fillStyle = P.d; x.fillRect(px, py, 5, 4); x.fillStyle = depth ? P.b : P.a; x.fillRect(px + 1, py, 4, 3); x.fillStyle = depth ? P.a : P.topD; x.globalAlpha = 0.35; x.fillRect(px + 1, py, 3, 1); x.globalAlpha = 1; }
}
const tc = new Map();
export function tileImg(th, kind, v = 0) {
  const key = `${th}|${kind}|${v}`; let c = tc.get(key); if (c) return c;
  const [cv, x] = canvas(16, 16); const P = THEME[th], r = rng(kind.length * 7919 + v * 131 + kind.charCodeAt(0) * 17 + th.length * 3);
  const px = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  switch (kind) {
    case 'in': rockFace(x, th, r, 1); break;
    case 'mid': rockFace(x, th, r, 0); break;
    case 'top': {
      rockFace(x, th, r, 0); const d = th === 'winter' ? 6 : 4;
      px(0, 0, 16, d, P.top); px(0, 0, 16, 1, P.topL);
      for (let i = 0; i < 16; i++) { const h = d + Math.floor(r() * 3.2); px(i, d - 1, 1, h - d + 1, i % 3 ? P.top : P.topD); px(i, h, 1, 1, P.topD); }
      if (th === 'volcano') for (let i = 0; i < 3; i++) px(Math.floor(r() * 14), 8 + Math.floor(r() * 7), 2, 1, '#e8502a');
      for (let i = 0; i < 4; i++) px(Math.floor(r() * 15), 1 + Math.floor(r() * 2), 2, 1, r() < 0.5 ? P.topL : P.topD);
      break;
    }
    case 'ice': px(0, 0, 16, 16, '#8cc4ea'); px(0, 0, 16, 2, '#ffffff'); px(0, 2, 16, 1, '#c8ecff'); for (let i = 0; i < 5; i++) { const a = Math.floor(r() * 13), b = 4 + Math.floor(r() * 9); px(a, b, 1, 3, '#d8f4ff'); px(a + 1, b - 1, 1, 2, '#d8f4ff'); } px(0, 15, 16, 1, '#5a94c8'); px(15, 3, 1, 13, '#74aedc'); break;
    case 'rock': px(0, 0, 16, 16, P.d); px(1, 1, 14, 14, '#a89080'); px(1, 1, 14, 2, '#cdb8a4'); px(1, 12, 14, 3, '#7a6458'); for (const [a, b] of [[4, 1], [5, 3], [5, 5], [7, 6], [8, 8], [8, 10], [7, 12], [6, 13], [9, 7], [11, 6], [12, 5], [3, 6]]) px(a, b, 2, 2, '#3a2a2c'); break;
    case 'iceblk': px(0, 0, 16, 16, '#4a86c0'); px(1, 1, 14, 14, '#a8dcf8'); px(1, 1, 14, 2, '#f0fcff'); px(2, 4, 3, 7, '#d8f4ff'); px(6, 3, 1, 5, '#d8f4ff'); px(1, 13, 14, 2, '#74b4e0'); for (const [a, b] of [[9, 3], [10, 5], [9, 7], [11, 8], [12, 10]]) px(a, b, 2, 1, '#ffffff'); break;
    case 'thorn': { px(2, 8, 12, 8, '#2c5a34'); for (let i = 0; i < 9; i++) { const a = Math.floor(r() * 13), b = 3 + Math.floor(r() * 11); px(a, b, 4, 3, r() < 0.5 ? '#3f8a44' : '#2a6a3a'); } for (const [a, b] of [[1, 5], [5, 1], [9, 3], [13, 1], [14, 7], [0, 10], [7, 7]]) { px(a, b, 1, 3, '#f4e8c8'); px(a + (a % 2 ? 1 : -1), b + 2, 1, 1, '#c8a878'); } px(4, 9, 2, 2, '#e84a7a'); px(11, 11, 2, 2, '#e84a7a'); break; }
    case 'spike': for (let i = 0; i < 4; i++) { const a = i * 4; px(a + 1, 6, 1, 10, '#d8ecfa'); px(a + 2, 9, 1, 7, '#8ab4d8'); px(a, 11, 1, 5, '#b0d4ee'); px(a + 3, 13, 1, 3, '#6a94c0'); } break;
    case 'fence': px(3, 0, 10, 16, '#2a1c2c'); px(4, 0, 8, 16, '#b07c44'); px(4, 0, 2, 16, '#d8a868'); px(10, 0, 2, 16, '#7a5028'); px(0, 5, 16, 4, '#2a1c2c'); px(0, 6, 16, 2, '#c89050'); break;
    case 'bridge': px(0, 1, 16, 7, '#2a1c2c'); px(0, 2, 16, 5, v ? '#5a9ad8' : '#6aaae4'); px(0, 2, 16, 1, '#c8e4ff'); px(3, 4, 3, 2, '#f0b84a'); px(11, 4, 3, 2, '#f0b84a'); break;
    default: break;
  }
  tc.set(key, cv); return cv;
}
export function liquidColors(t) { return t === T.LAVA ? THEME.volcano.liq : t === T.SWAMP ? THEME.forest.liq : t === T.COLD ? THEME.winter.liq : THEME.village.liq; }

// ───── 배경 (먼 산 · 가까운 풍경, 가로로 이어 붙는다) ─────
export const BGW = 512, BGH = 320;
const ridge = (seed, base, amp) => { const r = rng(seed); const w = [1, 2, 3, 5, 8].map((k) => [k, r() * 6.28, amp / (0.7 + k * 0.62)]); return (x) => base + w.reduce((s, [k, p, a]) => s + Math.sin((x / BGW) * Math.PI * 2 * k + p) * a, 0); };
const bgc = {};
export function backdrop(th) {
  if (bgc[th]) return bgc[th];
  const P = THEME[th], layers = [];
  const layer = (f, par) => { const [c, x] = canvas(BGW, BGH); f(x, (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), w, h); if (a + w > BGW) x.fillRect(Math.round(a - BGW), Math.round(b), w, h); }); layers.push({ c, par }); };
  const r = rng(th.length * 991);
  const mountains = (px, seed, base, amp, cols, dith = 6) => { const f = ridge(seed, base, amp); for (let i = 0; i < BGW; i++) { const y = Math.round(f(i)); px(i, y, 1, BGH - y, cols[1]); px(i, y, 1, 2 + (i % 3), cols[0]); for (let k = 0; k < dith; k++) if ((i + k) % 2 === 0) px(i, y + 14 + k * 5, 1, 2, cols[2]); } return f; };
  // 하늘: 4색 띠를 체크무늬로 섞는다
  layer((x, px) => {
    const S = P.sky, H = 260;
    for (let y = 0; y < BGH; y++) { const k = Math.min(2.999, (y / H) * 3), i = Math.floor(k), f = k - i; px(0, y, BGW, 1, S[i]); const m = f < 0.3 ? 0 : f < 0.55 ? 1 : f < 0.8 ? 2 : 3; if (m) for (let a = 0; a < BGW; a++) { const on = m === 1 ? (a + y * 2) % 4 === 0 : m === 2 ? (a + y) % 2 === 0 : (a + y * 2) % 4 !== 0; if (on) px(a, y, 1, 1, S[i + 1]); } }
    if (th === 'village') { px(380, 40, 26, 26, '#fff6c8'); px(384, 36, 18, 34, '#fff6c8'); px(376, 44, 34, 18, '#fff6c8'); }
    if (th === 'winter') { for (let i = 0; i < 70; i++) px(r() * BGW, r() * 120, 1, 1, '#e8f4ff'); for (let i = 0; i < 260; i++) { const y = 40 + Math.sin(i / 34) * 14; x.globalAlpha = 0.22; px(120 + i, y, 1, 26, i % 9 < 5 ? '#7affd0' : '#a08aff'); } x.globalAlpha = 1; }
    if (th === 'volcano') { px(90, 52, 30, 30, '#ffcf7a'); px(94, 47, 22, 40, '#ffcf7a'); px(85, 56, 40, 22, '#ffcf7a'); for (let i = 0; i < 26; i++) { const a = r() * BGW, b = 10 + r() * 90; x.globalAlpha = 0.35; px(a, b, 30 + r() * 50, 3, '#2a0c1c'); x.globalAlpha = 1; } }
    if (th === 'forest') for (let i = 0; i < 7; i++) { const a = 30 + i * 74; x.globalAlpha = 0.1; for (let y = 0; y < 260; y++) px(a + y * 0.45, y, 18, 1, '#f8ffb0'); x.globalAlpha = 1; }
  }, 0.05);
  // 먼 풍경
  layer((x, px) => {
    if (th === 'village') { mountains(px, 5, 168, 26, ['#a8d8c8', '#7cbcb8', '#8cc8be']); for (const [a, s] of [[60, 1], [250, 1.3], [400, 0.9]]) { const y = 46 + s * 22; px(a, y, 70 * s, 8, '#ffffff'); px(a + 10, y - 6, 40 * s, 8, '#ffffff'); px(a + 20, y - 11, 18 * s, 7, '#ffffff'); px(a + 4, y + 8, 60 * s, 2, '#d4ecf8'); } }
    if (th === 'volcano') {
      mountains(px, 9, 190, 20, ['#7a2430', '#4e1626', '#5e1a2a']);
      for (const [cx, h, w] of [[140, 130, 96], [390, 96, 74]]) { for (let y = 0; y < h; y++) { const hw = 12 + (y / h) ** 1.25 * w; px(cx - hw, 210 - h + y, hw * 2, 1, y < 5 ? '#ff9a3a' : '#3e1222'); px(cx - hw, 210 - h + y, 3, 1, '#7a2a34'); if (y > 4 && y < h * 0.75) { px(cx - 5 + Math.sin(y / 9) * 5, 210 - h + y, 3, 1, '#ff7a2a'); if (y > 26) px(cx + 8 + Math.sin(y / 7) * 4, 210 - h + y, 2, 1, '#e8461e'); } } for (let i = 0; i < 16; i++) { x.globalAlpha = 0.5; px(cx - 20 + i * 3 + r() * 8, 200 - h - i * 5, 18 + i, 7, i % 2 ? '#4a1a2c' : '#5e2432'); x.globalAlpha = 1; } }
    }
    if (th === 'forest') { for (let i = 0; i < 26; i++) { const a = i * 20 + r() * 10, w = 8 + r() * 8; px(a, 0, w, BGH, i % 2 ? '#1f5a50' : '#266858'); px(a, 0, 2, BGH, '#2e7a62'); } for (let i = 0; i < 60; i++) px(r() * BGW, r() * 60 - 10, 40 + r() * 30, 16, r() < 0.5 ? '#1a4e48' : '#23645a'); }
    if (th === 'winter') { const f = mountains(px, 13, 160, 34, ['#ffffff', '#6a90c4', '#7aa0d0']); for (let i = 0; i < BGW; i++) { const y = f(i); px(i, y, 1, 12 + ((i * 7) % 11), '#eaf6ff'); } }
  }, 0.2);
  // 가까운 풍경
  layer((x, px) => {
    if (th === 'village') {
      mountains(px, 21, 214, 14, ['#a0dc70', '#6cb85a', '#78c464']);
      for (const a of [40, 210, 330, 470]) { const y = 196; for (let k = 0; k < 26; k++) px(a - k * 1.05, y - 24 + k, k * 2.1, 1, k % 5 === 4 ? '#c88a3a' : '#e8b45a'); px(a - 21, y + 2, 42, 24, '#c8a888'); px(a - 21, y + 2, 42, 2, '#8a6a50'); px(a - 6, y + 9, 12, 17, '#5a3a2a'); px(a - 16, y + 9, 7, 7, '#5ac8d8'); px(a - 30, y + 26, 62, 10, '#6cb85a'); px(a - 3, y - 31, 6, 8, '#f4ecd8'); }
      for (const a of [120, 280, 410]) { px(a, 180, 8, 44, '#7a5030'); px(a + 6, 180, 2, 44, '#5a3a24'); for (const [dx, dy, w] of [[-22, 0, 52], [-16, -12, 40], [-8, -22, 24]]) { px(a + dx, 162 + dy, w, 16, '#4a9a44'); px(a + dx + 2, 162 + dy, w - 8, 5, '#7cc858'); } }
    }
    if (th === 'volcano') { mountains(px, 33, 226, 16, ['#6a2a30', '#2a1220', '#38182a']); for (let i = 0; i < 11; i++) { const a = r() * BGW, h = 30 + r() * 50; for (let y = 0; y < h; y++) { const w = 3 + (y / h) * 12; px(a - w / 2, 236 - h + y, w, 1, '#2a1220'); px(a - w / 2, 236 - h + y, 1.5, 1, '#8a3434'); } } }
    if (th === 'forest') {
      for (const a of [20, 150, 290, 420]) { const w = 26 + (a % 5) * 3; px(a, 0, w, BGH, '#14403c'); px(a, 0, 4, BGH, '#2a6a54'); px(a + w - 6, 0, 6, BGH, '#0e302e'); for (let y = 10; y < BGH; y += 22) px(a + 8 + (y % 9), y, 8, 2, '#0e302e'); for (let y = 0; y < 30; y++) px(a - y * 0.7, 250 + y, w + y * 1.4, 1, '#14403c'); }
      for (let i = 0; i < 46; i++) { const a = r() * BGW, y = r() * 34 - 8; px(a, y, 34, 15, r() < 0.5 ? '#174a40' : '#1f5e4a'); px(a + 3, y + 1, 16, 3, '#2e7a58'); }
      for (let i = 0; i < 16; i++) { const a = r() * BGW; px(a, 0, 2, 50 + r() * 80, '#2a6a4a'); }
    }
    if (th === 'winter') { mountains(px, 41, 226, 12, ['#ffffff', '#a8c8e8', '#b8d6f0']); for (let i = 0; i < 15; i++) { const a = 10 + i * 35 + r() * 12, h = 50 + r() * 34; px(a - 2, 236 - 8, 5, 14, '#4a4058'); for (let k = 0; k < 4; k++) for (let y = 0; y < h / 3.2; y++) { const w = 3 + y * (0.62 + k * 0.2); px(a - w / 2, 230 - h + k * (h / 4.4) + y, w, 1, y < 4 + k ? '#f4fbff' : '#2f5878'); } } }
  }, 0.45);
  bgc[th] = layers; return layers;
}
