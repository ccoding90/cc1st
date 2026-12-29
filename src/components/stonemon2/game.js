// 🎮 스톤몬스터2 본체 — 화면 전환 · 입력(키보드/터치) · 화면 글자와 버튼 · 저장. 캔버스 하나로 모두 그린다.
//  createGame(root, { onShare }) → { destroy, press, state }   (React 와 단독 페이지가 함께 쓴다)
import { NAMES, SAVE_KEY, DEX_KEY, SET_KEY, josa } from './config.js';
import { STAGE_COUNT, TS, ROWS } from './stages.js';
import { newRun, loadStage, runOf, step, mon, trainerDone, addMon, swapMon, rand } from './sim.js';
import { DEX, SPECIES, SKILL, ELEMENTS, APPEARING, rideStat } from './species.js';
import { startBattle, choose, tapTiming, stepBattle, devour, cursorAt, typeMul, bestEl } from './battle.js';
import { drawWorld, drawMon, addFx, stepFx, arena, pad } from './draw.js';
import { canvas, item, heroSprite, trainerSprite, backdrop, BGW, tileImg, THEME } from './art.js';
import { monsterCanvas } from './pixel.js';
import { sfx, playBgm, stopBgm, setMuted, unlock } from './sound.js';

const FONT = "'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
const INK = '#1e1426', PAPER = '#fbf0d8', GOLD = '#ffd24a', RED = '#e0483a', TEAL = '#4fd0b8';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const store = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 환경에서도 게임은 된다 */ } };
const appears = new Set(APPEARING);

