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
    case 'sandrock': px(0, 0, 16, 16, '#4c2828'); px(1, 1, 14, 14, '#c08450'); px(1, 1, 14, 2, '#f4cc88'); px(1, 12, 14, 3, '#8c5438'); px(1, 7, 14, 1, '#a46c40'); for (const [a, b] of [[4, 1], [5, 3], [5, 5], [7, 6], [8, 8], [8, 10], [7, 12], [9, 7], [11, 6], [12, 5], [3, 6]]) px(a, b, 2, 2, '#4c2828'); break;
    case 'cactile': px(3, 2, 10, 14, '#1c4440'); px(4, 1, 8, 15, '#1c4440'); px(4, 2, 8, 14, '#4c8c50'); px(5, 2, 2, 14, '#94c464'); px(9, 2, 2, 14, '#34704c'); for (const [a, b] of [[2, 4], [13, 6], [2, 9], [13, 11], [6, 0], [2, 13], [7, 6], [8, 11]]) px(a, b, 1, 2, '#fff4d0'); px(6, 0, 4, 2, '#ff7c9c'); break;
    case 'bonespike': for (let i = 0; i < 3; i++) { const a = i * 5; px(a + 2, 4 + (i % 2) * 2, 1, 12, '#fff8e0'); px(a + 3, 8, 1, 8, '#c8b094'); px(a + 1, 9, 1, 7, '#ecdcc0'); px(a, 13, 1, 3, '#a08870'); } break;
    case 'steel': px(0, 0, 16, 16, '#1c1828'); px(1, 1, 14, 14, '#747c90'); px(1, 1, 14, 2, '#c8d0dc'); px(1, 13, 14, 2, '#444a5c'); for (const [a, b] of [[2, 3], [12, 3], [2, 11], [12, 11]]) px(a, b, 2, 2, '#e8ecf4'); for (const [a, b] of [[5, 3], [6, 5], [7, 6], [8, 8], [7, 10], [9, 11], [10, 7]]) px(a, b, 2, 1, '#1c1828'); px(6, 7, 1, 2, '#ff9c4c'); break;
    case 'steelspike': for (let i = 0; i < 4; i++) { const a = i * 4; px(a + 1, 5, 1, 11, '#e8ecf4'); px(a + 2, 8, 1, 8, '#848ca4'); px(a, 11, 1, 5, '#b8c0cc'); px(a + 3, 13, 1, 3, '#4c5468'); } px(0, 14, 16, 2, '#2c2838'); break;
    default: break;
  }
  tc.set(key, cv); return cv;
}
