// 🎮 스톤몬스터2 본체 — 화면 전환 · 입력(키보드/터치) · 화면 글자와 버튼 · 저장. 캔버스 하나로 모두 그린다.
//  createGame(root, { onShare }) → { destroy, press, state }   (React 와 단독 페이지가 함께 쓴다)
import { NAMES, SAVE_KEY, DEX_KEY, SET_KEY, josa } from './config.js';
import { STAGE_COUNT, TS, ROWS } from './stages.js';
import { newRun, newMon, loadStage, runOf, step, mon, trainerDone, addMon, rand } from './sim.js';
import { DEX, SPECIES, SKILL, ELEMENTS, APPEARING, rideStat, idOf } from './species.js';
import { devour } from './battle.js';
import { startArena, stepArena, alive, SK_CD } from './arena.js';
import { startRace, stepRace } from './race.js';
import { ULTS, ULT_MAX } from './ults.js';
import { colorOf, glyph } from './ultart.js';
import { drawArena, drawRace } from './fightview.js';
import { drawWorld, drawBack, drawMon, addFx, stepFx } from './draw.js';
import { canvas, item, heroSprite } from './art.js';
import { warm } from './scenery.js';
import { chunk, hasChunk, areaAt, CW } from './terrain.js';
import { drawPic } from './pics.js';
import { portrait as faceOf, CAST } from './cast.js';
import { ICON } from './icons.js';
import { SCENES, SHARDS, AREA_TITLE } from './story.js';
import { monsterCanvas } from './pixel.js';
import { sfx, playBgm, stopBgm, setMuted, unlock } from './sound.js';

const FONT = "'Galmuri11', 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
const INK = '#1e1426', PAPER = '#fbf0d8', GOLD = '#ffd24a', RED = '#e0483a', TEAL = '#4fd0b8';
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const store = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장이 막힌 환경에서도 게임은 된다 */ } };
const appears = new Set(APPEARING), SN = Object.keys(SHARDS).length;