export function createGame(root, opts = {}) {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  Object.assign(cv.style, { display: 'block', width: '100%', height: '100%', touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none', outline: 'none' });
  cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', `${NAMES.game} 게임 화면`); root.appendChild(cv);
  let W = 0, H = 0, dpr = 1, u = 1, S = 3, VW = 400, VH = 225, worldH = 0, portrait = false, touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  let low = null, lx = null, lowW = null, lowF = null, VHw = 225, VHf = 225, raf = 0, last = 0, acc = 0, dead = false, tick = 0;
  let mode = 'title', back = 'play', g = null, b = null, fx = [], cam = { x: 0, y: 0 }, toast = null, card = 0, fade = 0, dexPage = 0, dexSel = 0, shake = 0, lost = null, shared = 0, full = false;
  let dex = load(DEX_KEY, { seen: {}, got: {}, ate: {}, clears: 0, best: 0 }); const set = load(SET_KEY, { mute: false }); setMuted(set.mute);
  let btns = []; const ptrs = new Map(), keys = new Set(), press = {};

  // ───────── 크기 ─────────
  function resize() {
    const r = root.getBoundingClientRect(); dpr = Math.min(3, window.devicePixelRatio || 1); W = Math.max(200, Math.round(r.width * dpr)); H = Math.max(150, Math.round(r.height * dpr));
    cv.width = W; cv.height = H; portrait = H > W * 1.05; u = dpr * Math.max(0.78, Math.min(1.7, (portrait ? r.width / 390 : Math.min(r.height / 390, r.width / 700))));
    worldH = portrait && touch ? H - Math.round(Math.min(H * 0.36, 236 * u)) : H;
    S = Math.max(1, portrait ? Math.round(W / 236) : Math.round(worldH / 236)); while (S > 1 && worldH / S < 196) S--; VW = Math.ceil(W / S); VH = Math.ceil(worldH / S);
    VHw = VH; VHf = Math.ceil(H / S); lowW = canvas(VW, VHw); lowF = VHf === VHw ? lowW : canvas(VW, VHf); [low, lx] = lowW;
  }
  // ───────── 글자 · 상자 ─────────
  function txt(s, x, y, size, col = '#fff', { align = 'left', out = INK, w = 0.22, weight = 700, max } = {}) {
    ctx.font = `${weight} ${Math.round(size)}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    if (max) { let k = size; while (k > size * 0.55 && ctx.measureText(s).width > max) { k -= 1; ctx.font = `${weight} ${Math.round(k)}px ${FONT}`; } }
    if (out) { ctx.strokeStyle = out; ctx.lineWidth = Math.max(2, size * w); ctx.strokeText(s, x, y); } ctx.fillStyle = col; ctx.fillText(s, x, y);
  }
  function wrap(s, size, max, weight = 700) { ctx.font = `${weight} ${Math.round(size)}px ${FONT}`; const out = []; let line = ''; for (const w of s.split(' ')) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; } out.push(line); return out; }
  // 모서리를 계단식으로 깎은 도트 상자
  function box(x, y, w, h, fill, edge = INK, k = 3 * u) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); k = Math.max(2, Math.round(k)); ctx.fillStyle = edge; ctx.fillRect(x + k, y, w - 2 * k, h); ctx.fillRect(x, y + k, w, h - 2 * k);
    if (fill) { ctx.fillStyle = fill; ctx.fillRect(x + 2 * k, y + k, w - 4 * k, h - 2 * k); ctx.fillRect(x + k, y + 2 * k, w - 2 * k, h - 4 * k); }
  }
  function button(id, label, x, y, w, h, fn, { fill = RED, col = '#fff', size = 15, sub, hold, off, icon } = {}) {
    const on = [...ptrs.values()].some((p) => p.id === id) || (hold && hold()); box(x, y + (on ? 2 * u : 0), w, h, off ? '#6a6070' : fill, INK, 2.4 * u); ctx.globalAlpha = 0.25; ctx.fillStyle = '#fff'; ctx.fillRect(x + 6 * u, y + 5 * u + (on ? 2 * u : 0), w - 12 * u, 2 * u); ctx.globalAlpha = 1;
    const cy = y + h / 2 + (on ? 2 * u : 0) - (sub ? 7 * u : 0); if (icon) { ctx.imageSmoothingEnabled = false; ctx.drawImage(icon, x + 8 * u, y + h / 2 - 14 * u, 28 * u, 28 * u); }
    txt(label, x + w / 2 + (icon ? 14 * u : 0), cy + 1 * u, size * u, off ? '#c8c0cc' : col, { align: 'center', out: col === '#fff' ? INK : null, max: w - 14 * u - (icon ? 28 * u : 0) }); if (sub) txt(sub, x + w / 2 + (icon ? 14 * u : 0), y + h / 2 + 11 * u, 11 * u, off ? '#c8c0cc' : col, { align: 'center', out: null, weight: 400, max: w - 12 * u - (icon ? 28 * u : 0) });
    btns.push({ id, x, y, w, h, fn });
  }
  const bar = (x, y, w, h, k, col) => { ctx.fillStyle = INK; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); const p = Math.max(1, Math.round(1.5 * u)); ctx.fillStyle = '#4a3e54'; ctx.fillRect(Math.round(x) + p, Math.round(y) + p, Math.round(w) - 2 * p, Math.round(h) - 2 * p); ctx.fillStyle = col; ctx.fillRect(Math.round(x) + p, Math.round(y) + p, Math.round((w - 2 * p) * Math.max(0, Math.min(1, k))), Math.round(h) - 2 * p); };
  const corners = (x, y, r) => { const w = Math.round(2.5 * u), l = Math.round(r * 0.75); ctx.fillStyle = '#fff'; for (const a of [-1, 1]) for (const b of [-1, 1]) { ctx.fillRect(Math.round(a < 0 ? x - r : x + r - l), Math.round(b < 0 ? y - r : y + r - w), l, w); ctx.fillRect(Math.round(a < 0 ? x - r : x + r - w), Math.round(b < 0 ? y - r : y + r - l), w, l); } };
  const icon = (c, x, y, s) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(c, Math.round(x), Math.round(y), Math.round(s * (c.width / c.height)), Math.round(s)); };

  // ───────── 진행 ─────────
  const mark = (k, sid) => { if (!dex[k][sid]) { dex[k][sid] = 1; store(DEX_KEY, dex); } };
  function save() { if (g) store(SAVE_KEY, { v: 1, run: runOf(g), cp: g.cp, done: g.doneTrainers }); }
  function enter(run, cp = -1, done = []) {
    g = loadStage(run, cp, done); fx = []; b = null; mode = 'play'; card = 130; fade = 20; toast = null; cam.x = g.p.x - VW * 0.4; cam.y = g.p.y - VH * 0.6; clampCam(); playBgm(g.theme); save();
  }
  function startNew() { unlock(); store(SAVE_KEY, null); enter(newRun()); goFull(); }
  function resume() { unlock(); const s = load(SAVE_KEY, null); if (!s || !s.run) return startNew(); enter(s.run, s.cp, s.done || []); goFull(); }
  function goFull() { if (touch && !full && opts.onFull) opts.onFull(true); }
  const say = (t, d = 190) => { toast = { t, d }; };
  function clampCam() { cam.x = Math.max(0, Math.min(g.w * TS - VW, cam.x)); cam.y = Math.max(Math.min(0, ROWS * TS - VH), Math.min(ROWS * TS - VH, cam.y)); }

  function events() {
    for (const e of g.ev) {
      if (e.type === 'sfx') sfx(e.name); else if (e.type === 'fx') { addFx(fx, e); if (e.name === 'sk_quake') shake = 14; } else if (e.type === 'say') say(e.text);
      else if (e.type === 'saved') { say('저장했어요. 친구들도 기운을 차렸어요!', 120); save(); } else if (e.type === 'befriend') { const s = SPECIES[e.sid]; mark('seen', e.sid); mark('got', e.sid); say(`${josa(s.name, '과/와')} 친구가 됐어요! ${SKILL[s.skill].icon} ${SKILL[s.skill].name}: ${SKILL[s.skill].desc}`, 300); save(); }
      else if (e.type === 'battle') { b = startBattle(g, g.ents[e.id], () => rand(g)); mark('seen', b.foe.sid); mode = 'battle'; fade = 24; fx = []; sfx('battle'); playBgm('battle'); }
      else if (e.type === 'retry') { mode = 'retry'; tick = 0; stopBgm(); sfx('lose'); } else if (e.type === 'clear') { mode = 'clear'; tick = 0; stopBgm(); sfx('clear'); if (g.stage === STAGE_COUNT - 1) { dex.clears++; dex.best = dex.best ? Math.min(dex.best, g.frames) : g.frames; store(DEX_KEY, dex); store(SAVE_KEY, null); } else { store(SAVE_KEY, { v: 1, run: nextRun(), cp: -1, done: [] }); } }
    }
    g.ev = [];
  }
  const nextRun = () => { const r = runOf(g); r.stage++; r.hearts = Math.min(r.maxHearts, r.hearts + 2); r.team = r.team.map((m) => ({ ...m, hp: 100 })); return r; };

  function inputNow() {
    const hold = (id) => [...ptrs.values()].some((p) => p.id === id); const k = (...a) => a.some((c) => keys.has(c));
    const up = k('ArrowUp', 'KeyW'); const I = { l: k('ArrowLeft', 'KeyA') || hold('L'), r: k('ArrowRight', 'KeyD') || hold('R'), d: k('ArrowDown', 'KeyS'), up: up && !press.jump, jumpHeld: up || k('Space') || hold('J'), jump: !!press.jump, skill: !!press.skill, ride: !!press.ride, swap: !!press.swap };
    if (I.l && I.r) I.l = I.r = false; for (const a in press) press[a] = false; return I;
  }
  function update() {
    tick++; if (fade > 0) fade--; if (shake > 0) shake--; if (shared > 0) shared--; if (toast && --toast.d <= 0) toast = null; stepFx(fx);
    if (mode === 'play') {
      if (card > 0) card--; step(g, inputNow()); events();
      const p = g.p, tx = p.x + p.w / 2 - VW * 0.5 + p.face * VW * 0.1 + p.vx * 8, ty = p.y + p.h - VH * (portrait ? 0.62 : touch ? 0.6 : 0.66); cam.x += (tx - cam.x) * 0.09; cam.y += (ty - cam.y) * 0.1; clampCam();
    } else if (mode === 'battle') {
      stepBattle(g, b); for (const e of b.ev) { sfx(e); if (e === 'bite' || e.startsWith('el_')) shake = 9; } b.ev = [];
      if (b.result === 'win') { const id = b.entId, sid = b.foe.sid, how = b.how; mark('ate', sid); mark('got', sid); trainerDone(g, id); const m0 = g.cur; g.cur = b.me.idx; if (how === 'ride') { addMon(g, sid); say(`${SPECIES[sid].name}, 새 탈것이 됐어요! ${SKILL[SPECIES[sid].skill].icon} ${SKILL[SPECIES[sid].skill].name}`, 260); } else { g.cur = m0; say('힘을 흡수했어요! 이제 길이 열렸어요.', 200); } b = null; mode = 'play'; fade = 20; playBgm(g.theme); save(); } else if (b.result === 'lose') { lost = { foe: b.foe.sid, me: b.me.sid, stage: g.stage, eaten: g.eaten }; store(SAVE_KEY, null); mode = 'over'; tick = 0; stopBgm(); }
    }
  }

  // ───────── 화면: 필드 HUD ─────────
  function hud() {
    const m = mon(g), p = 8 * u, top = p; let x = p;
    // 왼쪽 위: 스테이지 · 하트
    const bw = 150 * u; box(x, top, bw, 46 * u, 'rgba(30,20,38,0.82)', 'rgba(30,20,38,0.95)', 2 * u); txt(g.stage === 0 ? g.name : `STAGE ${g.stage} · ${g.name}`, x + 9 * u, top + 14 * u, 12.5 * u, '#ffe8b0', { out: null, max: bw - 16 * u }); for (let i = 0; i < g.maxHearts; i++) icon(item(i < g.hearts ? 'heart' : 'heart0'), x + 9 * u + i * 19 * u, top + 25 * u, 15 * u);
    icon(item('stone'), x + 108 * u, top + 25 * u, 14 * u); txt(`${g.eaten}`, x + 126 * u, top + 33 * u, 13 * u, '#fff', { out: null });
    // 탈것 상자
    if (m) {
      const s = SPECIES[m.sid], y = top + 51 * u, w = 150 * u; box(x, y, w, 44 * u, g.p.ride ? 'rgba(30,20,38,0.82)' : 'rgba(30,20,38,0.6)', g.p.ride ? ELEMENTS[s.el].color : 'rgba(30,20,38,0.9)', 2 * u); ctx.globalAlpha = m.hp > 0 ? 1 : 0.4; icon(monsterCanvas(m.sid), x + 5 * u, y + 5 * u, 34 * u); ctx.globalAlpha = 1;
      txt(s.name, x + 43 * u, y + 12 * u, 12 * u, '#fff', { out: null, max: 66 * u }); bar(x + 43 * u, y + 21 * u, 98 * u, 7 * u, m.hp / 100, m.hp > 50 ? '#6ad06a' : m.hp > 25 ? '#ffc23a' : '#ff5a4a');
      const cd = SKILL[s.skill].cd, k = 1 - g.p.cd / cd; bar(x + 43 * u, y + 31 * u, 98 * u, 6 * u, k, k >= 1 ? TEAL : '#5a7aa0'); txt(g.p.cd > 0 ? `${(g.p.cd / 60).toFixed(1)}초` : `${SKILL[s.skill].icon}준비`, x + 143 * u, y + 12 * u, 10 * u, k >= 1 ? '#bff8ea' : '#c8c0cc', { align: 'right', out: null }); btns.push({ id: 'Q', x, y, w, h: 44 * u, fn: () => { press.swap = true; } });
    }
    // 오른쪽 위 버튼
    const s = 38 * u; let rx = W - p - s; const small = (id, l, fn) => { button(id, l, rx, top, s, s, fn, { fill: '#5a4a6a', size: 17 }); rx -= s + 6 * u; }; small('pause', 'Ⅱ', () => { back = 'play'; mode = 'pause'; }); if (opts.onFull) { const fx0 = rx; small('full', full ? '✕' : '', () => opts.onFull(!full)); if (!full) corners(fx0 + s / 2, top + s / 2, 9 * u); } const dw = 64 * u; button('dex', '도감', rx + s - dw, top, dw, s, () => openDex('play'), { fill: '#2f8a7a', size: 14 });
    // 진행 막대
    const pw = Math.min(W * 0.3, 220 * u), px = W / 2 - pw / 2; if (!portrait) { bar(px, top + 6 * u, pw, 7 * u, (g.p.x + 20) / (g.w * TS - 100), GOLD); icon(heroSprite('idle'), px + pw * Math.min(1, (g.p.x + 20) / (g.w * TS - 100)) - 8 * u, top - 4 * u, 24 * u); }
    // 표지판
    const near = g.ents.find((e) => (e.kind === 'wild' || (e.kind === 'egg' && !e.done)) && !e.s && Math.abs(e.x + 8 - g.p.x - g.p.w / 2) < 26 && Math.abs(e.y - g.p.y - g.p.h) < 40); const sg = !near && g.ents.find((e) => e.kind === 'sign' && e.near); if (sg) bubble(signText(sg.text), (sg.x + 8 - cam.x) * S, (sg.y - 20 - cam.y) * S);
    if (near) { const sp = SPECIES[near.sid]; bubble(`${sp.name} ${SKILL[sp.skill].icon} ${SKILL[sp.skill].name}  ▸ ${touch ? '탑승' : 'E'} 버튼으로 친구 되기`, (near.x + 8 - cam.x) * S, (near.y - 40 - cam.y) * S); }
    if (toast) { const side = W - 336 * u, low2 = portrait || side < 280 * u, w = low2 ? Math.min(W * 0.92, 490 * u) : Math.min(side, 490 * u), ls = wrap(toast.t, 13.5 * u, w - 30 * u), h = ls.length * 19 * u + 16 * u, y = low2 ? 110 * u : 58 * u; // 왼쪽 탈것 상자를 가리지 않게 ctx.globalAlpha = Math.min(1, toast.d / 20); box(W / 2 - w / 2, y, w, h, 'rgba(251,240,216,0.96)', INK, 2.4 * u); ls.forEach((l, i) => txt(l, W / 2, y + 18 * u + i * 19 * u, 13.5 * u, INK, { align: 'center', out: null })); ctx.globalAlpha = 1; }
    if (card > 0) { const a = Math.min(1, card / 25, (131 - card) / 12); ctx.globalAlpha = a; txt(g.stage === 0 ? g.name : `STAGE ${g.stage}  ${g.name}`, W / 2, worldH * 0.4, 32 * u, '#fff', { align: 'center', max: W * 0.9 }); txt(g.sub, W / 2, worldH * 0.4 + 30 * u, 15 * u, '#ffe8b0', { align: 'center' }); ctx.globalAlpha = 1; }
    if (touch) controls();
    else if (g.stage === 0 && g.t < 1500) txt('이동 ◀ ▶ / A D    점프 Space    탑승 E    스킬 K    교체 Q    전체화면 F', W / 2, H - 16 * u, 12.5 * u, '#fff', { align: 'center' });
  }
  const signText = (t) => (touch ? t.replace('방향키(◀ ▶)로', '◀ ▶ 버튼으로').replace('E(탑승)', '탑승 버튼').replace('내려서(E)', '내려서(탑승 버튼)').replace('E로 친구에 올라타고 K(스킬)를', '탑승 버튼으로 올라타고 스킬을') : t);
  function bubble(t, x, y) {
    const mw = Math.min(W * 0.8, 330 * u), ls = wrap(t, 13 * u, mw - 20 * u); ctx.font = `700 ${Math.round(13 * u)}px ${FONT}`; const w = Math.max(...ls.map((l) => ctx.measureText(l).width)) + 24 * u, h = ls.length * 18 * u + 14 * u; x = Math.max(w / 2 + 6 * u, Math.min(W - w / 2 - 6 * u, x)); y = Math.max(h + 104 * u, y);
    box(x - w / 2, y - h, w, h, PAPER, INK, 2.2 * u); ls.forEach((l, i) => txt(l, x, y - h + 16 * u + i * 18 * u, 13 * u, INK, { align: 'center', out: null }));
  }
  function controls() {
    const m = mon(g), P = portrait, by = P ? worldH : 0; if (P) { ctx.fillStyle = '#241a30'; ctx.fillRect(0, worldH, W, H - worldH); ctx.fillStyle = '#3a2c4a'; ctx.fillRect(0, worldH, W, 4 * u); for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect((i * 97 * u) % W, worldH + 10 * u + ((i * 53 * u) % (H - worldH)), 6 * u, 6 * u); } }
    const a = P ? 1 : 0.72, pad2 = P ? 14 * u : 18 * u, d = P ? 74 * u : 70 * u, j = P ? 92 * u : 86 * u, sm = P ? 66 * u : 62 * u; ctx.globalAlpha = a;
    const midY = P ? by + (H - by) / 2 : H - pad2 - d; const ly = P ? midY - d / 2 + 14 * u : midY;
    button('L', '◀', pad2, ly, d, d, null, { fill: '#5a4a6a', size: 26 }); button('R', '▶', pad2 + d + 10 * u, ly, d, d, null, { fill: '#5a4a6a', size: 26 });
    const jx = W - pad2 - j, jy = P ? by + (H - by) - j - 18 * u : H - pad2 - j; button('J', '점프', jx, jy, j, j, () => { press.jump = true; }, { fill: RED, size: 19 });
    const cd = g.p.cd, sk = m ? SKILL[SPECIES[m.sid].skill] : null; button('K', m ? sk.icon : '스킬', jx - sm - 10 * u, jy + j - sm, sm, sm, () => { press.skill = true; }, { fill: m && g.p.ride && cd <= 0 ? '#2f8a7a' : '#4a4258', size: m ? 22 : 14, sub: m ? (cd > 0 ? `${(cd / 60).toFixed(1)}초` : '스킬') : undefined });
    button('E', g.p.ride ? '내리기' : '탑승', jx + (j - sm) / 2 + (P ? 0 : 6 * u), jy - sm - 8 * u + (P ? 6 * u : 0), sm, sm * 0.86, () => { press.ride = true; }, { fill: '#c8862a', size: 14 }); if (g.team.length > 1) button('S', '교체', jx - sm - 10 * u, jy + j - sm - sm * 0.86 - 10 * u, sm, sm * 0.86, () => { press.swap = true; }, { fill: '#4a6ab0', size: 14 });
    ctx.globalAlpha = 1;
  }

  // ───────── 화면: 대결 ─────────
  function drawBattle() {
    const F = b.foe, M = b.me, fs = SPECIES[F.sid], ms = SPECIES[M.sid], aw = VW, ah = VH; const sh = (s) => (s.shake > 0 ? (s.shake % 4 < 2 ? 3 : -3) : 0);
    lx.drawImage(arena(g.theme, aw, ah), 0, 0); const mz = Math.max(48, Math.min(96, Math.round((ah * 0.3) / 16) * 16)), fz = b.boss ? Math.min(112, mz + 16) : mz; const fxp = aw * 0.73, fy = ah * (portrait ? 0.4 : 0.47), mx = aw * 0.25, my = ah * (portrait ? 0.56 : 0.6);
    pad(lx, fxp, fy, fz * 0.62, 9, g.theme); pad(lx, mx, my, mz * 0.68, 10, g.theme); const ts = trainerSprite(g.theme); lx.save(); lx.translate(Math.round(Math.min(aw - 4, fxp + fz * 0.62 + 20)), Math.round(fy - 24)); lx.scale(-1, 1); lx.drawImage(ts, 0, 0); lx.restore();
    const lunge = b.phase === 'me' ? Math.sin(Math.min(1, b.t / 34) * 3.14) * 26 : 0, fl = b.phase === 'foe' && b.t > 0 ? Math.sin(Math.min(1, Math.max(0, b.t - 6) / 34) * 3.14) * 26 : 0; const eat = b.phase === 'eat' ? Math.min(1, b.t / 60) : 0, down = b.phase === 'win' || b.phase === 'choice' ? 1 : 0, lose = b.phase === 'lose' ? Math.min(1, b.t / 90) : 0;
    if (lose < 1) { lx.globalAlpha = 1 - lose; drawMon(lx, M.sid, mx + lunge + sh(M) + lose * 60, my + 4 + (M.guard ? 3 : 0), tick, false, { size: mz * (1 - lose * 0.5), white: M.flash > 0 && M.flash % 4 < 2 }); lx.globalAlpha = 1; }
    if (eat < 1) { lx.save(); if (down) lx.globalAlpha = 0.8; drawMon(lx, F.sid, fxp - fl + sh(F) - eat * (fxp - mx - 30) - lose * 40, fy + 4 + eat * 30, down ? 0 : tick + 20, true, { size: fz * (1 - eat * 0.85) * (1 + lose * 0.25), white: F.flash > 0 && F.flash % 4 < 2, still: !!down }); lx.restore(); }
    if (b.move === 'el' && b.phase === 'me' && b.t < 26) { const col = ELEMENTS[b.hit.el].color; for (let i = 0; i < 14; i++) { const k = Math.min(1, b.t / 22 - i * 0.02); if (k > 0) { lx.fillStyle = i % 3 ? col : '#ffffff'; lx.fillRect(Math.round(mx + 26 + (fxp - mx - 40) * k + Math.sin(i * 5) * 9), Math.round(my - mz * 0.45 + (fy - fz * 0.5 - my + mz * 0.45) * k + Math.cos(i * 7) * 9), 5, 5); } } }
    if (F.intent === 'el' && b.phase === 'foe' && b.t > 6 && b.t < 30) { const col = ELEMENTS[fs.el].color; for (let i = 0; i < 14; i++) { const k = Math.min(1, (b.t - 6) / 20 - i * 0.02); if (k > 0) { lx.fillStyle = i % 3 ? col : '#ffffff'; lx.fillRect(Math.round(fxp - 26 - (fxp - mx - 40) * k + Math.sin(i * 5) * 9), Math.round(fy - fz * 0.5 + (my - mz * 0.45 - fy + fz * 0.5) * k + Math.cos(i * 7) * 9), 5, 5); } } }
    if (M.guard) { lx.strokeStyle = '#ffe08a'; lx.lineWidth = 2; lx.beginPath(); lx.ellipse(Math.round(mx), Math.round(my - mz * 0.42), mz * 0.6, mz * 0.56, 0, 0, 6.3); lx.stroke(); }
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); const q = shake > 0 ? (shake % 4 < 2 ? 1 : -1) * S * 2 : 0; ctx.drawImage(low, q, 0, VW * S, VH * S);
    for (const p of b.pops) if (p.t >= 0) txt(p.text, (p.who === 'foe' ? fxp : mx) * S, ((p.who === 'foe' ? fy - fz * 0.7 : my - mz * 0.7) - p.t * 0.5) * S, (p.big ? 30 : 23) * u, p.big ? GOLD : '#fff', { align: 'center' });
    // 이름표
    const cw = Math.min(W * 0.46, 250 * u), info = (x, y, sp, hp, mxh, foe) => { box(x, y, cw, 46 * u, PAPER, INK, 2.4 * u); txt(sp.name, x + 10 * u, y + 14 * u, 13.5 * u, INK, { out: null, max: cw * 0.52 }); txt(`${ELEMENTS[sp.el].icon} ${ELEMENTS[sp.el].name}`, x + cw - 10 * u, y + 14 * u, 11 * u, '#6a5a4a', { align: 'right', out: null }); bar(x + 10 * u, y + 25 * u, cw - 20 * u, 9 * u, hp / mxh, hp / mxh > 0.5 ? '#5ac85a' : hp / mxh > 0.22 ? '#ffb82a' : '#ff4a3a'); if (!foe) txt(`${hp} / ${mxh}`, x + cw / 2, y + 30 * u, 9.5 * u, '#fff', { align: 'center', w: 0.3 }); };
    const pd = 8 * u; info(W - cw - pd, pd, fs, F.hp, F.max, true); txt(`${b.trainer}${b.boss ? ' (대장)' : ''}`, W - pd - 4 * u, pd + 57 * u, 12 * u, '#fff', { align: 'right' }); info(pd, pd, ms, M.hp, M.max, false);
    txt('기운', pd + 4 * u, pd + 58 * u, 11 * u, '#fff'); for (let i = 0; i < 5; i++) { const x = pd + 32 * u + i * 15 * u, y = pd + 52 * u; ctx.fillStyle = INK; ctx.fillRect(x, y, 12 * u, 12 * u); ctx.fillStyle = i < b.energy ? GOLD : '#5a4e64'; ctx.fillRect(x + 2 * u, y + 2 * u, 8 * u, 8 * u); }
    if (b.phase === 'pick' || b.phase === 'time') { const t = { bite: ['다음: 물기', '#fff'], heavy: ['⚠ 다음: 큰 공격! 막기로 받아쳐요', '#ffb0a0'], el: [`다음: ${ELEMENTS[fs.el].name} 기술`, '#ffe08a'] }[F.intent]; const iy = Math.max((fy - fz - 6) * S, pd + 78 * u); txt(t[0], Math.min(W - 8 * u, fxp * S + 90 * u), iy, 13 * u, t[1], { align: 'right', max: W * 0.7 }); }
    // 아래 명령 칸
    const P = portrait, bh = P ? Math.max(H * 0.3, 190 * u) : Math.min(H * 0.36, 128 * u), y0 = H - bh; box(6 * u, y0, W - 12 * u, bh - 6 * u, '#3a2a48', INK, 3 * u); const msg = b.phase === 'intro' ? `${josa(b.trainer, '이/가')} ${josa(fs.name, '을/를')} 내보냈다!` : b.msg; txt(msg, W / 2, y0 + 20 * u, 14 * u, '#fff', { align: 'center', out: null, max: W - 40 * u });
    const gx = 16 * u, gw = W - 32 * u, gy = y0 + 36 * u, gh = bh - 50 * u;
    if (b.phase === 'pick' && b.picking) { // 교체할 친구 고르기: 상성을 함께 보여 준다
      const n = g.team.length + 1, c = P ? Math.min(3, n) : Math.min(6, n), rr = Math.ceil(n / c), w = (gw - (c - 1) * 6 * u) / c, h = (gh - (rr - 1) * 6 * u) / rr; g.team.forEach((m, i) => { const sp = SPECIES[m.sid], atk = Math.max(...[sp.el, ...m.els].map((e) => typeMul(e, fs.el))), def = typeMul(fs.el, sp.el), now = i === M.idx; button(`p${i}`, sp.name, gx + (i % c) * (w + 6 * u), gy + Math.floor(i / c) * (h + 6 * u), w, h, () => { if (now) { b.picking = false; return; } b.picking = false; choose(g, b, 'swap', i); }, { fill: now ? '#6a6070' : atk > 1 && def <= 1 ? '#2f8a4a' : def > 1 ? '#a04a3a' : '#4a5a8a', icon: monsterCanvas(m.sid), size: 12, sub: now ? '싸우는 중' : `${atk > 1 ? '공격 유리' : atk < 1 ? '공격 불리' : '공격 보통'}${def > 1 ? ' · 약함' : ''}` }); });
      const i = n - 1; button('pb', '돌아가기', gx + (i % c) * (w + 6 * u), gy + Math.floor(i / c) * (h + 6 * u), w, h, () => { b.picking = false; }, { fill: '#5a4a6a', size: 13 });
    } else if (b.phase === 'pick') {
      const e = bestEl(g, b), mul = typeMul(e, fs.el), list = [['b1', '물기', '기운 +1', () => choose(g, b, 'bite'), { fill: RED }], ['b2', `${ELEMENTS[e].icon} ${ELEMENTS[e].name} 기술`, `기운 -2 · ${mul > 1 ? '효과 굉장' : mul < 1 ? '효과 약함' : '보통'}`, () => choose(g, b, 'el'), { fill: '#c8862a', off: b.energy < 2 }], ['b3', '막기', '큰 공격은 받아치기', () => choose(g, b, 'guard'), { fill: '#3a6ab0' }], ['b4', '교체', g.team.length < 2 ? '친구 없음' : b.turn || b.freeUsed ? '한 번 맞아요' : '첫 교체는 공짜', () => { if (g.team.length > 1) b.picking = true; else choose(g, b, 'swap'); }, { fill: '#2f8a7a', off: g.team.length < 2 }]];
      const c = P ? 2 : 4, r = P ? 2 : 1, w = (gw - (c - 1) * 8 * u) / c, h = (gh - (r - 1) * 8 * u) / r; list.forEach(([id, l, s, fn, o], i) => button(id, `${touch ? '' : `${i + 1} `}${l}`, gx + (i % c) * (w + 8 * u), gy + Math.floor(i / c) * (h + 8 * u), w, h, fn, { ...o, sub: s, size: 15 }));
    } else if (b.phase === 'time') {
      const w = Math.min(gw, 460 * u), x = W / 2 - w / 2, y = gy + gh * 0.28, h = 26 * u; box(x - 4 * u, y - 4 * u, w + 8 * u, h + 8 * u, '#1e1426', INK, 2 * u); ctx.fillStyle = '#6a5a7a'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#e8a83a'; ctx.fillRect(x + w * 0.28, y, w * 0.44, h); ctx.fillStyle = '#6ae07a'; ctx.fillRect(x + w * 0.425, y, w * 0.15, h); const c = x + w * cursorAt(b.t); ctx.fillStyle = INK; ctx.fillRect(c - 5 * u, y - 7 * u, 10 * u, h + 14 * u); ctx.fillStyle = '#fff'; ctx.fillRect(c - 3 * u, y - 5 * u, 6 * u, h + 10 * u); txt(touch ? '초록 칸에서 화면을 톡!' : '초록 칸에서 Space!', W / 2, y + h + 22 * u, 14 * u, GOLD, { align: 'center' }); btns.push({ id: 'tap', x: 0, y: 0, w: W, h: H, fn: () => tapTiming(g, b) });
    } else if (b.phase === 'choice') {
      const w = (gw - 8 * u) / 2; button('c1', `${touch ? '' : '1 '}힘 흡수하기`, gx, gy, w, gh, () => devour(g, b, 'power'), { fill: RED, sub: `모든 친구 힘 +10%${fs.el !== ms.el ? ` · ${ELEMENTS[fs.el].name} 기술 배움` : ''}` }); const have = g.team.some((m) => m.sid === F.sid); button('c2', `${touch ? '' : '2 '}탈것으로 삼기`, gx + w + 8 * u, gy, w, gh, () => devour(g, b, 'ride'), { fill: '#2f8a7a', off: have, sub: have ? '이미 함께하는 친구' : `${SKILL[fs.skill].icon} ${SKILL[fs.skill].name}` }); if (have) btns.pop(); b.msg = `${josa(fs.name, '을/를')} 잡아먹자! 어떻게 쓸까?`;
    } else if (b.phase === 'eat') txt(b.t < 60 ? '냠… 냠…' : b.how === 'power' ? `${ms.name}, 더 강해졌다!` : `${fs.name}의 힘이 돌알에 깃들었다!`, W / 2, gy + gh * 0.45, 19 * u, GOLD, { align: 'center', max: gw });
    if (b.phase === 'lose') { const k = Math.max(0, (b.t - 80) / 90); jaws(k); }
  }
  function jaws(k) { // 잡아먹히는 연출: 위아래 이빨이 닫힌다
    if (k <= 0) return; k = Math.min(1, k); const h = (H / 2 + 30 * u) * k, n = 9, w = W / n; ctx.fillStyle = '#12080f'; ctx.fillRect(0, 0, W, h - 28 * u); ctx.fillRect(0, H - h + 28 * u, W, h); ctx.fillStyle = '#f4ecd8'; for (let i = 0; i < n; i++) { for (let s = 0; s < 6; s++) { const ww = w * (1 - s / 6) - 3 * u; if (ww > 0) { ctx.fillRect(i * w + (w - ww) / 2, h - 28 * u + s * 6 * u, ww, 6 * u + 1); ctx.fillRect(i * w + (w - ww) / 2 + (i % 2 ? 2 : -2) * u, H - h + 22 * u - s * 6 * u, ww, 6 * u + 1); } } }
  }

  // ───────── 화면: 도감 ─────────
  function openDex(from) { back = from; mode = 'dex'; dexSel = 0; }
  const dexGrid = () => { const top = 92 * u, bot = 54 * u, cw = (portrait ? 84 : 92) * u, ch = 92 * u, c = Math.max(3, Math.floor((W - 20 * u) / cw)), r = Math.max(1, Math.floor((H - top - bot) / ch)); return { top, cw: (W - 20 * u) / c, ch: Math.min((H - top - bot) / r, 120 * u), c, r, per: c * r, pages: Math.ceil(DEX.length / (c * r)) }; };
  function dexMove(d) { if (dexSel) { dexSel = ((dexSel - 1 + d + DEX.length) % DEX.length) + 1; const G = dexGrid(); dexPage = Math.floor((dexSel - 1) / G.per); } else { const G = dexGrid(); dexPage = (dexPage + d + G.pages) % G.pages; } sfx('ok'); }
  function drawDex() {
    const G = dexGrid(); dexPage = Math.min(dexPage, G.pages - 1); bg('village', 0.55); ctx.fillStyle = 'rgba(30,18,40,0.72)'; ctx.fillRect(0, 0, W, H); const n = (k) => Object.keys(dex[k]).length;
    txt('스톤몬 도감', 16 * u, 26 * u, 21 * u, GOLD); txt(`발견 ${n('seen')}  ·  친구 ${n('got')}  ·  포식 ${n('ate')}  /  150종`, 16 * u, 52 * u, 12.5 * u, '#fff', { max: W - 32 * u }); txt(`이번 버전의 모험에는 ${APPEARING.length}종이 나와요`, 16 * u, 72 * u, 11.5 * u, '#cfc4dc', { out: null, weight: 400, max: W - 32 * u }); button('x', '닫기', W - 74 * u, 10 * u, 64 * u, 36 * u, () => { mode = back; }, { fill: '#5a4a6a', size: 14 });
    for (let i = 0; i < G.per; i++) { const sp = DEX[dexPage * G.per + i]; if (!sp) break; const x = 10 * u + (i % G.c) * G.cw, y = G.top + Math.floor(i / G.c) * G.ch, w = G.cw - 6 * u, h = G.ch - 6 * u, seen = dex.seen[sp.id], got = dex.got[sp.id]; box(x, y, w, h, got ? '#f6e6c0' : seen ? '#cdbfa8' : '#4a3c58', got ? ELEMENTS[sp.el].color : INK, 2 * u); const k = Math.min(w, h - 26 * u) * 0.92; icon(monsterCanvas(sp.id, { silhouette: !seen }), x + w / 2 - k / 2, y + 4 * u + (h - 26 * u - k) / 2, k); txt(`${String(sp.id).padStart(3, '0')}`, x + 7 * u, y + 11 * u, 9.5 * u, seen ? '#6a4a3a' : '#a898b8', { out: null }); if (dex.ate[sp.id]) icon(item('stone'), x + w - 19 * u, y + 6 * u, 12 * u); txt(seen ? sp.name : appears.has(sp.id) ? '???' : '준비 중', x + w / 2, y + h - 14 * u, 11 * u, seen ? INK : '#c8b8d8', { align: 'center', out: null, max: w - 8 * u }); btns.push({ id: `d${sp.id}`, x, y, w, h, fn: () => { dexSel = sp.id; sfx('ok'); } }); }
    const by = H - 46 * u; button('prev', '◀ 이전', 12 * u, by, 92 * u, 38 * u, () => dexMove(-1), { fill: '#5a4a6a', size: 14 }); button('next', '다음 ▶', W - 104 * u, by, 92 * u, 38 * u, () => dexMove(1), { fill: '#5a4a6a', size: 14 }); txt(`${dexPage + 1} / ${G.pages}`, W / 2, by + 19 * u, 14 * u, '#fff', { align: 'center' });
    if (dexSel) dexDetail(DEX[dexSel - 1]);
  }
  function dexDetail(sp) {
    btns = []; ctx.fillStyle = 'rgba(18,10,26,0.72)'; ctx.fillRect(0, 0, W, H); const w = Math.min(W - 24 * u, 440 * u), h = Math.min(H - 20 * u, 330 * u), x = W / 2 - w / 2, y = H / 2 - h / 2, seen = dex.seen[sp.id], known = seen || appears.has(sp.id); btns.push({ id: 'bg', x: 0, y: 0, w: W, h: H, fn: () => { dexSel = 0; } }); box(x, y, w, h, PAPER, ELEMENTS[sp.el].color, 4 * u); const k = Math.min(116 * u, h * 0.4);
    ctx.fillStyle = '#e8d8b4'; ctx.fillRect(x + 18 * u, y + 18 * u, k, k); icon(monsterCanvas(sp.id, { silhouette: !seen, frame: Math.floor(tick / 28) % 2 }), x + 18 * u, y + 18 * u, k); const tx = x + 30 * u + k, tw = w - k - 46 * u; txt(`No.${String(sp.id).padStart(3, '0')}`, tx, y + 28 * u, 12 * u, '#8a7a6a', { out: null }); txt(seen ? sp.name : '???', tx, y + 50 * u, 20 * u, INK, { out: null, max: tw }); txt(`${ELEMENTS[sp.el].icon} ${ELEMENTS[sp.el].name} 속성 · ${'★'.repeat(sp.tier)}`, tx, y + 74 * u, 12.5 * u, '#5a4a3a', { out: null, max: tw }); txt(`${sp.gen === 1 ? '1편에서 온 스톤몬' : '2편 신규 스톤몬'}`, tx, y + 94 * u, 11.5 * u, '#8a7a6a', { out: null, weight: 400 }); if (dex.ate[sp.id]) txt('포식함', tx, y + 113 * u, 12 * u, RED, { out: null });
    let cy = y + 34 * u + k; const line = (t, c, s = 12.5, wt = 400) => { for (const l of wrap(t, s * u, w - 40 * u, wt)) { if (cy < y + h - 54 * u) txt(l, x + 20 * u, cy, s * u, c, { out: null, weight: wt }); cy += (s + 6) * u; } };
    if (seen) { line(`${SKILL[sp.skill].icon} 탈것 스킬  ${SKILL[sp.skill].name}`, INK, 13.5, 700); line(SKILL[sp.skill].desc, '#5a4a3a'); const r = rideStat(sp.id); line(`체력 ${sp.base.hp} · 공격 ${sp.base.atk} · 방어 ${sp.base.def} · 달리기 ${r.speed.toFixed(1)}`, '#5a4a3a'); line(sp.desc, INK); } else line(known ? '아직 만나지 못했어요. 모험 길이나 조련사에게서 만날 수 있어요.' : '이 스톤몬은 도감 자료까지 준비됐어요. 다음 업데이트의 모험에서 만나요.', '#5a4a3a', 13);
    const by = y + h - 48 * u, bw = (w - 48 * u) / 3; button('dp', '◀', x + 16 * u, by, bw, 36 * u, () => dexMove(-1), { fill: '#5a4a6a' }); button('dc', '닫기', x + 24 * u + bw, by, bw, 36 * u, () => { dexSel = 0; }, { fill: RED, size: 14 }); button('dn', '▶', x + 32 * u + bw * 2, by, bw, 36 * u, () => dexMove(1), { fill: '#5a4a6a' });
  }

  // ───────── 화면: 제목 · 멈춤 · 끝 ─────────
  const sky = (th) => { lx.fillStyle = THEME[th].sky[0]; lx.fillRect(0, 0, VW, VH); };
  function bg(th, dim = 0) { const o = tick * 0.35; sky(th); for (const L of backdrop(th)) for (let a = -Math.round((o * L.par * 2) % BGW); a < VW; a += BGW) lx.drawImage(L.c, a, VH - 262); if (dim) { lx.fillStyle = `rgba(20,12,30,${dim})`; lx.fillRect(0, 0, VW, VH); } ctx.imageSmoothingEnabled = false; ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); ctx.drawImage(low, 0, 0, VW * S, H); }
  function drawTitle() {
    sky('village');
    for (const L of backdrop('village')) for (let a = -Math.round((tick * 0.8 * L.par) % BGW); a < VW; a += BGW) lx.drawImage(L.c, a, VH - 292); const gy = VH - 34; for (let a = -Math.round((tick * 0.9) % 16); a < VW; a += 16) { const n = Math.round((a + tick * 0.9) / 16); lx.drawImage(tileImg('village', 'top', ((n % 5) + 5) % 5), a, gy); lx.drawImage(tileImg('village', 'mid', ((n % 5) + 5) % 5), a, gy + 16); lx.drawImage(tileImg('village', 'in', ((n % 5) + 5) % 5), a, gy + 32); }
    const run = [5, 6, 4, 2, 3]; const fake = (sid, x, hero) => { const bob = Math.floor(tick / 9 + x) % 2; if (hero) { const h = heroSprite('ride'); lx.drawImage(h, Math.round(x - 11), gy - 32 + 1 + 14 + 6 - 22 - bob); } drawMon(lx, sid, x, gy - bob, tick * 2, false); }; fake(1, VW * 0.72, true); run.slice(0, VW > 300 ? 5 : 3).forEach((s, i) => fake(s, VW * 0.72 - 46 - i * 40));
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); ctx.drawImage(low, 0, H - VH * S, VW * S, VH * S);
    const ts = Math.min(W / 7.2, 64 * u), ty = H * (portrait ? 0.17 : 0.2) + Math.sin(tick / 40) * 2 * u; txt('스톤몬스터', W / 2 - ts * 0.42, ty, ts, '#fff3d6', { align: 'center', weight: 900, w: 0.26 }); ctx.save(); ctx.translate(W / 2 + ts * 2.42, ty - ts * 0.08); ctx.rotate(-0.08); txt('2', 0, 0, ts * 1.5, '#ff7038', { align: 'center', weight: 900, w: 0.24 }); ctx.restore(); txt('올라타고, 돌파하고, 잡아먹어라!', W / 2, ty + ts * 0.98, 15 * u, '#fff', { align: 'center' });
    const has = !!load(SAVE_KEY, null)?.run, bw = Math.min(W * 0.72, 250 * u), bh = 48 * u; let y = ty + ts * 0.98 + (portrait ? 44 : 26) * u; const x = W / 2 - bw / 2;
    if (has) { button('go', '이어하기', x, y, bw, bh, resume, { fill: RED, size: 18 }); y += bh + 8 * u; } button('new', has ? '처음부터' : '모험 시작', x, y, bw, has ? 40 * u : bh, () => { if (has && !confirmNew) { confirmNew = 200; return; } confirmNew = 0; startNew(); }, { fill: has ? '#5a4a6a' : RED, size: has ? 15 : 18 }); if (confirmNew > 0) { confirmNew--; txt('한 번 더 누르면 지금 기록을 지우고 시작해요', W / 2, y - 6 * u + (has ? 54 : 62) * u, 12 * u, '#ffe08a', { align: 'center' }); }
    y += (has ? 40 : 48) * u + (confirmNew > 0 ? 24 : 8) * u; const hw = (bw - 8 * u) / 2; button('dex', '도감', x, y, hw, 40 * u, () => openDex('title'), { fill: '#2f8a7a', size: 15 }); button('help', '조작법', x + hw + 8 * u, y, hw, 40 * u, () => { back = 'title'; mode = 'help'; }, { fill: '#c8862a', size: 15 });
    button('mute', set.mute ? '소리 꺼짐' : '소리 켜짐', 8 * u, 8 * u, 84 * u, 34 * u, toggleMute, { fill: '#5a4a6a', size: 12 }); if (opts.onFull) button('full', full ? '✕ 닫기' : '전체화면', W - 104 * u, 8 * u, 96 * u, 34 * u, () => opts.onFull(!full), { fill: '#5a4a6a', size: 12 }); if (dex.clears) txt(`클리어 ${dex.clears}번 · 최고 ${clock(dex.best)}`, W / 2, H - 14 * u, 12 * u, '#fff', { align: 'center' });
  }
  let confirmNew = 0; const clock = (f) => { const s = Math.floor(f / 60); return `${Math.floor(s / 60)}분 ${String(s % 60).padStart(2, '0')}초`; };
  function toggleMute() { set.mute = !set.mute; setMuted(set.mute); store(SET_KEY, set); if (!set.mute) { unlock(); sfx('ok'); if (g && mode !== 'title') playBgm(g.theme); } }
  function panel(title, h0) { ctx.fillStyle = 'rgba(18,10,26,0.66)'; ctx.fillRect(0, 0, W, H); const w = Math.min(W - 24 * u, 420 * u), h = Math.min(H - 16 * u, h0 * u), x = W / 2 - w / 2, y = H / 2 - h / 2; box(x, y, w, h, PAPER, INK, 4 * u); txt(title, W / 2, y + 28 * u, 21 * u, INK, { align: 'center', out: null, max: w - 30 * u }); return { x, y, w, h }; }
  function drawPause() { const p = panel('잠깐 멈춤', 300), bw = p.w - 60 * u, x = p.x + 30 * u; let y = p.y + 52 * u; const gap = (p.h - 66 * u) / 5, h = gap - 8 * u; const add = (id, l, fn, fill) => { button(id, l, x, y, bw, h, fn, { fill, size: 15 }); y += gap; }; add('go', '계속하기', () => { mode = 'play'; }, RED); add('dex', '도감 보기', () => openDex('pause'), '#2f8a7a'); add('help', '조작법', () => { back = 'pause'; mode = 'help'; }, '#c8862a'); add('mute', set.mute ? '소리 켜기' : '소리 끄기', toggleMute, '#5a4a6a'); add('title', '저장하고 처음 화면으로', () => { save(); stopBgm(); mode = 'title'; }, '#5a4a6a'); }
  function drawHelp() {
    if (back === 'title') bg('village', 0.3); const L = touch ? [['◀ ▶', '걷기 · 달리기'], ['점프', '길게 누르면 높이, 달리면 멀리'], ['탑승', '친구에 타기 · 내리기 · 친구 되기'], ['스킬', '탈것의 고유 스킬'], ['교체', '다른 친구로 바꾸기']] : [['◀ ▶ / A D', '걷기 · 달리기'], ['Space / W / ▲', '점프 (길게 누르면 높이)'], ['E', '친구에 타기 · 내리기 · 친구 되기'], ['K / Shift', '탈것의 고유 스킬'], ['Q', '다른 친구로 바꾸기'], ['Tab / Esc / F', '도감 / 멈춤 / 전체화면']];
    const T2 = ['높은 벽은 내려서 점프, 끝을 잡으면 한 번 더 점프!', '하트가 다 닳으면 그 스테이지 처음부터예요.', `조련사 대결에서 지면 ${NAMES.village}부터 다시 시작해요.`]; const p = panel('조작법', 370), k = Math.min(1, p.h / (370 * u)); let y = p.y + 58 * u * k; for (const [a, d] of L) { txt(a, p.x + 22 * u, y, 13.5 * u, RED, { out: null, max: 100 * u }); txt(d, p.x + 128 * u, y, 13 * u, INK, { out: null, max: p.w - 146 * u, weight: 400 }); y += 27 * u * k; } y += 4 * u; for (const t of T2) { txt(`· ${t}`, p.x + 20 * u, y, 12.5 * u, '#5a4a3a', { out: null, max: p.w - 40 * u, weight: 400 }); y += 22 * u * k; } button('ok', '알겠어요', W / 2 - 70 * u, p.y + p.h - 52 * u * k - 4 * u, 140 * u, 42 * u * k, () => { mode = back; }, { fill: RED, size: 15 });
  }
  function drawOver() {
    ctx.fillStyle = '#12080f'; ctx.fillRect(0, 0, W, H); if (!lost) return; const a = Math.min(1, tick / 40); ctx.globalAlpha = a; const k = Math.min(150 * u, H * 0.3); ctx.save(); ctx.translate(W / 2 + k / 2, H * 0.12); ctx.scale(-1, 1); icon(monsterCanvas(lost.foe, { frame: Math.floor(tick / 20) % 2 }), 0, 0, k); ctx.restore(); const y = H * 0.12 + k; txt('잡아먹혔다…', W / 2, y + 26 * u, 32 * u, '#ff5a4a', { align: 'center' }); txt(`${SPECIES[lost.foe].name}의 배 속에서 모험이 끝났어요`, W / 2, y + 58 * u, 14 * u, '#fff', { align: 'center', max: W * 0.92 }); txt(`${NAMES.stages[lost.stage]}까지 · 포식 ${lost.eaten}마리 · 도감 기록은 남아요`, W / 2, y + 80 * u, 12.5 * u, '#cfc4dc', { align: 'center', max: W * 0.92 }); ctx.globalAlpha = 1;
    if (tick > 50) { const w = Math.min(W * 0.8, 270 * u); button('re', `${NAMES.village}부터 다시`, W / 2 - w / 2, y + 100 * u, w, 48 * u, startNew, { fill: RED, size: 17 }); button('t', '처음 화면', W / 2 - w / 2, y + 156 * u, w, 36 * u, () => { mode = 'title'; g = null; }, { fill: '#5a4a6a', size: 14 }); }
  }
  function drawRetry() { ctx.fillStyle = `rgba(18,8,15,${Math.min(0.75, tick / 60)})`; ctx.fillRect(0, 0, W, H); if (tick < 40) return; txt('하트가 다 닳았어요', W / 2, H * 0.34, 27 * u, '#ff7a6a', { align: 'center' }); txt('친구들은 그대로예요. 이 스테이지를 처음부터 다시 해 봐요.', W / 2, H * 0.34 + 32 * u, 13.5 * u, '#fff', { align: 'center', max: W * 0.92 }); const w = Math.min(W * 0.8, 260 * u); button('re', '다시 도전', W / 2 - w / 2, H * 0.34 + 58 * u, w, 50 * u, retry, { fill: RED, size: 18 }); }
  function retry() { const r = runOf(g); r.hearts = r.maxHearts; r.team = r.team.map((m) => ({ ...m, hp: 100 })); enter(r, -1, g.doneTrainers); }
  function drawClear() {
    const end = g.stage === STAGE_COUNT - 1; ctx.fillStyle = `rgba(20,14,34,${Math.min(0.78, tick / 50)})`; ctx.fillRect(0, 0, W, H); if (tick < 30) return; const cy = H * (end ? 0.13 : 0.28);
    if (!end) { txt(`${g.name} 통과!`, W / 2, cy, 32 * u, GOLD, { align: 'center', max: W * 0.92 }); txt(`모험 시간 ${clock(g.frames)} · 포식 ${g.eaten}마리 · 친구 ${g.team.length}마리`, W / 2, cy + 34 * u, 13.5 * u, '#fff', { align: 'center', max: W * 0.92 }); const w = Math.min(W * 0.8, 270 * u); button('nx', `${josa(NAMES.stages[g.stage + 1], '으로/로')} 출발`, W / 2 - w / 2, cy + 66 * u, w, 50 * u, () => enter(nextRun()), { fill: RED, size: 17 }); return; }
    txt('모험 완료!', W / 2, cy + 6 * u, 36 * u, GOLD, { align: 'center' }); txt(`${josa(NAMES.hero, '과/와')} 스톤몬 친구들이 얼어붙은 땅의 끝에 닿았어요`, W / 2, cy + 42 * u, 13.5 * u, '#fff', { align: 'center', max: W * 0.94 }); const n = Math.min(8, g.team.length), k = Math.min(46 * u, (W * 0.9) / n); g.team.slice(0, n).forEach((m, i) => icon(monsterCanvas(m.sid, { frame: Math.floor(tick / 24 + i) % 2 }), W / 2 - (n * k) / 2 + i * k, cy + 56 * u - Math.abs(Math.sin(tick / 12 + i)) * 6 * u, k)); const y = cy + 66 * u + k; txt(`${clock(g.frames)} · 포식 ${g.eaten}마리 · 도감 ${Object.keys(dex.seen).length}/150`, W / 2, y + 12 * u, 15 * u, '#ffe8b0', { align: 'center', max: W * 0.92 }); txt('다음 이야기에서 더 많은 스톤몬이 기다려요', W / 2, y + 34 * u, 12 * u, '#cfc4dc', { align: 'center' });
    const w = Math.min(W * 0.8, 270 * u); if (opts.onShare) button('sh', shared > 0 ? '링크를 복사했어요' : '친구에게 자랑하기', W / 2 - w / 2, y + 52 * u, w, 44 * u, () => { opts.onShare(`${NAMES.game} 클리어! ${clock(g.frames)} 만에 포식 ${g.eaten}마리, 도감 ${Object.keys(dex.seen).length}/150`); shared = 150; }, { fill: '#2f8a7a', size: 16 }); button('t', '처음 화면', W / 2 - w / 2, y + (opts.onShare ? 102 : 54) * u, w, 38 * u, () => { mode = 'title'; g = null; }, { fill: RED, size: 14 });
  }

  function render() {
    btns = []; const wide = !g || ['title', 'dex', 'battle', 'over'].includes(mode) || (mode === 'help' && back === 'title'); [low, lx] = wide ? lowF : lowW; VH = wide ? VHf : VHw; // 필드는 버튼 칸을 뺀 높이, 나머지 화면은 전체 높이
    if (mode === 'title') drawTitle(); else if (mode === 'dex') drawDex(); else if (mode === 'help' && back === 'title') drawHelp(); else if (mode === 'battle') drawBattle(); else if (mode === 'over') drawOver();
    else if (g) { drawWorld(lx, VW, VH, g, cam, fx); ctx.imageSmoothingEnabled = false; ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); const q = shake > 0 ? (shake % 4 < 2 ? 1 : -1) * S : 0; ctx.drawImage(low, q, q, VW * S, VH * S); hud(); if (mode !== 'play') btns = []; if (mode === 'pause') drawPause(); if (mode === 'help') drawHelp(); if (mode === 'retry') drawRetry(); if (mode === 'clear') drawClear(); }
    if (fade > 0) { ctx.fillStyle = `rgba(18,10,26,${fade / 24})`; ctx.fillRect(0, 0, W, H); }
    [low, lx] = lowW; VH = VHw;
  }
  function frame(t) { if (dead) return; raf = requestAnimationFrame(frame); const d = Math.min(100, t - (last || t)); last = t; acc += d; let n = 0; while (acc >= 16.6 && n < 5) { update(); acc -= 16.6667; n++; } if (n === 5) acc = 0; if (n || !raf) render(); }

  // ───────── 입력 ─────────
  const KEYMAP = { ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyE: 'ride', KeyK: 'skill', ShiftLeft: 'skill', ShiftRight: 'skill', KeyQ: 'swap' };
  function click(id) { const f = btns.find((a) => a.id === id); if (f && f.fn) { f.fn(); return true; } return false; }
  function onKey(e) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (['title', 'over'].includes(mode) && document.activeElement !== cv && !full) return; const live = ['play', 'battle', 'dex'].includes(mode); if (c === 'KeyF' && !e.repeat && opts.onFull) { e.preventDefault(); opts.onFull(!full); return; } if (!live && !['Space', 'Enter', 'Escape'].includes(c)) return; if (mode === 'title' && !['Space', 'Enter'].includes(c)) return; if (mode === 'title' && document.activeElement !== cv && !full) return;
    if (/^(Arrow|Space|Tab|Key[WASDEKQ]$|Shift|Escape|Enter|Digit[1-9])/.test(c)) e.preventDefault(); if (e.repeat) return; keys.add(c); const ok = c === 'Space' || c === 'Enter';
    if (mode === 'play') { if (KEYMAP[c]) press[KEYMAP[c]] = true; if (c === 'Escape' || c === 'KeyP') { back = 'play'; mode = 'pause'; } if (c === 'Tab') openDex('play'); } else if (mode === 'battle') { if (b.phase === 'time' && ok) tapTiming(g, b); else if (b.phase === 'pick') { const i = c.startsWith('Digit') ? +c.slice(5) - 1 : -1; if (b.picking) { if (c === 'Escape') b.picking = false; else if (i >= 0) click(`p${i}`); } else if (i >= 0) click(`b${i + 1}`); } else if (b.phase === 'choice') { if (c === 'Digit1') click('c1'); if (c === 'Digit2') click('c2'); } } else if (mode === 'dex') { if (c === 'ArrowLeft' || c === 'KeyA') dexMove(-1); if (c === 'ArrowRight' || c === 'KeyD') dexMove(1); if (c === 'Escape' || c === 'Tab') { if (dexSel) dexSel = 0; else mode = back; } } else if (mode === 'pause') { if (c === 'Escape' || ok) mode = 'play'; } else if (mode === 'help') { if (c === 'Escape' || ok) mode = back; } else if (ok) { for (const id of ['go', 'new', 're', 'nx', 't']) if (click(id)) break; }
  }
  const onUp = (e) => { keys.delete(e.code); };
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)]; };
  const hit = (x, y, m = 0) => { for (let i = btns.length - 1; i >= 0; i--) { const a = btns[i]; if (x >= a.x - m && x <= a.x + a.w + m && y >= a.y - m && y <= a.y + a.h + m) return a; } return null; };
  // 조작 버튼은 누르는 순간, 메뉴 버튼은 뗄 때 반응한다 (휴대폰은 손을 뗄 때만 전체화면 · 소리를 허락하기 때문)
  const NOW = ['L', 'R', 'J', 'K', 'E', 'S', 'Q', 'tap'];
  function down(e) { e.preventDefault(); if (e.pointerType === 'touch' && !touch) { touch = true; resize(); render(); } cv.focus?.({ preventScroll: true }); unlock(); const [x, y] = pos(e), a = hit(x, y) || hit(x, y, 8 * u); ptrs.set(e.pointerId, { id: a?.id }); if (a && a.fn && NOW.includes(a.id)) a.fn(); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 무시 */ } }
  function moveP(e) { const p = ptrs.get(e.pointerId); if (!p || !(p.id === 'L' || p.id === 'R' || p.id === undefined)) return; const [x, y] = pos(e), a = hit(x, y, 14 * u); if (a && (a.id === 'L' || a.id === 'R')) p.id = a.id; else if (p.id && mode === 'play') { /* 버튼 밖으로 조금 벗어나도 유지 */ } }
  const upP = (e) => { const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if (e.type !== 'pointerup' || !p || !p.id || NOW.includes(p.id)) return; unlock(); const [x, y] = pos(e), a = hit(x, y, 8 * u); if (a && a.id === p.id && a.fn) { sfx('ok'); a.fn(); } };
  const blur = () => { keys.clear(); ptrs.clear(); if (mode === 'play') { mode = 'pause'; back = 'play'; save(); } };
  const vis = () => { if (document.hidden) blur(); };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onUp); window.addEventListener('blur', blur); document.addEventListener('visibilitychange', vis);
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', moveP); cv.addEventListener('pointerup', upP); cv.addEventListener('pointercancel', upP); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { resize(); render(); }) : null; if (ro) ro.observe(root); window.addEventListener('resize', resize);
  resize(); raf = requestAnimationFrame(frame);
  return {
    setFull(v) { full = v; resize(); render(); },
    destroy() { dead = true; if (mode === 'play' || mode === 'pause') save(); cancelAnimationFrame(raf); stopBgm(); ro?.disconnect(); window.removeEventListener('resize', resize); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onUp); window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', vis); cv.remove(); },
    // 시험용: 화면 없이 상태를 확인하거나 한 단계씩 돌린다
    test: { get mode() { return mode; }, set mode(v) { mode = v; }, get g() { return g; }, get b() { return b; }, get btns() { return btns; }, get cam() { return cam; }, enter, update, render, click, press, resize, openDex, sel(i) { dexSel = i; }, get view() { return { W, H, VW, VH, S, u }; }, dex, cv },
  };
}