export function createGame(root, opts = {}) {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  Object.assign(cv.style, { display: 'block', width: '100%', height: '100%', touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none', outline: 'none' });
  cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', `${NAMES.game} 게임 화면`); root.appendChild(cv);
  let W = 0, H = 0, dpr = 1, u = 1, S = 3, VW = 400, VH = 225, worldH = 0, portrait = false, touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  let low = null, lx = null, zoom = null, zx = null, ZW = 200, ZH = 113, Z = 6, lowW = null, lowF = null, VHw = 225, VHf = 225, raf = 0, last = 0, acc = 0, dead = false, tick = 0;
  let mode = 'title', back = 'play', g = null, b = null, fx = [], cam = { x: 0, y: 0 }, toast = null, card = 0, fade = 0, dexPage = 0, dexSel = 0, shake = 0, lost = null, shared = 0, full = false;
  let sc = null, bars = 0, areaNow = '', banner = null, stop = 0, fcam = { x: 0, y: 0 }, lumi = { x: 0, y: 0 }, ending = '', loadN = 0, loadA = 0, bfx = [];
  let dex = load(DEX_KEY, { seen: {}, got: {}, ate: {}, clears: 0, best: 0 }); dex.mem = dex.mem || {}; dex.ends = dex.ends || {}; if (dex.reach == null) dex.reach = dex.ends.true || dex.ends.cold || dex.clears ? 4 : load(SAVE_KEY, null)?.run?.stage || 0;  const set = load(SET_KEY, { mute: false }); setMuted(set.mute);
  let btns = []; const ptrs = new Map(), keys = new Set(), press = {};

  // ───────── 크기 ─────────
  function resize() {
    const r = root.getBoundingClientRect(); dpr = Math.min(3, window.devicePixelRatio || 1); W = Math.max(200, Math.round(r.width * dpr)); H = Math.max(150, Math.round(r.height * dpr));
    cv.width = W; cv.height = H; portrait = H > W * 1.05; u = dpr * Math.max(0.78, Math.min(1.7, (portrait ? r.width / 390 : Math.min(r.height / 390, r.width / 700))));
    worldH = portrait && touch ? H - Math.round(Math.min(H * 0.36, 236 * u)) : H;
    S = Math.max(1, portrait ? Math.round(W / 236) : Math.round(worldH / 236)); while (S > 1 && worldH / S < 196) S--; VW = Math.ceil(W / S); VH = Math.ceil(worldH / S);
    VHw = VH; VHf = Math.ceil(H / S); lowW = canvas(VW, VHw); lowF = VHf === VHw ? lowW : canvas(VW, VHf); [low, lx] = lowW;
    Z = S * 2; ZW = Math.ceil(W / Z); ZH = Math.ceil(H / Z); [zoom, zx] = canvas(ZW, ZH); // 대결과 이야기 그림은 두 배 가까이서 본다
  }
  // ───────── 글자 · 상자 ─────────
  // 도트 글꼴은 12의 배수일 때 가장 또렷하다. 가까우면 맞춰 준다
  const snap = (z) => { const k = Math.max(1, Math.round(z / 12)) * 12; return Math.abs(k - z) / z < 0.2 ? k : Math.round(z / 6) * 6 || Math.round(z); };
  const fontOf = (z, w = 700) => `${w >= 700 ? 700 : 400} ${snap(z)}px ${FONT}`;
  function txt(s, x, y, size, col = '#fff', { align = 'left', out = INK, weight = 700, max } = {}) {
    ctx.font = fontOf(size, weight); ctx.textAlign = align; ctx.textBaseline = 'middle'; let z = snap(size);
    if (max && ctx.measureText(s).width > max) { while (z > size * 0.5 && ctx.measureText(s).width > max) { z -= 1; ctx.font = `${weight >= 700 ? 700 : 400} ${z}px ${FONT}`; } }
    x = Math.round(x); y = Math.round(y); if (out) { const p = Math.max(1, Math.round(z / 12)); ctx.fillStyle = out; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 2]]) ctx.fillText(s, x + a * p, y + b * p); } ctx.fillStyle = col; ctx.fillText(s, x, y);
  }
  function wrap(s, size, max, weight = 700) { ctx.font = fontOf(size, weight); const out = []; let line = ''; for (const w of s.split(' ')) { const t = line ? `${line} ${w}` : w; if (ctx.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; } out.push(line); return out; }
  // 모서리를 계단식으로 깎은 도트 상자
  function box(x, y, w, h, fill, edge = INK, k = 3 * u) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); k = Math.max(2, Math.round(k)); ctx.fillStyle = edge; ctx.fillRect(x + k, y, w - 2 * k, h); ctx.fillRect(x, y + k, w, h - 2 * k);
    if (fill) { ctx.fillStyle = fill; ctx.fillRect(x + 2 * k, y + k, w - 4 * k, h - 2 * k); ctx.fillRect(x + k, y + 2 * k, w - 2 * k, h - 4 * k); const h1 = Math.max(1, Math.round(k / 2)); ctx.globalAlpha *= 0.28; ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 2 * k, y + k, w - 4 * k, h1); ctx.fillStyle = '#000000'; ctx.fillRect(x + 2 * k, y + h - k - h1, w - 4 * k, h1); ctx.globalAlpha /= 0.28; }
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
  function save() { if (g) store(SAVE_KEY, { v: 2, run: runOf(g), cp: g.cp, done: g.doneTrainers }); }
  function enter(run, cp = -1, done = []) {
    g = loadStage(run, cp, done); fx = []; bfx = []; b = null; sc = null; card = cp < 0 ? 150 : 0; fade = 24; toast = null; banner = null; ending = ''; cam.x = g.p.x - VW * 0.4; cam.y = g.p.y - VH * 0.6; clampCam(); areaNow = ''; if (g.stage > (dex.reach || 0)) { dex.reach = g.stage; store(DEX_KEY, dex); } lumi.x = g.p.x; lumi.y = g.p.y - 20; save(); stopBgm();
    mode = 'load'; loadN = 0; loadA = 0; if (opts.instant) while (loadStep()); // 풍경을 미리 그려 두고 시작한다
  }
  function loadStep() { loadN++; if (warm(g.areas.map((a) => a.id))) return true; if (loadA < g.areas.length) { drawBack(lx, VW, VH, g.areas[loadA++].id, 0, 0, 0); return true; } const c0 = Math.floor(cam.x / TS / CW); for (let c = Math.max(0, c0); c <= c0 + Math.ceil(VW / TS / CW) + 1; c++) if (!hasChunk(g, c)) { chunk(g, c); return true; } mode = 'play'; fade = 24; music(); return false; }
  const music = () => { const c = g.ents.find((e) => e.kind === 'chase' && e.s === 1); playBgm(c ? 'chase' : areaAt(g, Math.floor((g.p.x + 8) / TS))); };
  function startNew() { unlock(); store(SAVE_KEY, null); goFull(); play('prologue', () => enter(newRun())); }
  function resume() { unlock(); const s = load(SAVE_KEY, null); if (!s || !s.run) return startNew(); goFull(); const old = s.v !== 2 && s.run.stage >= 2; enter(s.run, old ? -1 : s.cp, old ? [] : s.done || []); } // 예전 저장은 길어진 맵의 처음부터

  // ───────── 이야기 장면 ─────────
  function play(id, then, list) { if (g && g.path === 'cold' && SCENES[`${id}_c`]) id = `${id}_c`; const L = list || SCENES[id]; if (!L) { then?.(); return; } sc = { id, list: L, i: -1, t: 0, n: 0, then, pic: null, seen: id === 'memory' || !!dex.mem[`s_${id}`] }; mode = 'scene'; keys.clear(); for (const k in press) press[k] = false; if (id === 'prologue' || id === 'memory') playBgm('memory'); advance(); }
  function advance() {
    for (;;) {
      sc.i++; const e = sc.list[sc.i]; if (!e) { const f = sc.then; if (sc.id !== 'memory') { dex.mem[`s_${sc.id}`] = 1; store(DEX_KEY, dex); } sc = null; mode = g ? 'play' : 'title'; if (g && !b) music(); f?.(); return; }
      sc.t = 0; sc.n = 0; if (Array.isArray(e)) { sc.line = e; sc.pic = null; return; } if (e.pic) { sc.pic = e.pic; sc.line = null; sc.cap = e; return; } if (e.choice) { sc.line = null; sc.pick = e.choice; return; }
      if (e.shake) shake = e.shake; if (e.flash) sc.flash = 24; if (e.sfx) sfx(e.sfx); if (e.hush) stopBgm(); if (e.walk && g) for (const n of g.ents) if ((n.kind === 'npc' && n.who === e.walk) || (n.kind === 'trainer' && n.who === e.walk && n.stay)) { n.walk = n.walk || 1; n.stay = false; n.s = 0; } if (e.hide && g) for (const n of g.ents) if (n.kind === 'npc' && n.who === e.hide) n.gone = true;
    }
  }
  const fullText = () => (sc.line ? sc.line[2] : sc.cap ? sc.cap.text : '');
  function next() { if (!sc || sc.pick) return; if (sc.n < fullText().length) { sc.n = fullText().length; return; } sfx('blip'); advance(); }
  function skip() { if (!sc || sc.pick) return; let guard = 0; const id = sc; while (sc === id && !sc.pick && guard++ < 99) advance(); }
  function pick(k) { const f = sc.onPick; sc = null; f(k); }
  function stepScene() {
    sc.t++; if (sc.flash > 0) sc.flash--; const len = fullText().length; if (sc.n < len && sc.t % 2 === 0) { sc.n++; if (sc.n % 2 && fullText()[sc.n - 1] !== ' ') sfx(!sc.line ? 'blipl' : ['tori', 'lumi', 'boy', 'hero', 'gear', 'hanui'].includes(sc.line[0]) ? 'bliph' : ['king', 'hongdu', 'voice', 'stoneking', 'bolt'].includes(sc.line[0]) ? 'blipl' : 'blip'); }
  }
  function drawScene() {
    const P = sc.pic, touchP = portrait; if (P) { drawPic(zx, ZW, ZH, P, sc.t + sc.i * 97); ctx.imageSmoothingEnabled = false; ctx.drawImage(zoom, 0, 0, ZW * Z, ZH * Z); }
    const bh = Math.round(H * (P ? 0.1 : 0.075) * bars); ctx.fillStyle = '#08060f'; ctx.fillRect(0, 0, W, bh); ctx.fillRect(0, H - bh, W, bh); if (sc.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${sc.flash / 24})`; ctx.fillRect(0, 0, W, H); }
    if (P) {
      const e = sc.cap, z = 15 * u, ls = wrap(e.text, z, Math.min(W * 0.9, 640 * u)), lh = 23 * u, y0 = H - bh - ls.length * lh - (touchP ? 60 : 26) * u; let n = sc.n; const gr = ctx.createLinearGradient(0, y0 - 40 * u, 0, H); gr.addColorStop(0, 'rgba(8,6,15,0)'); gr.addColorStop(0.45, 'rgba(8,6,15,0.82)'); gr.addColorStop(1, 'rgba(8,6,15,0.96)'); ctx.fillStyle = gr; ctx.fillRect(0, y0 - 40 * u, W, H); if (e.title) txt(e.title, W / 2, bh + 26 * u, 17 * u, GOLD, { align: 'center' });
      ls.forEach((l, i) => { const k = l.slice(0, Math.max(0, n)); n -= l.length + 1; txt(k, W / 2 - (ctx.font = fontOf(z), ctx.measureText(l).width) / 2, y0 + 12 * u + i * lh, z, '#fff6e4'); });
    } else if (sc.line) {
      const [who, mood, text] = sc.line, w = Math.min(W - 16 * u, 720 * u), h = (touchP ? 150 : 112) * u, x = W / 2 - w / 2, y = H - h - (touchP ? 40 * u : Math.max(8 * u, bh * 0.3)), k = Math.max(1, Math.floor((touchP ? 84 : 92) * u / 56)), pw = 56 * k, me = who === 'hero', px = me ? x + w - pw - 12 * u : x + 12 * u, bob = sc.n < text.length ? Math.floor(sc.t / 7) % 2 * k : 0;
      box(x, y, w, h, 'rgba(24,16,38,0.96)', '#0c0818', 3 * u); ctx.strokeStyle = '#7c6ca0'; ctx.lineWidth = Math.max(1, Math.round(u)); ctx.strokeRect(Math.round(x + 7 * u) + 0.5, Math.round(y + 7 * u) + 0.5, Math.round(w - 14 * u), Math.round(h - 14 * u)); ctx.fillStyle = 'rgba(124,108,160,0.18)'; ctx.fillRect(Math.round(px - 2 * u), Math.round(y + 10 * u), pw + 4 * u, h - 20 * u); ctx.imageSmoothingEnabled = false; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Math.round(y + h - 9 * u)); ctx.clip(); const py = Math.round(y + h - 9 * u - pw + bob); if (me) { ctx.translate(px + pw, py); ctx.scale(-1, 1); ctx.drawImage(faceOf(who, mood), 0, 0, pw, pw); } else ctx.drawImage(faceOf(who, mood), Math.round(px), py, pw, pw); ctx.restore();
      const tx = me ? x + 24 * u : px + pw + 18 * u, tw = w - pw - 56 * u, z = 15 * u; txt(CAST[who].name, tx, y + 25 * u, 13.5 * u, { hero: '#ffb070', lumi: '#ffe08c', voice: '#9cf4e4', king: '#a8d8ff', serin: '#a8d8ff', moram: '#b8e47c', tori: '#8ce0a0', granny: '#e0b8f0', hongdu: '#ff9c6c', gear: '#ffd890', hanui: '#8ce0d0', saran: '#ffc078', bolt: '#a0d8f0', mujin: '#e8c088', ara: '#d0c0ff', stoneking: '#fff0a8' }[who] || GOLD); let n = sc.n; wrap(text, z, tw).forEach((l, i) => { txt(l.slice(0, Math.max(0, n)), tx, y + 50 * u + i * 23 * u, z, '#fdf6ea', { out: null }); n -= l.length + 1; });
      if (sc.n >= text.length && sc.t % 50 < 30) { ctx.fillStyle = GOLD; const ax = me ? x + w - pw - 34 * u : x + w - 26 * u, ay = y + h - 24 * u; for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(ax + i * 2 * u), Math.round(ay + i * 2 * u), Math.round((8 - i * 2) * 2 * u), Math.ceil(2 * u)); }
    }
    if (sc.pick) { ctx.fillStyle = 'rgba(8,6,15,0.5)'; ctx.fillRect(0, 0, W, H); txt('마지막 선택', W / 2, H * 0.26, 24 * u, '#fff', { align: 'center' }); const w = Math.min(W * 0.86, 330 * u), h = 64 * u; sc.pick.forEach(([k, l, d], i) => button(`k${i}`, `${touch ? '' : `${i + 1}  `}${l}`, W / 2 - w / 2, H * 0.36 + i * (h + 14 * u), w, h, () => pick(k), { fill: i ? '#7c2434' : '#2f6c8a', size: 18, sub: d })); return; }
    btns.push({ id: 'nextline', x: 0, y: 0, w: W, h: H, fn: next }); button('skip', '건너뛰기', W - 92 * u, 10 * u, 82 * u, 30 * u, skip, { fill: '#3c3054', size: 12 });
  }
  function goFull() { if (touch && !full && opts.onFull) opts.onFull(true); }
  const say = (t, d = 190) => { toast = { t, d }; };
  function clampCam() { cam.x = Math.max(0, Math.min(g.w * TS - VW, cam.x)); cam.y = Math.max(Math.min(0, ROWS * TS - VH), Math.min(ROWS * TS - VH, cam.y)); }

  function events() {
    for (const e of g.ev) {
      if (e.type === 'sfx') sfx(e.name); else if (e.type === 'fx') { addFx(fx, e); if (e.name === 'sk_quake') shake = 14; } else if (e.type === 'say') say(e.text);
      else if (e.type === 'saved') { say('저장했어요. 친구들도 기운을 차렸어요!', 120); save(); } else if (e.type === 'befriend') { const s = SPECIES[e.sid]; mark('seen', e.sid); mark('got', e.sid); say(`${josa(s.name, '과/와')} 친구가 됐어요! ${SKILL[s.skill].name}: ${SKILL[s.skill].desc}`, 300); save(); }
      else if (e.type === 'scene') { save(); play(e.id); } else if (e.type === 'shard') { const s = SHARDS[e.id]; dex.mem[e.id] = 1; store(DEX_KEY, dex); play('memory', null, [{ pic: s.pic, text: s.text, title: `기억 조각 ${s.no}  ${s.title}` }]); }
      else if (e.type === 'chase') { say({ snow: '눈사태가 밀려와요! 뒤돌아보지 말고 달려요!', sand: '모래폭풍이 덮쳐 와요! 멈추지 말고 달려요!', dark: '첫 어둠이 밀려와요! 빛을 향해 달려요!' }[e.look] || '독안개가 밀려와요! 멈추지 말고 달려요!', 150); shake = 30; playBgm('chase'); } else if (e.type === 'chaseEnd') { shake = 20; music(); }
      else if (e.type === 'battle') { const o = g.ents[e.id], go = () => startFight(o); if (o.pre && !g.seen.includes(o.pre)) { g.seen.push(o.pre); save(); play(o.pre, go); } else go(); }
      else if (e.type === 'retry') { mode = 'retry'; tick = 0; stopBgm(); sfx('lose'); } else if (e.type === 'clear') { mode = 'clear'; tick = 0; stopBgm(); sfx('clear'); if (g.stage === STAGE_COUNT - 1) { dex.clears++; dex.best = dex.best ? Math.min(dex.best, g.frames) : g.frames; store(DEX_KEY, dex); store(SAVE_KEY, null); } else { store(SAVE_KEY, { v: 2, run: nextRun(), cp: -1, done: [] }); } }
    }
    g.ev = [];
  }
  const nextRun = () => { const r = runOf(g); r.stage++; r.hearts = Math.min(r.maxHearts, r.hearts + 2); r.team = r.team.map((m) => ({ ...m, hp: 100 })); return r; };

  function inputNow() {
    const hold = (id) => [...ptrs.values()].some((p) => p.id === id); const k = (...a) => a.some((c) => keys.has(c));
    const up = k('ArrowUp', 'KeyW'); const I = { l: k('ArrowLeft', 'KeyA') || hold('L'), r: k('ArrowRight', 'KeyD') || hold('R'), d: k('ArrowDown', 'KeyS'), up: up && !press.jump, jumpHeld: up || k('Space') || hold('J'), jump: !!press.jump, skill: !!press.skill, ride: !!press.ride, swap: !!press.swap };
    if (I.l && I.r) I.l = I.r = false; for (const a in press) press[a] = false; return I;
  }
  function follow() { const p = g.p, tx = p.x + p.w / 2 - VW * 0.5 + p.face * VW * 0.1 + p.vx * 8, ty = p.y + p.h - VH * (mode === 'scene' ? 0.58 : portrait ? 0.68 : touch ? 0.62 : 0.72); cam.x += (tx - cam.x) * 0.09; cam.y += (ty - cam.y) * 0.1; clampCam(); }
  function update() {
    tick++; if (fade > 0) fade--; if (shake > 0) shake--; if (shared > 0) shared--; if (toast && --toast.d <= 0) toast = null; stepFx(fx);
    bars += ((mode === 'scene' ? 1 : 0) - bars) * 0.12; if (banner && --banner.d <= 0) banner = null;
    if (mode === 'load') { loadStep(); return; }
    if (mode === 'scene') { stepScene(); if (g && !b) { g.t++; for (const e of g.ents) if (e.walk) { e.walk += 1.1; if (e.walk > 260) e.gone = true; } follow(); } }
    if (mode === 'play') {
      if (card > 0) card--; step(g, inputNow()); for (const e of g.ents) if (e.walk && !e.gone) { e.walk += 1.1; if (e.walk > 260) e.gone = true; } events(); if (!g || mode !== 'play') return;
      const now = areaAt(g, Math.floor((g.p.x + 8) / TS)); if (now !== areaNow) { if (areaNow && AREA_TITLE[now]) banner = { t: AREA_TITLE[now], d: 190 }; areaNow = now; music(); } const cr = Math.floor((cam.x + VW / 2 + g.p.face * VW * 0.8) / TS / CW); if (g.t % 6 === 0 && !hasChunk(g, cr)) chunk(g, cr); follow();
    } else if (mode === 'battle') {
      updateFight();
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
      const cd = SKILL[s.skill].cd, k = 1 - g.p.cd / cd; bar(x + 43 * u, y + 31 * u, 98 * u, 6 * u, k, k >= 1 ? TEAL : '#5a7aa0'); txt(g.p.cd > 0 ? `${(g.p.cd / 60).toFixed(1)}초` : '준비', x + 143 * u, y + 12 * u, 10 * u, k >= 1 ? '#bff8ea' : '#c8c0cc', { align: 'right', out: null }); btns.push({ id: 'Q', x, y, w, h: 44 * u, fn: () => { press.swap = true; } });
    }
    // 오른쪽 위 버튼
    const s = 38 * u; let rx = W - p - s; const small = (id, l, fn) => { button(id, l, rx, top, s, s, fn, { fill: '#5a4a6a', size: 17 }); rx -= s + 6 * u; }; small('pause', 'Ⅱ', () => { back = 'play'; mode = 'pause'; }); if (opts.onFull) { const fx0 = rx; small('full', full ? '✕' : '', () => opts.onFull(!full)); if (!full) corners(fx0 + s / 2, top + s / 2, 9 * u); } const dw = 64 * u; button('dex', '도감', rx + s - dw, top, dw, s, () => openDex('play'), { fill: '#2f8a7a', size: 14 });
    // 진행 막대
    const pw = Math.min(W * 0.3, 220 * u), px = W / 2 - pw / 2; if (!portrait) { bar(px, top + 6 * u, pw, 7 * u, (g.p.x + 20) / (g.w * TS - 100), GOLD); icon(heroSprite('idle'), px + pw * Math.min(1, (g.p.x + 20) / (g.w * TS - 100)) - 8 * u, top - 4 * u, 24 * u); }
    // 표지판
    const near = g.ents.find((e) => (e.kind === 'wild' || (e.kind === 'egg' && !e.done)) && !e.s && Math.abs(e.x + 8 - g.p.x - g.p.w / 2) < 26 && Math.abs(e.y - g.p.y - g.p.h) < 40); const sg = !near && g.ents.find((e) => e.kind === 'sign' && e.near); if (sg) bubble(signText(sg.text), (sg.x + 8 - cam.x) * S, (sg.y - 20 - cam.y) * S);
    if (near) { const sp = SPECIES[near.sid]; bubble(`${sp.name} · ${SKILL[sp.skill].name}  ▸ ${touch ? '탑승' : 'E'} 버튼으로 친구 되기`, (near.x + 8 - cam.x) * S, (near.y - 40 - cam.y) * S); }
    if (toast) { const side = W - 336 * u, low2 = portrait || side < 280 * u, w = low2 ? Math.min(W * 0.92, 490 * u) : Math.min(side, 490 * u), ls = wrap(toast.t, 13.5 * u, w - 30 * u), h = ls.length * 19 * u + 16 * u, y = low2 ? 110 * u : 58 * u; ctx.globalAlpha = Math.min(1, toast.d / 20); box(W / 2 - w / 2, y, w, h, 'rgba(251,240,216,0.96)', INK, 2.4 * u); ls.forEach((l, i) => txt(l, W / 2, y + 18 * u + i * 19 * u, 13.5 * u, INK, { align: 'center', out: null })); ctx.globalAlpha = 1; }
    if (card > 0 && mode === 'play') { const a = Math.min(1, card / 25, (131 - card) / 12); ctx.globalAlpha = a; txt(g.stage === 0 ? g.name : `STAGE ${g.stage}  ${g.name}`, W / 2, worldH * 0.4, 32 * u, '#fff', { align: 'center', max: W * 0.9 }); txt(g.sub, W / 2, worldH * 0.4 + 30 * u, 15 * u, '#ffe8b0', { align: 'center' }); ctx.globalAlpha = 1; }
    if (banner) { const d = banner.d, a = Math.min(1, d / 25, (191 - d) / 20), y = worldH * 0.3; ctx.globalAlpha = Math.max(0, a); const w = 150 * u * Math.min(1, (191 - d) / 40); ctx.fillStyle = '#fff'; ctx.fillRect(W / 2 - w, y + 20 * u, w * 2, Math.max(1, u)); txt(banner.t[0], W / 2, y, 26 * u, '#fff', { align: 'center', max: W * 0.9 }); txt(banner.t[1], W / 2, y + 36 * u, 13.5 * u, '#ffe8b0', { align: 'center' }); ctx.globalAlpha = 1; }
    if (touch) controls();
    else if (g.stage === 0 && g.t < 1500) txt('이동 ◀ ▶ / A D    점프 Space    탑승 E    스킬 K    교체 Q    전체화면 F', W / 2, H - 16 * u, 12.5 * u, '#fff', { align: 'center' });
  }
  const signText = (t) => (touch ? t.replace('방향키(◀ ▶)로', '◀ ▶ 버튼으로').replace('E(탑승)', '탑승 버튼').replace('내려서(E)', '내려서(탑승 버튼)').replace('E로 친구에 올라타고 K(스킬)를', '탑승 버튼으로 올라타고 스킬을') : t);
  function bubble(t, x, y) {
    const mw = Math.min(W * 0.8, 330 * u), ls = wrap(t, 13 * u, mw - 20 * u); ctx.font = fontOf(13 * u); const w = Math.max(...ls.map((l) => ctx.measureText(l).width)) + 24 * u, h = ls.length * 18 * u + 14 * u; x = Math.max(w / 2 + 6 * u, Math.min(W - w / 2 - 6 * u, x)); y = Math.max(h + 104 * u, y);
    box(x - w / 2, y - h, w, h, PAPER, INK, 2.2 * u); ls.forEach((l, i) => txt(l, x, y - h + 16 * u + i * 18 * u, 13 * u, INK, { align: 'center', out: null }));
  }
  function controls() {
    const m = mon(g), P = portrait, by = P ? worldH : 0; if (P) { ctx.fillStyle = '#241a30'; ctx.fillRect(0, worldH, W, H - worldH); ctx.fillStyle = '#3a2c4a'; ctx.fillRect(0, worldH, W, 4 * u); for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(255,255,255,0.03)'; ctx.fillRect((i * 97 * u) % W, worldH + 10 * u + ((i * 53 * u) % (H - worldH)), 6 * u, 6 * u); } }
    const a = P ? 1 : 0.72, pad2 = P ? 14 * u : 18 * u, d = P ? 74 * u : 70 * u, j = P ? 92 * u : 86 * u, sm = P ? 66 * u : 62 * u; ctx.globalAlpha = a;
    const midY = P ? by + (H - by) / 2 : H - pad2 - d; const ly = P ? midY - d / 2 + 14 * u : midY;
    button('L', '◀', pad2, ly, d, d, null, { fill: '#5a4a6a', size: 26 }); button('R', '▶', pad2 + d + 10 * u, ly, d, d, null, { fill: '#5a4a6a', size: 26 });
    const jx = W - pad2 - j, jy = P ? by + (H - by) - j - 18 * u : H - pad2 - j; button('J', '점프', jx, jy, j, j, () => { press.jump = true; }, { fill: RED, size: 19 });
    const cd = g.p.cd, sk = m ? SKILL[SPECIES[m.sid].skill] : null; button('K', m ? '' : '스킬', jx - sm - 10 * u, jy + j - sm, sm, sm, () => { press.skill = true; }, { fill: m && g.p.ride && cd <= 0 ? '#2f8a7a' : '#4a4258', size: m ? 22 : 14, sub: m ? (cd > 0 ? `${(cd / 60).toFixed(1)}초` : '스킬') : undefined }); if (m) icon(ICON(SPECIES[m.sid].skill), jx - sm - 10 * u + sm / 2 - 13 * u, jy + j - sm + sm * 0.14, 26 * u);
    button('E', g.p.ride ? '내리기' : '탑승', jx + (j - sm) / 2 + (P ? 0 : 6 * u), jy - sm - 8 * u + (P ? 6 * u : 0), sm, sm * 0.86, () => { press.ride = true; }, { fill: '#c8862a', size: 14 }); if (g.team.length > 1) button('S', '교체', jx - sm - 10 * u, jy + j - sm - sm * 0.86 - 10 * u, sm, sm * 0.86, () => { press.swap = true; }, { fill: '#4a6ab0', size: 14 });
    ctx.globalAlpha = 1;
  }

  // ───────── 화면: 실시간 대결 ─────────
  const MODE_NAME = { royal: '배틀로얄', duel: '일대일 대결', dodge: '장애물 피하기 대결', race: '달리기 대결' };
  const HOW = { royal: ['마지막까지 남는 하나가 이겨요. 폭풍 밖은 위험!', '쓰러져도 다른 친구가 한 번 이어 싸워요'], duel: ['붉은 자리는 곧 공격이 떨어지는 곳!', '구르는 동안에는 맞지 않아요'], dodge: ['하트 3개, 더 오래 버티면 이겨요', '붉은 자리를 벗어나거나 굴러서 피해요'], race: ['뛰어넘으면 기운 +1, 3칸이면 질주!', '줄을 바꿔 장애물을 피해요'] };
  function startFight(o) {
    const area = areaAt(g, Math.floor(o.x / TS)); b = o.fight === 'race' ? startRace(g, o, area, () => rand(g)) : startArena(g, o, area, () => rand(g)); for (const f of b.fs || [b.foe]) if (!f.me) mark('seen', f.sid);
    mode = 'battle'; fade = 24; bfx = []; stop = 0; shake = 0; fcam = { x: 0, y: 0 }; for (const k in press) press[k] = false; keys.clear(); sfx('battle'); playBgm(b.mode === 'race' ? 'race' : b.mode === 'dodge' ? 'chase' : o.boss ? 'boss' : 'battle');
  }
  const FXN = { bite: 'hit', hurt: 'hit', guard: 'sk_shield', ko: 'poof', land: 'dust', boom: 'rock', heal: 'heal', flap: 'puff', break: 'rock', chip: 'dust', dig: 'dust', mount: 'poof', el_fire: 'burst', el_ice: 'sk_freeze', el_poison: 'sk_bounce', el_water: 'sk_surf', el_thunder: 'sk_blink', el_wind: 'sk_glide', el_earth: 'sk_quake', el_grass: 'leaf' };
  function fightEvents() {
    const heard = new Set(); for (const e of b.ev) { if (!heard.has(e.name)) { heard.add(e.name); sfx(e.name); } let { x, y } = e; if (e.r && b.top != null && b.mode === 'race') { x = e.r.x; y = b.top + 20 + e.r.ly * 27 - e.r.y; } const n = FXN[e.name] || (e.name.startsWith('sk_') ? e.name : ''); if (n && x != null) addFx(bfx, { name: n, x, y, face: 1 }); if (e.me && ['bite', 'hurt'].includes(e.name)) { shake = 12; stop = 3; } if (e.me && e.name.startsWith('el_')) { shake = 13; stop = 3; } if (e.big && !e.me && !e.soft) stop = Math.max(stop, 2); if (e.name === 'boom' && e.big) shake = 16; if (e.name === 'roar') shake = 24; if (e.name === 'ult') shake = 16; if (e.name === 'ko') { stop = e.foe ? 14 : 4; shake = e.foe || e.me ? 18 : 6; } }
    b.ev = [];
  }
  function fightInput() {
    const hold = (id) => [...ptrs.values()].some((p) => p.id === id), k = (...a) => a.some((c) => keys.has(c)); let mx = (k('ArrowRight') ? 1 : 0) - (k('ArrowLeft') ? 1 : 0), my = (k('ArrowDown') ? 1 : 0) - (k('ArrowUp') ? 1 : 0); for (const p of ptrs.values()) if (p.id === 'STICK') { mx = (p.x - p.x0) / (44 * u); my = (p.y - p.y0) / (44 * u); }
    const I = { mx: Math.max(-1, Math.min(1, mx)), my: Math.max(-1, Math.min(1, my)), fire: k('KeyQ', 'Space', 'KeyJ') || hold('fa'), skill: !!press.skill, roll: !!press.roll, ult: !!press.ult, swap: !!press.swap, up: !!press.up, down: !!press.down, jump: !!press.fjump, boost: !!press.skill }; for (const a in press) press[a] = false; return I;
  }
  function updateFight() {
    stepFx(bfx); if (stop > 0) { stop--; return; } const I = botI || fightInput(); if (b.mode === 'race') stepRace(b, I); else stepArena(g, b, I); fightEvents(); const mini = b.mode === 'race' || b.mode === 'dodge';
    if (b.phase === 'win' && b.pt > 84) { b.phase = 'choice'; b.pt = 0; }
    if (b.phase === 'eat' && b.pt > 110) return wonFight(b.how);
    if (b.phase === 'lose') { if (mini) { if (b.pt === 2) { g.hearts--; save(); } if (b.pt > 90 && g.hearts <= 0) { b = null; mode = 'retry'; tick = 0; stopBgm(); } } else if (b.pt > 170) { lost = { foe: b.foe.sid, me: b.me.sid, stage: g.stage, eaten: g.eaten, mech: b.mech }; store(SAVE_KEY, null); b = null; mode = 'over'; tick = 0; stopBgm(); } return; }
    if (b.final && b.phase === 'choice') {
      const king = b.final === 'king'; play(king ? 'k_choice' : 'w_choice'); sc.onPick = (k) => {
        const good = k === 'spare' || k === 'free'; if (!good) { devour(g, b, 'power'); mark('ate', b.foe.sid); sfx('eat'); } else { g.wins++; } mark('got', b.foe.sid); trainerDone(g, b.entId); const id = b.entId; g.ents[id].stay = true; b = null; fade = 24; ending = king ? (good ? 'dawn' : 'crown') : good ? 'true' : 'cold'; dex.ends[ending] = 1; store(DEX_KEY, dex); if (!king) g.path = ending;
        play(`end_${ending}`, () => { g.p.freeze = 9999; g.ev.push({ type: 'clear' }); events(); });
      };
    }
  }
  function wonFight(how) {
    const id = b.entId, sid = b.foe.sid; mark('ate', sid); mark('got', sid); trainerDone(g, id); if (how === 'ride') { addMon(g, sid); say(`${SPECIES[sid].name}, 새 탈것이 됐어요! ${SKILL[SPECIES[sid].skill].name}`, 260); } else { g.cur = Math.min(b.me.idx, g.team.length - 1); say('힘을 흡수했어요! 이제 길이 열렸어요.', 200); }
    const o = g.ents[id]; b = null; mode = 'play'; fade = 20; music(); save(); if (o.post) { o.stay = true; play(o.post, () => { o.stay = false; o.s = 0; }); }
  }
  function drawFight() {
    const race = b.mode === 'race', cy = portrait ? (touch ? 0.42 : 0.5) : 0.54; if (race) drawRace(lx, VW, VH, g, b, bfx, { cy: portrait ? 0.46 : 0.5 }); else drawArena(lx, VW, VH, g, b, fcam, bfx, { cy: touch ? cy : cy - 0.06, foot: touch ? 0 : (70 * u) / S });
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); const q = shake > 0 ? (shake % 4 < 2 ? 1 : -1) * (shake > 10 ? 2 : 1) * S : 0; ctx.drawImage(low, q, shake > 6 ? -q / 2 : 0, VW * S, VH * S); if (mode !== 'battle') return;
    if (!race) for (const p of b.pops) txt(p.text, (p.x - b.ox) * S, (p.y - b.oy - (p.t < 10 ? p.t : 10 + p.t * 0.1)) * S, (p.big ? 26 : p.me ? 20 : 17) * u, p.me ? '#ff9c8c' : p.big ? GOLD : '#fff', { align: 'center' }); else for (const p of b.pops) txt(p.text, (b.me.x - b.cam) * S, (b.top + b.me.ly * 27 - 34 - p.t * 0.3) * S, 16 * u, GOLD, { align: 'center' });
    fightHud(race);
  }
  function fightHud(race) {
    const M = b.me, F = b.foe, ms = SPECIES[M.sid], fs = SPECIES[F.sid], p = 8 * u, intro = b.phase === 'intro', cw = Math.min(W * 0.42, 210 * u);
    if (race) { // 진행 막대
      const w = Math.min(W - 24 * u, 420 * u), x = W / 2 - w / 2, y = p + 16 * u; box(x - 8 * u, y - 14 * u, w + 16 * u, 34 * u, 'rgba(30,20,38,0.82)', 'rgba(30,20,38,0.95)', 2 * u); bar(x, y, w, 7 * u, M.x / b.len, GOLD); for (const [r, c] of [[F, 1], [M, 0]]) icon(monsterCanvas(r.sid), x + w * Math.min(1, r.x / b.len) - 12 * u, y - (c ? 13 : 7) * u, 24 * u); txt(M.x >= F.x ? '1등' : '2등', W / 2, y + 40 * u, 20 * u, M.x >= F.x ? GOLD : '#fff', { align: 'center' });
      txt('기운', p + 4 * u, y + 40 * u, 12 * u, '#fff'); for (let i = 0; i < 6; i++) { ctx.fillStyle = INK; ctx.fillRect(p + (34 + i * 14) * u, y + 34 * u, 12 * u, 12 * u); ctx.fillStyle = i < M.en ? (M.en >= 3 ? TEAL : GOLD) : '#5a4e64'; ctx.fillRect(p + (36 + i * 14) * u, y + 36 * u, 8 * u, 8 * u); }
    } else {
      const pips = touch && b.mode !== 'dodge' ? 12 : 0; box(p, p, cw, (48 + pips) * u, 'rgba(30,20,38,0.84)', ELEMENTS[ms.el].color, 2 * u); if (pips) stackBar(p + 10 * u, p + 47 * u, cw - 20 * u, 7 * u); icon(monsterCanvas(M.sid), p + 5 * u, p + 6 * u, 36 * u); txt(ms.name, p + 46 * u, p + 13 * u, 12.5 * u, '#fff', { out: null, max: cw - 56 * u });
      if (b.mode === 'dodge') for (let i = 0; i < 3; i++) icon(item(i < M.hp ? 'heart' : 'heart0'), p + 46 * u + i * 22 * u, p + 23 * u, 17 * u); else { bar(p + 46 * u, p + 21 * u, cw - 56 * u, 10 * u, M.hp / M.max, M.hp / M.max > 0.5 ? '#5ac85a' : M.hp / M.max > 0.25 ? '#ffb82a' : '#ff4a3a'); const k = 1 - M.sk / SK_CD[M.kind]; bar(p + 46 * u, p + 34 * u, cw - 56 * u, 7 * u, k, M.sk <= 0 ? TEAL : '#5a7aa0'); }
      const x = W - p - cw; box(x, p, cw, 48 * u, 'rgba(30,20,38,0.84)', b.boss ? RED : 'rgba(30,20,38,0.95)', 2 * u); icon(monsterCanvas(F.sid), x + cw - 41 * u, p + 6 * u, 36 * u); txt(b.trainer || '', x + 10 * u, p + 13 * u, 12.5 * u, b.boss ? '#ffc0a0' : '#fff', { out: null, max: cw - 56 * u });
      if (b.mode === 'dodge') for (let i = 0; i < 3; i++) icon(item(i < F.hp ? 'heart' : 'heart0'), x + 10 * u + i * 22 * u, p + 23 * u, 17 * u); else { bar(x + 10 * u, p + 21 * u, cw - 56 * u, 10 * u, F.hp / F.max, '#ff6a4a'); txt(`${fs.name} · ${ELEMENTS[fs.el].name}`, x + 10 * u, p + 38 * u, 10 * u, '#cfc4dc', { out: null, weight: 400, max: cw - 56 * u }); }
      const my = p + (portrait ? 70 + pips : 14) * u; if (b.mode === 'royal') { const n = alive(b), w = 118 * u; box(W / 2 - w / 2, my - 12 * u, w, 26 * u, 'rgba(30,20,38,0.84)', INK, 2 * u); txt(`남은 스톤몬 ${n}`, W / 2, my + 1 * u, 13 * u, n <= 3 ? GOLD : '#fff', { align: 'center', out: null }); } if (b.mode === 'dodge') txt(b.left > 0 ? `${Math.ceil(b.left / 60)}초` : '마지막 승부!', W / 2, my + 2 * u, 20 * u, GOLD, { align: 'center' });
      if (b.mode === 'royal' && !intro) { // 작은 지도
        const r = 31 * u, cx = W - p - r, cy2 = p + 58 * u + r, k = (r * 1.8) / b.w; ctx.globalAlpha = 0.8; ctx.fillStyle = INK; ctx.fillRect(cx - r, cy2 - r * 0.78, r * 2, r * 1.56); ctx.globalAlpha = 1; const X = (v) => cx + (v - b.w / 2) * k, Y = (v) => cy2 + (v - b.h / 2) * k; ctx.save(); ctx.beginPath(); ctx.rect(cx - r, cy2 - r * 0.78, r * 2, r * 1.56); ctx.clip(); ctx.lineWidth = Math.max(1, 1.4 * u); ctx.strokeStyle = '#ff8c5c'; ctx.beginPath(); ctx.arc(X(b.ring.x), Y(b.ring.y), b.ring.r * k, 0, 6.3); ctx.stroke(); if (b.ring.show) { ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(X(b.ring.tx), Y(b.ring.ty), b.ring.tr * k, 0, 6.3); ctx.stroke(); } for (const f of b.fs) if (!f.out && !f.hide) { const z = (f.me || f.boss ? 5 : 3) * u; ctx.fillStyle = f.me ? '#7cf0ff' : f.boss ? '#ff5a4a' : '#ffe08c'; ctx.fillRect(X(f.x) - z / 2, Y(f.y) - z / 2, z, z); } ctx.restore();
        b.feed.forEach((f, i) => { ctx.globalAlpha = Math.min(1, (240 - f.t) / 40); txt(`${f.a} ▸ ${f.b}`, p + 4 * u, p + (64 + pips + i * 17) * u, 11.5 * u, f.me ? GOLD : f.lost ? '#ff8c7c' : '#fff', { max: W * 0.42 }); ctx.globalAlpha = 1; });
      }
    }
    if (intro) { // 시작 안내
      const a = Math.min(1, b.pt / 14), y = H * (portrait ? 0.3 : 0.27), brawl = !race && b.mode !== 'dodge', ex = brawl && !touch ? 21 : 0; ctx.globalAlpha = a; ctx.fillStyle = 'rgba(12,8,24,0.68)'; ctx.fillRect(0, y - 34 * u, W, (118 + ex) * u); ctx.fillStyle = GOLD; ctx.fillRect(0, y - 34 * u, W, 2 * u); ctx.fillRect(0, y + (82 + ex) * u, W, 2 * u); txt(`${MODE_NAME[b.mode]}${b.mode === 'royal' ? ` · ${b.count}마리` : ''}`, W / 2, y - 6 * u, 27 * u, GOLD, { align: 'center', max: W * 0.94 }); HOW[b.mode].forEach((t, i) => txt(t, W / 2, y + (25 + i * 20) * u, 13.5 * u, '#fff', { align: 'center', max: W * 0.94 })); if (brawl) txt(`${touch ? '공격을' : 'Q를'} ${ULT_MAX}번 맞히면 필살기 「${ULTS[M.sid].name}」`, W / 2, y + 66 * u, 13.5 * u, '#ffe08c', { align: 'center', max: W * 0.94 }); if (!touch) txt(race ? '줄 바꾸기 ▲ ▼    점프 Q    질주 W' : b.mode === 'dodge' ? '움직이기 방향키    구르기 E' : `움직이기 방향키    공격 Q    기술 W    구르기 E    필살기 R${g.team.length > 1 ? '    교체 D' : ''}`, W / 2, y + (67 + ex) * u, 12 * u, '#cfc4dc', { align: 'center', max: W * 0.94 }); ctx.globalAlpha = 1;
      if (race && b.msg) txt(b.msg, W / 2, H * 0.62, 60 * u, '#fff', { align: 'center' });
    } else if (b.msg && (b.mt > 0 || ['win', 'lose'].includes(b.phase)) && !(b.phase === 'lose' && b.pt > 80)) txt(b.msg, W / 2, portrait ? Math.max(H * 0.24, 170 * u) : H * 0.27, (b.mt > 900 ? 30 : 19) * u, b.phase === 'lose' ? '#ff8c7c' : GOLD, { align: 'center', max: W * 0.94 });
    if (b.phase === 'fight' || intro) { const s = 34 * u; button('pause', 'Ⅱ', portrait ? W - p - s : W / 2 + (b.mode === 'royal' ? 66 : race ? 60 : 46) * u, portrait ? p + (race ? 44 : b.mode === 'royal' ? 112 : 56) * u : race ? p + 40 * u : p, s, s * 0.86, () => { mode = 'pause'; }, { fill: '#5a4a6a', size: 14 }); if (touch) fightPad(race); else if (!race) skillBar(); if (b.cut) cutIn(); }
    const bh = Math.min(H * 0.34, 132 * u), y0 = H - bh, gx = 16 * u, gw = W - 32 * u;
    if (b.phase === 'choice' && !b.final) {
      box(6 * u, y0, W - 12 * u, bh - 6 * u, '#3a2a48', INK, 3 * u); txt(`${josa(fs.name, '을/를')} 잡아먹자! 어떻게 쓸까?`, W / 2, y0 + 20 * u, 14 * u, '#fff', { align: 'center', out: null, max: W - 40 * u }); const w = (gw - 8 * u) / 2, gy = y0 + 36 * u, gh = bh - 50 * u, have = g.team.some((m) => m.sid === F.sid); button('c1', `${touch ? '' : '1 '}힘 흡수하기`, gx, gy, w, gh, () => devour(g, b, 'power'), { fill: RED, sub: `모든 친구 힘 +10%${fs.el !== ms.el ? ` · ${ELEMENTS[fs.el].name} 기술 배움` : ''}` }); button('c2', `${touch ? '' : '2 '}탈것으로 삼기`, gx + w + 8 * u, gy, w, gh, () => devour(g, b, 'ride'), { fill: '#2f8a7a', off: have, sub: have ? '이미 함께하는 친구' : `${SKILL[fs.skill].name} · 필살기 ${ULTS[F.sid].name}` }); if (have) btns.pop();
    } else if (b.phase === 'eat') { box(6 * u, y0, W - 12 * u, bh - 6 * u, '#3a2a48', INK, 3 * u); txt(b.pt < 60 ? '냠… 냠…' : b.how === 'power' ? `${ms.name}, 더 강해졌다!` : `${fs.name}의 힘이 돌알에 깃들었다!`, W / 2, y0 + bh / 2, 19 * u, GOLD, { align: 'center', max: gw }); }
    if (b.phase === 'lose' && (race || b.mode === 'dodge') && b.pt > 80 && g.hearts > 0) { const w = Math.min(W * 0.8, 270 * u); ctx.fillStyle = 'rgba(12,8,24,0.55)'; ctx.fillRect(0, 0, W, H); txt(b.msg, W / 2, H * 0.32, 26 * u, '#ff8c7c', { align: 'center', max: W * 0.94 }); txt(`하트를 하나 잃었어요. 남은 하트 ${g.hearts}개`, W / 2, H * 0.32 + 32 * u, 14 * u, '#fff', { align: 'center' }); button('fr', '다시 도전', W / 2 - w / 2, H * 0.32 + 56 * u, w, 50 * u, () => startFight(g.ents[b.entId]), { fill: RED, size: 18 }); } else if (b.phase === 'lose' && !race && b.mode !== 'dodge') jaws(Math.max(0, (b.pt - 80) / 90));
  }
  function fightPad(race) { // 휴대폰: 왼손 조이스틱, 오른손 버튼
    const P = portrait, pad2 = 16 * u, big = (P ? 88 : 84) * u, sm = (P ? 64 : 60) * u, by = H - pad2 - (P ? 22 * u : 0); ctx.globalAlpha = 0.78;
    if (race) { const d = 74 * u; button('ru', '▲', pad2, by - d * 2 - 10 * u, d * 1.2, d, () => { press.up = true; }, { fill: '#5a4a6a', size: 24 }); button('rd', '▼', pad2, by - d, d * 1.2, d, () => { press.down = true; }, { fill: '#5a4a6a', size: 24 }); button('rj', '점프', W - pad2 - big, by - big, big, big, () => { press.fjump = true; }, { fill: RED, size: 19 }); button('rb', '질주', W - pad2 - big - sm - 10 * u, by - sm, sm, sm, () => { press.skill = true; }, { fill: b.me.en >= 3 ? '#2f8a7a' : '#4a4258', size: 15, sub: `${Math.min(3, b.me.en)}/3` }); ctx.globalAlpha = 1; return; }
    const st = [...ptrs.values()].find((p) => p.id === 'STICK'), cx = st ? st.x0 : pad2 + 62 * u, cy = st ? st.y0 : by - 62 * u, dx = st ? st.x - st.x0 : 0, dy = st ? st.y - st.y0 : 0, l = Math.max(1, Math.hypot(dx, dy) / (44 * u)); for (const [r, c] of [[58, 'rgba(255,255,255,0.16)'], [54, 'rgba(30,20,38,0.42)']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r * u, 0, 6.3); ctx.fill(); } ctx.fillStyle = '#e8dcf4'; ctx.beginPath(); ctx.arc(cx + dx / l, cy + dy / l, 25 * u, 0, 6.3); ctx.fill(); ctx.fillStyle = '#5a4a6a'; ctx.beginPath(); ctx.arc(cx + dx / l, cy + dy / l, 21 * u, 0, 6.3); ctx.fill();
    const M = b.me, jx = W - pad2 - big, jy = by - big; const roll = (x, y, s) => button('fc', '구르기', x, y, s, s, () => { press.roll = true; }, { fill: M.rollCd <= 0 ? '#c8862a' : '#6a5a4a', size: 14 }); if (b.mode === 'dodge') { roll(jx, jy, big); ctx.globalAlpha = 1; return; }
    const ready = M.ult >= ULT_MAX, ry = jy - sm * 2 - 18 * u; if (ready) { ctx.globalAlpha = 0.5 + Math.sin(b.t / 6) * 0.3; ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(jx + big - sm / 2, ry + sm / 2, sm * 0.72, 0, 6.3); ctx.fill(); ctx.globalAlpha = 0.95; } button('fe', '', jx + big - sm, ry, sm, sm, () => { press.ult = true; }, { fill: ready ? '#7c3cc8' : '#4a4258', size: 14, sub: ready ? '필살기' : `${M.ult}/${ULT_MAX}` }); icon(glyph(ULTS[M.sid].look, M.el) || ICON('ult'), jx + big - sm / 2 - 12 * u, ry + sm * 0.13, 24 * u); ctx.globalAlpha = 0.78;
    button('fa', '공격', jx, jy, big, big, null, { fill: RED, size: 20 }); button('fb', '', jx - sm - 10 * u, jy + big - sm, sm, sm, () => { press.skill = true; }, { fill: M.sk <= 0 ? '#2f8a7a' : '#4a4258', size: 20, sub: M.sk > 0 ? `${(M.sk / 60).toFixed(1)}초` : '기술' }); icon(ICON(M.kind), jx - sm - 10 * u + sm / 2 - 12 * u, jy + big - sm + sm * 0.13, 24 * u); roll(jx + big - sm, jy - sm - 8 * u, sm); if (g.team.length > 1) button('fd', '교체', jx - sm - 10 * u, jy + big - sm * 2 - 8 * u, sm, sm, () => { press.swap = true; }, { fill: '#4a6ab0', size: 14 }); ctx.globalAlpha = 1;
  }
  // 필살기 스택: 칸 수 = 필요한 Q 적중 수. 다 차면 반짝인다
  function stackBar(x, y, w, h) {
    const M = b.me, n = ULT_MAX, full = M.ult >= n, g1 = Math.max(1, Math.round(1.5 * u)), cw = (w - g1 * (n + 1)) / n, q = b.nope > 0 ? (b.nope % 6 < 3 ? 2 : -2) * u : 0; ctx.fillStyle = INK; ctx.fillRect(Math.round(x + q), Math.round(y), Math.round(w), Math.round(h));
    for (let i = 0; i < n; i++) { ctx.fillStyle = i < M.ult ? (full ? (Math.floor(b.t / 5) % n === i ? '#ffffff' : GOLD) : colorOf(M.el)) : '#4a3e54'; ctx.fillRect(Math.round(x + q + g1 + i * (cw + g1)), Math.round(y + g1), Math.ceil(cw), Math.round(h - g1 * 2)); }
  }
  function skillBar() { // PC: 화면 아래 QWER 칸
    const M = b.me, s = 44 * u, big = 54 * u, gap = 7 * u, y1 = H - 12 * u; const slot = (key, name, ic, x, z, k, o = {}) => { // k: 0(방금 씀)~1(준비)
      const y = y1 - z, on = k >= 1; box(x, y, z, z, on ? o.fill || '#3c5c54' : '#3a3048', o.edge || (on ? '#e8dcf4' : INK), 2 * u); ctx.globalAlpha = on ? 1 : 0.55; const i = z * 0.54; icon(ic, x + z / 2 - i / 2, y + z * 0.14, i); ctx.globalAlpha = 1; if (!on) { ctx.fillStyle = 'rgba(12,8,24,0.6)'; const h = (z - 8 * u) * (1 - k); ctx.fillRect(Math.round(x + 4 * u), Math.round(y + 4 * u), Math.round(z - 8 * u), Math.round(h)); if (o.left) txt(o.left, x + z / 2, y + z * 0.42, 14 * u, '#fff', { align: 'center' }); }
      txt(name, x + z / 2, y + z - 9 * u, 9.5 * u, '#fff', { align: 'center', max: z - 6 * u }); const kw = 17 * u; box(x - 4 * u, y - 7 * u, kw, kw, o.hot ? GOLD : PAPER, INK, 1.4 * u); txt(key, x - 4 * u + kw / 2, y - 7 * u + kw / 2 + u, 11 * u, INK, { align: 'center', out: null }); };
    const sec = (v) => (v > 0 ? (v / 60).toFixed(1) : ''), roll = (x) => slot('E', '구르기', ICON('roll'), x, s, 1 - M.rollCd / 52, { fill: '#8a5c20' }); if (b.mode === 'dodge') { roll(W / 2 - s / 2); return; }
    const two = g.team.length > 1, w = s * 3 + big + gap * 3 + (two ? s * 0.8 + gap * 2 : 0); let x = W / 2 - w / 2; const x0 = x, ready = M.ult >= ULT_MAX;
    slot('Q', '공격', ICON('atk'), x, s, 1, { fill: keys.has('KeyQ') || keys.has('Space') ? '#c8462a' : '#8a3428' }); x += s + gap; slot('W', SKILL[M.kind].name, ICON(M.kind), x, s, 1 - M.sk / SK_CD[M.kind], { fill: '#2f6c62', left: sec(M.sk) }); x += s + gap; roll(x); x += s + gap;
    const el = colorOf(M.el); slot('R', '필살기', glyph(ULTS[M.sid].look, M.el) || ICON('ult'), x, big, Math.min(1, M.ult / ULT_MAX), { fill: '#5c3c8c', edge: ready ? (b.t % 20 < 10 ? '#ffffff' : GOLD) : undefined, hot: ready, left: `${M.ult}/${ULT_MAX}` }); const rx = x + big; x = rx + gap * 2; if (two) slot('D', '교체', ICON('swap'), x, s * 0.8, 1 - (b.swapCd > 0 ? b.swapCd / 90 : 0), { fill: '#3c5490' });
    stackBar(x0, y1 - big - 15 * u, rx - x0, 9 * u); if (ready) txt(`R  ${ULTS[M.sid].name}`, x0 + (rx - x0) / 2, y1 - big - 27 * u, 13 * u, b.t % 40 < 20 ? GOLD : el, { align: 'center' });
  }
  function cutIn() { // 필살기를 쓰는 순간: 잠깐 멈추고 이름을 띄운다
    const c = b.cut, k = Math.min(1, c.t / 9), o = Math.min(1, (c.n - c.t) / 7), h = 92 * u * Math.min(k, o), y = H * 0.42, col = colorOf(c.el); ctx.fillStyle = `rgba(8,4,18,${0.55 * Math.min(k, o)})`; ctx.fillRect(0, 0, W, H); if (h < 4) return; ctx.save(); ctx.beginPath(); ctx.rect(0, y - h / 2, W, h); ctx.clip(); ctx.fillStyle = '#1c1024'; ctx.fillRect(0, y - h / 2, W, h);
    for (let i = 0; i < 26; i++) { ctx.globalAlpha = 0.25 + (i % 4) * 0.16; ctx.fillStyle = i % 5 ? col : '#ffffff'; const lw = (90 + (i % 5) * 60) * u, X = W - (((c.t * (16 + (i % 6) * 5) * u + i * 173 * u) % (W + lw * 2)) - lw) - lw; ctx.fillRect(Math.round(X), Math.round(y - 46 * u + ((i * 37) % 92) * u), Math.round(lw), Math.round((1 + (i % 3)) * 1.5 * u)); } ctx.globalAlpha = 1;
    const z = 104 * u, sx = W / 2 - Math.min(W * 0.36, 250 * u) + (1 - k) * -W * 0.4 + c.t * 0.5 * u; ctx.save(); ctx.beginPath(); ctx.arc(sx, y, 56 * u, 0, 6.3); ctx.globalAlpha = 0.5; ctx.fillStyle = col; ctx.fill(); ctx.restore(); icon(monsterCanvas(c.sid, { frame: c.t % 10 < 5 ? 1 : 0 }), sx - z / 2, y - z / 2, z); const tx = Math.min(sx + 66 * u, W * 0.5), tw = W - tx - 10 * u + (1 - k) * 0; txt(SPECIES[c.sid].name, tx + (1 - k) * W * 0.4, y - 20 * u, 14 * u, '#ffe8b0', { max: tw }); txt(c.name, tx + (1 - k) * W * 0.4, y + 9 * u, 27 * u, '#ffffff', { max: tw }); ctx.restore(); ctx.fillStyle = col; ctx.fillRect(0, y - h / 2 - 3 * u, W, 3 * u); ctx.fillRect(0, y + h / 2, W, 3 * u);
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
    txt('스톤몬 도감', 16 * u, 26 * u, 21 * u, GOLD); txt(`발견 ${n('seen')}  ·  친구 ${n('got')}  ·  포식 ${n('ate')}  /  150종`, 16 * u, 52 * u, 12.5 * u, '#fff', { max: W - 32 * u }); txt(`모험에서 ${APPEARING.length}종을 모두 만날 수 있어요. 배틀로얄에 끼어드는 친구도 있어요`, 16 * u, 72 * u, 11.5 * u, '#cfc4dc', { out: null, weight: 400, max: W - 32 * u }); button('x', '닫기', W - 74 * u, 10 * u, 64 * u, 36 * u, () => { mode = back; }, { fill: '#5a4a6a', size: 14 });
    for (let i = 0; i < G.per; i++) { const sp = DEX[dexPage * G.per + i]; if (!sp) break; const x = 10 * u + (i % G.c) * G.cw, y = G.top + Math.floor(i / G.c) * G.ch, w = G.cw - 6 * u, h = G.ch - 6 * u, seen = dex.seen[sp.id], got = dex.got[sp.id]; box(x, y, w, h, got ? '#f6e6c0' : seen ? '#cdbfa8' : '#4a3c58', got ? ELEMENTS[sp.el].color : INK, 2 * u); const k = Math.min(w, h - 26 * u) * 0.92; icon(monsterCanvas(sp.id, { silhouette: !seen }), x + w / 2 - k / 2, y + 4 * u + (h - 26 * u - k) / 2, k); txt(`${String(sp.id).padStart(3, '0')}`, x + 7 * u, y + 11 * u, 9.5 * u, seen ? '#6a4a3a' : '#a898b8', { out: null }); if (dex.ate[sp.id]) icon(item('stone'), x + w - 19 * u, y + 6 * u, 12 * u); txt(seen ? sp.name : appears.has(sp.id) ? '???' : '준비 중', x + w / 2, y + h - 14 * u, 11 * u, seen ? INK : '#c8b8d8', { align: 'center', out: null, max: w - 8 * u }); btns.push({ id: `d${sp.id}`, x, y, w, h, fn: () => { dexSel = sp.id; sfx('ok'); } }); }
    const by = H - 46 * u; button('prev', '◀ 이전', 12 * u, by, 92 * u, 38 * u, () => dexMove(-1), { fill: '#5a4a6a', size: 14 }); button('next', '다음 ▶', W - 104 * u, by, 92 * u, 38 * u, () => dexMove(1), { fill: '#5a4a6a', size: 14 }); txt(`${dexPage + 1} / ${G.pages}`, W / 2, by + 19 * u, 14 * u, '#fff', { align: 'center' });
    if (dexSel) dexDetail(DEX[dexSel - 1]);
  }
  function dexDetail(sp) {
    btns = []; ctx.fillStyle = 'rgba(18,10,26,0.72)'; ctx.fillRect(0, 0, W, H); const w = Math.min(W - 24 * u, 440 * u), h = Math.min(H - 20 * u, 330 * u), x = W / 2 - w / 2, y = H / 2 - h / 2, seen = dex.seen[sp.id], known = seen || appears.has(sp.id); btns.push({ id: 'bg', x: 0, y: 0, w: W, h: H, fn: () => { dexSel = 0; } }); box(x, y, w, h, PAPER, ELEMENTS[sp.el].color, 4 * u); const k = Math.min(116 * u, h * 0.4);
    ctx.fillStyle = '#e8d8b4'; ctx.fillRect(x + 18 * u, y + 18 * u, k, k); icon(monsterCanvas(sp.id, { silhouette: !seen, frame: Math.floor(tick / 28) % 2 }), x + 18 * u, y + 18 * u, k); const tx = x + 30 * u + k, tw = w - k - 46 * u; txt(`No.${String(sp.id).padStart(3, '0')}`, tx, y + 28 * u, 12 * u, '#8a7a6a', { out: null }); txt(seen ? sp.name : '???', tx, y + 50 * u, 20 * u, INK, { out: null, max: tw }); txt(`${ELEMENTS[sp.el].icon} ${ELEMENTS[sp.el].name} 속성 · ${'★'.repeat(sp.tier)}`, tx, y + 74 * u, 12.5 * u, '#5a4a3a', { out: null, max: tw }); txt(`${sp.gen === 1 ? '1편에서 온 스톤몬' : '2편 신규 스톤몬'}`, tx, y + 94 * u, 11.5 * u, '#8a7a6a', { out: null, weight: 400 }); if (dex.ate[sp.id]) txt('포식함', tx, y + 113 * u, 12 * u, RED, { out: null });
    let cy = y + 34 * u + k; const line = (t, c, s = 12.5, wt = 400) => { for (const l of wrap(t, s * u, w - 40 * u, wt)) { if (cy < y + h - 54 * u) txt(l, x + 20 * u, cy, s * u, c, { out: null, weight: wt }); cy += (s + 6) * u; } };
    if (seen) { line(`${SKILL[sp.skill].icon} 탈것 스킬  ${SKILL[sp.skill].name}`, INK, 13.5, 700); line(SKILL[sp.skill].desc, '#5a4a3a'); line(`🌟 대결 필살기  ${ULTS[sp.id].name}`, INK, 13.5, 700); const r = rideStat(sp.id); line(`체력 ${sp.base.hp} · 공격 ${sp.base.atk} · 방어 ${sp.base.def} · 달리기 ${r.speed.toFixed(1)}`, '#5a4a3a'); line(sp.desc, INK); } else line(known ? '아직 만나지 못했어요. 모험 길이나 조련사에게서 만날 수 있어요.' : '이 스톤몬은 도감 자료까지 준비됐어요. 다음 업데이트의 모험에서 만나요.', '#5a4a3a', 13);
    const by = y + h - 48 * u, bw = (w - 48 * u) / 3; button('dp', '◀', x + 16 * u, by, bw, 36 * u, () => dexMove(-1), { fill: '#5a4a6a' }); button('dc', '닫기', x + 24 * u + bw, by, bw, 36 * u, () => { dexSel = 0; }, { fill: RED, size: 14 }); button('dn', '▶', x + 32 * u + bw * 2, by, bw, 36 * u, () => dexMove(1), { fill: '#5a4a6a' });
  }

  // ───────── 화면: 제목 · 멈춤 · 끝 ─────────
  // 제목 화면: 실제 필드와 같은 그림으로 끝없이 걷는다. 진짜 결말을 보면 봄이 온 숲으로 바뀐다
  let tg = null;
  function titleWorld() { const id = dex.ends.true ? 'mother' : 'snow'; if (tg && tg.areas[0].id === id) return tg; const w = 900, tiles = new Uint8Array(w * ROWS); for (let x = 0; x < w; x++) for (let y = 15; y < ROWS; y++) tiles[y * w + x] = 1; tg = { w, tiles, areas: [{ x: 0, id }], ents: [], temp: [], shots: [], gust: 0, t: 0, team: [], p: { x: -999, y: 0, w: 1, h: 1, vx: 0, vy: 0, face: 1 } }; return tg; }
  function backScene(mid) { // mid: 땅을 화면 아래에서 얼마나 올릴지
    const T0 = titleWorld(); T0.t = tick; const cx = (tick * 0.9) % (900 * TS - VW - 40), cy = 15 * TS - (VH - mid); drawWorld(lx, VW, VH, T0, { x: cx, y: cy }, [], { cv: low, noHero: true }); return VH - mid;
  }
  function bg(th, dim = 0) { backScene(40); if (dim) { lx.fillStyle = `rgba(20,12,30,${dim})`; lx.fillRect(0, 0, VW, VH); } ctx.imageSmoothingEnabled = false; ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); ctx.drawImage(low, 0, 0, VW * S, H); }
  function drawLoad() { ctx.fillStyle = '#0c0818'; ctx.fillRect(0, 0, W, H); const m = g.areas.length * 3 + 6, k = Math.min(1, loadN / m), w = Math.min(W * 0.6, 260 * u); icon(heroSprite(['run0', 'run1', 'run2', 'run1'][Math.floor(tick / 6) % 4]), W / 2 - w / 2 + w * k - 14 * u, H * 0.5 - 50 * u, 40 * u); ctx.fillStyle = '#3c3054'; ctx.fillRect(Math.round(W / 2 - w / 2), Math.round(H * 0.5), Math.round(w), Math.round(4 * u)); ctx.fillStyle = GOLD; ctx.fillRect(Math.round(W / 2 - w / 2), Math.round(H * 0.5), Math.round(w * k), Math.round(4 * u)); txt(`${g.name} 가는 길`, W / 2, H * 0.5 + 24 * u, 13 * u, '#e8dcf4', { align: 'center' }); }
  function drawTitle() {
    const gy = backScene(portrait ? 46 : 38); const run = [5, 6, 4, 2, 3]; const fake = (sid, x, hero) => { const bob = Math.floor(tick / 9 + x) % 2; if (hero) lx.drawImage(heroSprite('ride'), Math.round(x - 11), gy - 32 + 1 + 14 + 6 - 22 - bob); drawMon(lx, sid, x, gy + 1 - bob, tick * 2, false); }; fake(1, VW * 0.72, true); run.slice(0, VW > 300 ? 5 : 3).forEach((k, i) => fake(k, VW * 0.72 - 46 - i * 40));
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); ctx.drawImage(low, 0, H - VH * S, VW * S, VH * S);
    const ts = Math.min(W / 7.2, 64 * u), ty = H * (portrait ? 0.17 : 0.2) + Math.sin(tick / 40) * 2 * u; for (const [o, c1] of [[0.07, '#5c1c3c'], [0, '#fff3d6']]) txt('스톤몬스터', W / 2 - ts * 0.5, ty + ts * o, ts, c1, { align: 'center' }); ctx.save(); ctx.translate(W / 2 + ts * 2.62, ty - ts * 0.08); ctx.rotate(-0.08); txt('2', 0, 0, ts * 1.5, '#ff7038', { align: 'center' }); ctx.restore(); txt('콩, 콩, 콩. 심장 소리를 따라가는 이야기', W / 2, ty + ts * 0.98, 15 * u, '#fff', { align: 'center' });
    const has = !!load(SAVE_KEY, null)?.run, bw = Math.min(W * 0.72, 250 * u), bh = 48 * u; let y = ty + ts * 0.98 + (portrait ? 44 : 26) * u; const x = W / 2 - bw / 2;
    if (has) { button('go', '이어하기', x, y, bw, bh, resume, { fill: RED, size: 18 }); y += bh + 8 * u; } button('new', has ? '처음부터' : '모험 시작', x, y, bw, has ? 40 * u : bh, () => { if (has && !confirmNew) { confirmNew = 200; return; } confirmNew = 0; startNew(); }, { fill: has ? '#5a4a6a' : RED, size: has ? 15 : 18 }); if (confirmNew > 0) { confirmNew--; txt('한 번 더 누르면 지금 기록을 지우고 시작해요', W / 2, y - 6 * u + (has ? 54 : 62) * u, 12 * u, '#ffe08a', { align: 'center' }); }
    y += (has ? 40 : 48) * u + (confirmNew > 0 ? 24 : 8) * u; const rw = Math.min(W * 0.84, 300 * u), hw = (rw - 16 * u) / 3, rx = W / 2 - rw / 2; button('maps', '맵 고르기', rx, y, hw, 40 * u, () => { mode = 'maps'; mapSel = -1; }, { fill: '#4a6ab0', size: 13.5 }); button('dex', '도감', rx + hw + 8 * u, y, hw, 40 * u, () => openDex('title'), { fill: '#2f8a7a', size: 14 }); button('help', '조작법', rx + (hw + 8 * u) * 2, y, hw, 40 * u, () => { back = 'title'; mode = 'help'; }, { fill: '#c8862a', size: 14 });
    button('mute', set.mute ? '소리 꺼짐' : '소리 켜짐', 8 * u, 8 * u, 84 * u, 34 * u, toggleMute, { fill: '#5a4a6a', size: 12 }); if (opts.onFull) button('full', full ? '✕ 닫기' : '전체화면', W - 104 * u, 8 * u, 96 * u, 34 * u, () => opts.onFull(!full), { fill: '#5a4a6a', size: 12 }); const mem = Object.keys(SHARDS).filter((k) => dex.mem[k]).length; if (dex.clears || mem) txt(`${dex.clears ? `클리어 ${dex.clears}번 · 최고 ${clock(dex.best)} · 결말 ${Object.keys(dex.ends).length}/4 · ` : ''}기억 조각 ${mem}/${SN}`, W / 2, H - 14 * u, 12 * u, '#fff', { align: 'center' });
  }
  // 가 본 맵에서 새로 시작하기
  let mapSel = -1; const BEFORE = [0, 1, 3, 5, 8, 10, 12], HELPERS = ['티랑이', '프테리', '티톱이', '물방울이', '서리랩', '찌릿이', '불꼬미'];
  function startAt(i) { unlock(); goFull(); if (!i) return startNew(); const r = newRun(); r.stage = i; r.wins = BEFORE[i]; r.eaten = BEFORE[i]; r.pow = Math.floor(BEFORE[i] / 2); r.team = HELPERS.slice(0, Math.min(HELPERS.length, 1 + i)).map((n) => newMon(idOf(n))); r.path = dex.ends.cold && !dex.ends.true ? 'cold' : 'true'; r.seen = i > 2 ? ['f_lumi'] : []; for (const m of r.team) mark('seen', m.sid); enter(r); }
  function drawMaps() {
    bg('village', 0.5); const max = opts.unlock ? STAGE_COUNT - 1 : dex.reach || 0, has = !!load(SAVE_KEY, null)?.run; txt('맵 고르기', W / 2, 28 * u, 23 * u, GOLD, { align: 'center' }); txt('가 본 맵에서 바로 시작해요. 친구와 힘은 맵에 맞춰 드려요', W / 2, 54 * u, 12 * u, '#fff', { align: 'center', max: W * 0.92 }); const c = portrait ? 1 : 2, n = STAGE_COUNT, rr = Math.ceil(n / c), top = 72 * u, bot = 62 * u, w = Math.min(W - 24 * u, (c === 1 ? 360 : 640) * u), cw = (w - (c - 1) * 8 * u) / c, h = Math.min(56 * u, (H - top - bot) / rr - 7 * u);
    for (let i = 0; i < n; i++) { const open = i <= max, x = W / 2 - w / 2 + (i % c) * (cw + 8 * u), y = top + Math.floor(i / c) * (h + 7 * u); button(`m${i}`, open ? (mapSel === i ? '한 번 더 누르면 출발' : `${i ? `${i}탄 ` : ''}${NAMES.stages[i]}`) : '아직 못 가 본 곳', x, y, cw, h, () => { if (!open) { sfx('no'); return; } if (has && mapSel !== i) { mapSel = i; return; } startAt(i); }, { fill: ['#5a9c4c', '#b8482c', '#2f7a52', '#4a6ab0', '#c8862a', '#7a3c8c', '#4a4ac0'][i], off: !open, size: 16, sub: open && mapSel === i ? '지금 저장된 모험은 지워져요' : undefined }); }
    button('x', '돌아가기', W / 2 - 70 * u, H - 52 * u, 140 * u, 42 * u, () => { mode = 'title'; }, { fill: '#5a4a6a', size: 15 });
  }
  let botI = null, confirmNew = 0; const clock = (f) => { const s = Math.floor(f / 60); return `${Math.floor(s / 60)}분 ${String(s % 60).padStart(2, '0')}초`; };
  function toggleMute() { set.mute = !set.mute; setMuted(set.mute); store(SET_KEY, set); if (!set.mute) { unlock(); sfx('ok'); if (g && mode !== 'title') music(); } }
  function panel(title, h0) { ctx.fillStyle = 'rgba(18,10,26,0.66)'; ctx.fillRect(0, 0, W, H); const w = Math.min(W - 24 * u, 420 * u), h = Math.min(H - 16 * u, h0 * u), x = W / 2 - w / 2, y = H / 2 - h / 2; box(x, y, w, h, PAPER, INK, 4 * u); txt(title, W / 2, y + 28 * u, 21 * u, INK, { align: 'center', out: null, max: w - 30 * u }); return { x, y, w, h }; }
  function drawPause() { const n6 = Object.keys(SHARDS).some((k) => dex.mem[k]) ? 6 : 5, p = panel('잠깐 멈춤', n6 > 5 ? 340 : 300), bw = p.w - 60 * u, x = p.x + 30 * u; let y = p.y + 52 * u; const gap = (p.h - 66 * u) / n6, h = gap - 8 * u; const add = (id, l, fn, fill) => { button(id, l, x, y, bw, h, fn, { fill, size: 15 }); y += gap; }; add('go', '계속하기', () => { mode = b ? 'battle' : 'play'; }, RED); add('dex', '도감 보기', () => openDex('pause'), '#2f8a7a'); const mem = Object.keys(SHARDS).filter((k) => dex.mem[k]); if (mem.length) add('mem', `기억 조각 ${mem.length}/${SN}`, () => { play('memory', () => { mode = 'pause'; }, mem.map((k) => ({ pic: SHARDS[k].pic, text: SHARDS[k].text, title: `기억 조각 ${SHARDS[k].no}  ${SHARDS[k].title}` }))); }, '#3c5c9c'); add('help', '조작법', () => { back = 'pause'; mode = 'help'; }, '#c8862a'); add('mute', set.mute ? '소리 켜기' : '소리 끄기', toggleMute, '#5a4a6a'); add('title', '저장하고 처음 화면으로', () => { save(); stopBgm(); b = null; mode = 'title'; }, '#5a4a6a'); }
  function drawHelp() {
    if (back === 'title') bg('village', 0.3); const L = touch ? [['◀ ▶', '걷기 · 달리기'], ['점프', '길게 누르면 높이, 달리면 멀리'], ['탑승', '친구에 타기 · 내리기 · 친구 되기'], ['스킬', '탈것의 고유 스킬'], ['교체', '다른 친구로 바꾸기'], ['대결 중에는', '왼손 이동, 오른손 공격 · 기술 · 구르기 · 필살기']] : [['◀ ▶ / A D', '걷기 · 달리기'], ['Space / W / ▲', '점프 (길게 누르면 높이)'], ['E', '친구에 타기 · 내리기 · 친구 되기'], ['K / Shift', '탈것의 고유 스킬'], ['Q', '다른 친구로 바꾸기'], ['Tab / Esc / F', '도감 / 멈춤 / 전체화면'], ['대결 이동', '방향키 ▲ ▼ ◀ ▶'], ['대결 기술', 'Q 공격 · W 기술 · E 구르기 · R 필살기 · D 교체']];
    const T2 = ['Q 공격을 맞혀 스택을 다 쌓으면 스톤몬마다 다른 필살기!'.replace('Q 공격', touch ? '공격' : 'Q 공격'), '높은 벽은 내려서 점프, 끝을 잡으면 한 번 더 점프!', '하트가 다 닳으면 마지막 깃발부터예요.', `싸움에서 지면 ${NAMES.village}부터, 달리기와 피하기는 하트 하나만 잃어요.`]; const HH = touch ? 420 : 446, p = panel('조작법', HH), k = Math.min(1, p.h / (HH * u)); let y = p.y + 58 * u * k; for (const [a, d] of L) { txt(a, p.x + 22 * u, y, 13.5 * u, RED, { out: null, max: 100 * u }); txt(d, p.x + 128 * u, y, 13 * u, INK, { out: null, max: p.w - 146 * u, weight: 400 }); y += 27 * u * k; } y += 4 * u; for (const t of T2) { txt(`· ${t}`, p.x + 20 * u, y, 12.5 * u, '#5a4a3a', { out: null, max: p.w - 40 * u, weight: 400 }); y += 22 * u * k; } button('ok', '알겠어요', W / 2 - 70 * u, p.y + p.h - 52 * u * k - 4 * u, 140 * u, 42 * u * k, () => { mode = back; }, { fill: RED, size: 15 });
  }
  function drawOver() {
    ctx.fillStyle = '#12080f'; ctx.fillRect(0, 0, W, H); if (!lost) return; const a = Math.min(1, tick / 40); ctx.globalAlpha = a; const k = Math.min(150 * u, H * 0.3); ctx.save(); ctx.translate(W / 2 + k / 2, H * 0.12); ctx.scale(-1, 1); icon(monsterCanvas(lost.foe, { frame: Math.floor(tick / 20) % 2 }), 0, 0, k); ctx.restore(); const y = H * 0.12 + k; txt('잡아먹혔다…', W / 2, y + 26 * u, 32 * u, '#ff5a4a', { align: 'center' }); txt(`${SPECIES[lost.foe].name}의 배 속에서 모험이 끝났어요`, W / 2, y + 58 * u, 14 * u, '#fff', { align: 'center', max: W * 0.92 }); txt(`${NAMES.stages[lost.stage]}까지 · 포식 ${lost.eaten}마리 · 도감 기록은 남아요`, W / 2, y + 80 * u, 12.5 * u, '#cfc4dc', { align: 'center', max: W * 0.92 }); ctx.globalAlpha = 1;
    if (tick > 50) { const w = Math.min(W * 0.8, 270 * u); button('re', `${NAMES.village}부터 다시`, W / 2 - w / 2, y + 100 * u, w, 48 * u, startNew, { fill: RED, size: 17 }); button('t', '처음 화면', W / 2 - w / 2, y + 156 * u, w, 36 * u, () => { mode = 'title'; g = null; }, { fill: '#5a4a6a', size: 14 }); }
  }
  function drawRetry() { ctx.fillStyle = `rgba(18,8,15,${Math.min(0.75, tick / 60)})`; ctx.fillRect(0, 0, W, H); if (tick < 40) return; txt('하트가 다 닳았어요', W / 2, H * 0.34, 27 * u, '#ff7a6a', { align: 'center' }); txt('친구들은 그대로예요. 마지막 깃발에서 다시 해 봐요.', W / 2, H * 0.34 + 32 * u, 13.5 * u, '#fff', { align: 'center', max: W * 0.92 }); const w = Math.min(W * 0.8, 260 * u); button('re', '다시 도전', W / 2 - w / 2, H * 0.34 + 58 * u, w, 50 * u, retry, { fill: RED, size: 18 }); }
  function retry() { const r = runOf(g); r.hearts = r.maxHearts; r.team = r.team.map((m) => ({ ...m, hp: 100 })); enter(r, g.cp, g.doneTrainers); }
  function drawClear() {
    const end = g.stage === STAGE_COUNT - 1; ctx.fillStyle = `rgba(20,14,34,${Math.min(0.78, tick / 50)})`; ctx.fillRect(0, 0, W, H); if (tick < 30) return; const cy = H * (end ? 0.13 : 0.28);
    if (!end) { txt(`${g.name} 통과!`, W / 2, cy, 32 * u, GOLD, { align: 'center', max: W * 0.92 }); if (g.stage === 3) txt(ending === 'cold' ? '1부 끝 · 그치지 않는 눈' : '1부 끝 · 다시 뛰는 심장', W / 2, cy - 34 * u, 15 * u, '#a8e0ff', { align: 'center' }); txt(`모험 시간 ${clock(g.frames)} · 포식 ${g.eaten}마리 · 친구 ${g.team.length}마리`, W / 2, cy + 34 * u, 13.5 * u, '#fff', { align: 'center', max: W * 0.92 }); const w = Math.min(W * 0.8, 270 * u); button('nx', `${josa(NAMES.stages[g.stage + 1], '으로/로')} 출발`, W / 2 - w / 2, cy + 66 * u, w, 50 * u, () => enter(nextRun()), { fill: RED, size: 17 }); return; }
    txt(ending === 'crown' ? '조용한 왕좌' : '첫 번째 아침', W / 2, cy + 6 * u, 36 * u, GOLD, { align: 'center' }); txt(ending === 'crown' ? '세상은 아주 조용해졌다. 다른 결말이 하나 더 있어요' : '모든 심장이 제자리로 돌아가고, 새 아침이 밝았어요', W / 2, cy + 42 * u, 13.5 * u, '#fff', { align: 'center', max: W * 0.94 }); const n = Math.min(8, g.team.length), k = Math.min(46 * u, (W * 0.9) / n); g.team.slice(0, n).forEach((m, i) => icon(monsterCanvas(m.sid, { frame: Math.floor(tick / 24 + i) % 2 }), W / 2 - (n * k) / 2 + i * k, cy + 56 * u - Math.abs(Math.sin(tick / 12 + i)) * 6 * u, k)); const y = cy + 66 * u + k; txt(`${clock(g.frames)} · 포식 ${g.eaten}마리 · 도감 ${Object.keys(dex.seen).length}/150`, W / 2, y + 12 * u, 15 * u, '#ffe8b0', { align: 'center', max: W * 0.92 }); txt(`기억 조각 ${Object.keys(SHARDS).filter((k) => dex.mem[k]).length}/${SN} · 결말 ${Object.keys(dex.ends).length}/4`, W / 2, y + 34 * u, 12 * u, '#cfc4dc', { align: 'center' });
    const w = Math.min(W * 0.8, 270 * u); if (opts.onShare) button('sh', shared > 0 ? '링크를 복사했어요' : '친구에게 자랑하기', W / 2 - w / 2, y + 52 * u, w, 44 * u, () => { opts.onShare(`${NAMES.game} ${ending === 'crown' ? '조용한 왕좌 결말' : '첫 번째 아침 결말'}! ${clock(g.frames)} 만에 포식 ${g.eaten}마리, 도감 ${Object.keys(dex.seen).length}/150`); shared = 150; }, { fill: '#2f8a7a', size: 16 }); button('t', '처음 화면', W / 2 - w / 2, y + (opts.onShare ? 102 : 54) * u, w, 38 * u, () => { mode = 'title'; g = null; }, { fill: RED, size: 14 });
  }

  function render() {
    btns = []; const wide = !g || b || ['title', 'dex', 'over', 'load', 'maps'].includes(mode) || (mode === 'help' && back === 'title'); [low, lx] = wide ? lowF : lowW; VH = wide ? VHf : VHw; // 필드는 버튼 칸을 뺀 높이, 나머지 화면은 전체 높이
    const world = () => { drawWorld(lx, VW, VH, g, cam, fx, { cv: low, lumi: g.stage === 3 || g.stage > 3 || (g.stage === 2 && g.seen.includes('f_lumi') && !(sc && sc.id === 'f_lumi')) ? lumi : null }); ctx.imageSmoothingEnabled = false; ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); const q = shake > 0 ? (shake % 4 < 2 ? 1 : -1) * (shake > 12 ? 2 : 1) * S : 0; ctx.drawImage(low, q, q, VW * S, VH * S); };
    if (mode === 'title') drawTitle(); else if (mode === 'dex') drawDex(); else if (mode === 'help' && back === 'title') drawHelp(); else if (mode === 'load') drawLoad(); else if (mode === 'maps') drawMaps(); else if (b && mode !== 'scene') { drawFight(); if (mode === 'pause') { btns = []; drawPause(); } if (mode === 'help') { btns = []; drawHelp(); } } else if (mode === 'over') drawOver();
    else if (mode === 'scene') { if (b) drawFight(); else if (g && !sc.pic) world(); if (!g && !sc.pic) { ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); } btns = []; drawScene(); } else if (g) { world(); hud(); if (mode !== 'play') btns = []; if (mode === 'pause') drawPause(); if (mode === 'help') drawHelp(); if (mode === 'retry') drawRetry(); if (mode === 'clear') drawClear(); }
    if (fade > 0) { ctx.fillStyle = `rgba(18,10,26,${fade / 24})`; ctx.fillRect(0, 0, W, H); }
    [low, lx] = lowW; VH = VHw;
  }
  function frame(t) { if (dead) return; raf = requestAnimationFrame(frame); const d = Math.min(100, t - (last || t)); last = t; acc += d; let n = 0; while (acc >= 16.6 && n < 5) { update(); acc -= 16.6667; n++; } if (n === 5) acc = 0; if (n || !raf) render(); }

  // ───────── 입력 ─────────
  const KEYMAP = { ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyE: 'ride', KeyK: 'skill', ShiftLeft: 'skill', ShiftRight: 'skill', KeyQ: 'swap' };
  // 대결: 방향키 이동 + Q 공격(누르고 있기) W 기술 E 구르기 R 필살기 D 교체. 달리기: ▲▼ 줄 바꾸기 Q 점프 W 질주. 예전 키(Space K Shift L)도 그대로 듣는다
  const FKEY = { ArrowUp: ['up'], ArrowDown: ['down'], KeyQ: ['fjump'], Space: ['fjump'], KeyE: ['roll'], KeyL: ['roll'], KeyW: ['skill'], KeyK: ['skill'], ShiftLeft: ['skill'], ShiftRight: ['skill'], KeyR: ['ult'], KeyD: ['swap'] };
  // e.code 는 한글 입력 상태에서도 같은 자리 키를 알려 준다. 비어 있는 드문 경우만 글자로 찾는다
  const HAN = { ㅂ: 'KeyQ', ㅈ: 'KeyW', ㄷ: 'KeyE', ㄱ: 'KeyR', ㅁ: 'KeyA', ㄴ: 'KeyS', ㅇ: 'KeyD', ㄹ: 'KeyF', ㅏ: 'KeyK', ㅃ: 'KeyQ', ㅉ: 'KeyW', ㄸ: 'KeyE', ㄲ: 'KeyR', q: 'KeyQ', w: 'KeyW', e: 'KeyE', r: 'KeyR', d: 'KeyD', ' ': 'Space' };
  const codeOf = (e) => e.code || HAN[e.key] || HAN[(e.key || '').toLowerCase()] || (/^(Arrow|Enter|Escape|Tab)/.test(e.key || '') ? e.key : '');
  function click(id) { const f = btns.find((a) => a.id === id); if (f && f.fn) { f.fn(); return true; } return false; }
  function onKey(e) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.ctrlKey || e.metaKey || e.altKey) return; const c = codeOf(e); if (['title', 'over'].includes(mode) && document.activeElement !== cv && !full) return; const live = ['play', 'battle', 'dex', 'scene'].includes(mode); if (c === 'KeyF' && mode === 'battle' && ['fight', 'intro'].includes(b.phase)) return; /* R 과 D 옆이라 잘못 눌리기 쉽다. 대결 중에는 멈춘 뒤에 */ if (c === 'KeyF' && !e.repeat && opts.onFull) { e.preventDefault(); opts.onFull(!full); return; } if (!live && !['Space', 'Enter', 'Escape'].includes(c)) return; if (mode === 'title' && !['Space', 'Enter'].includes(c)) return; if (mode === 'title' && document.activeElement !== cv && !full) return;
    if (/^(Arrow|Space|Tab|Key[WASDEKQJLR]$|Shift|Escape|Enter|Digit[1-9])/.test(c)) e.preventDefault(); if (e.repeat) return; keys.add(c); const ok = c === 'Space' || c === 'Enter';
    if (mode === 'load') return; if (mode === 'scene') { if (sc.pick) { if (c === 'Digit1') click('k0'); if (c === 'Digit2') click('k1'); } else if (ok || c === 'KeyE') next(); else if (c === 'Escape') skip(); return; }
    if (mode === 'play') { if (KEYMAP[c]) press[KEYMAP[c]] = true; if (c === 'Escape' || c === 'KeyP') { back = 'play'; mode = 'pause'; } if (c === 'Tab') openDex('play'); } else if (mode === 'battle') { if (b.phase === 'choice') { if (c === 'Digit1') click('c1'); if (c === 'Digit2') click('c2'); } else if (b.phase === 'lose') { if (ok) click('fr'); } else if (c === 'Escape' || c === 'KeyP') mode = 'pause'; else { const f = FKEY[c]; if (f) for (const a of f) press[a] = true; } } else if (mode === 'dex') { if (c === 'ArrowLeft' || c === 'KeyA') dexMove(-1); if (c === 'ArrowRight' || c === 'KeyD') dexMove(1); if (c === 'Escape' || c === 'Tab') { if (dexSel) dexSel = 0; else mode = back; } } else if (mode === 'pause') { if (c === 'Escape' || ok) mode = b ? 'battle' : 'play'; } else if (mode === 'help') { if (c === 'Escape' || ok) mode = back; } else if (ok) { for (const id of ['go', 'new', 're', 'nx', 't']) if (click(id)) break; }
  }
  const onUp = (e) => { keys.delete(codeOf(e)); };
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)]; };
  const hit = (x, y, m = 0) => { for (let i = btns.length - 1; i >= 0; i--) { const a = btns[i]; if (x >= a.x - m && x <= a.x + a.w + m && y >= a.y - m && y <= a.y + a.h + m) return a; } return null; };
  // 조작 버튼은 누르는 순간, 메뉴 버튼은 뗄 때 반응한다 (휴대폰은 손을 뗄 때만 전체화면 · 소리를 허락하기 때문)
  const NOW = ['L', 'R', 'J', 'K', 'E', 'S', 'Q', 'fa', 'fb', 'fc', 'fd', 'fe', 'ru', 'rd', 'rj', 'rb'];
  function down(e) { e.preventDefault(); if (e.pointerType === 'touch' && !touch) { touch = true; resize(); render(); } cv.focus?.({ preventScroll: true }); unlock(); const [x, y] = pos(e), a = hit(x, y) || hit(x, y, 8 * u); const stick = !a && mode === 'battle' && b.mode !== 'race' && ['fight', 'intro'].includes(b.phase) && x < W * 0.56; ptrs.set(e.pointerId, stick ? { id: 'STICK', x0: x, y0: y, x, y } : { id: a?.id }); if (a && a.fn && NOW.includes(a.id)) a.fn(); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* 무시 */ } }
  function moveP(e) { const p = ptrs.get(e.pointerId); if (p && p.id === 'STICK') { [p.x, p.y] = pos(e); return; } if (!p || !(p.id === 'L' || p.id === 'R' || p.id === undefined)) return; const [x, y] = pos(e), a = hit(x, y, 14 * u); if (a && (a.id === 'L' || a.id === 'R')) p.id = a.id; else if (p.id && mode === 'play') { /* 버튼 밖으로 조금 벗어나도 유지 */ } }
  const upP = (e) => { const p = ptrs.get(e.pointerId); ptrs.delete(e.pointerId); if (e.type !== 'pointerup' || !p || !p.id || NOW.includes(p.id)) return; unlock(); const [x, y] = pos(e), a = hit(x, y, 8 * u); if (a && a.id === p.id && a.fn) { sfx('ok'); a.fn(); } };
  const blur = () => { keys.clear(); ptrs.clear(); if (mode === 'battle' && ['fight', 'intro'].includes(b.phase)) mode = 'pause'; else if (mode === 'play') { mode = 'pause'; back = 'play'; save(); } };
  const vis = () => { if (document.hidden) blur(); };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onUp); window.addEventListener('blur', blur); document.addEventListener('visibilitychange', vis);
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', moveP); cv.addEventListener('pointerup', upP); cv.addEventListener('pointercancel', upP); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { resize(); render(); }) : null; if (ro) ro.observe(root); window.addEventListener('resize', resize);
  resize(); raf = requestAnimationFrame(frame);
  return {
    setFull(v) { full = v; resize(); render(); },
    destroy() { dead = true; if (mode === 'play' || mode === 'pause') save(); cancelAnimationFrame(raf); stopBgm(); ro?.disconnect(); window.removeEventListener('resize', resize); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onUp); window.removeEventListener('blur', blur); document.removeEventListener('visibilitychange', vis); cv.remove(); },
    // 시험용: 화면 없이 상태를 확인하거나 한 단계씩 돌린다
    test: { fight: startFight, set bot(v) { botI = v; }, get mode() { return mode; }, set mode(v) { mode = v; }, get g() { return g; }, get b() { return b; }, get btns() { return btns; }, get cam() { return cam; }, enter, update, render, click, press, resize, openDex, play, next, skip, get sc() { return sc; }, get ending() { return ending; }, sel(i) { dexSel = i; }, get view() { return { W, H, VW, VH, S, u }; }, dex, cv },
  };
}
