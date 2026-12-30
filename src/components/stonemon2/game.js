// 🎮 스톤몬스터2 본체 — 화면 전환 · 입력(키보드/터치) · 화면 글자와 버튼 · 저장. 캔버스 하나로 모두 그린다.
//  createGame(root, { onShare }) → { destroy, press, state }   (React 와 단독 페이지가 함께 쓴다)
import { NAMES, SAVE_KEY, DEX_KEY, SET_KEY, josa } from './config.js';
import { STAGE_COUNT, TS, ROWS } from './stages.js';
import { newRun, loadStage, runOf, step, mon, trainerDone, addMon, swapMon, rand } from './sim.js';
import { DEX, SPECIES, SKILL, ELEMENTS, APPEARING, rideStat } from './species.js';
import { startBattle, choose, tapTiming, stepBattle, devour, cursorAt, typeMul, bestEl } from './battle.js';
import { drawWorld, drawBack, drawMon, addFx, stepFx, arena, pad, person, blendAt } from './draw.js';
import { canvas, item, heroSprite } from './art.js';
import { warm, AREAS } from './scenery.js';
import { chunk, hasChunk, areaAt, CW } from './terrain.js';
import { applyLight, vignette } from './light.js';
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
const appears = new Set(APPEARING);

export function createGame(root, opts = {}) {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  Object.assign(cv.style, { display: 'block', width: '100%', height: '100%', touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none', outline: 'none' });
  cv.tabIndex = 0; cv.setAttribute('role', 'application'); cv.setAttribute('aria-label', `${NAMES.game} 게임 화면`); root.appendChild(cv);
  let W = 0, H = 0, dpr = 1, u = 1, S = 3, VW = 400, VH = 225, worldH = 0, portrait = false, touch = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  let low = null, lx = null, zoom = null, zx = null, ZW = 200, ZH = 113, Z = 6, lowW = null, lowF = null, VHw = 225, VHf = 225, raf = 0, last = 0, acc = 0, dead = false, tick = 0;
  let mode = 'title', back = 'play', g = null, b = null, fx = [], cam = { x: 0, y: 0 }, toast = null, card = 0, fade = 0, dexPage = 0, dexSel = 0, shake = 0, lost = null, shared = 0, full = false;
  let sc = null, bars = 0, areaNow = '', banner = null, stop = 0, slash = null, lumi = { x: 0, y: 0 }, ending = '', loadN = 0, loadA = 0, bfx = [];
  let dex = load(DEX_KEY, { seen: {}, got: {}, ate: {}, clears: 0, best: 0 }); dex.mem = dex.mem || {}; dex.ends = dex.ends || {}; const set = load(SET_KEY, { mute: false }); setMuted(set.mute);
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
    g = loadStage(run, cp, done); fx = []; bfx = []; b = null; sc = null; card = cp < 0 ? 150 : 0; fade = 24; toast = null; banner = null; ending = ''; cam.x = g.p.x - VW * 0.4; cam.y = g.p.y - VH * 0.6; clampCam(); areaNow = ''; lumi.x = g.p.x; lumi.y = g.p.y - 20; save(); stopBgm();
    mode = 'load'; loadN = 0; loadA = 0; if (opts.instant) while (loadStep()); // 풍경을 미리 그려 두고 시작한다
  }
  function loadStep() { loadN++; if (warm(g.areas.map((a) => a.id))) return true; if (loadA < g.areas.length) { drawBack(lx, VW, VH, g.areas[loadA++].id, 0, 0, 0); return true; } const c0 = Math.floor(cam.x / TS / CW); for (let c = Math.max(0, c0); c <= c0 + Math.ceil(VW / TS / CW) + 1; c++) if (!hasChunk(g, c)) { chunk(g, c); return true; } mode = 'play'; fade = 24; music(); return false; }
  const music = () => { const c = g.ents.find((e) => e.kind === 'chase' && e.s === 1); playBgm(c ? 'chase' : areaAt(g, Math.floor((g.p.x + 8) / TS))); };
  function startNew() { unlock(); store(SAVE_KEY, null); goFull(); play('prologue', () => enter(newRun())); }
  function resume() { unlock(); const s = load(SAVE_KEY, null); if (!s || !s.run) return startNew(); goFull(); const old = s.v !== 2 && s.run.stage >= 2; enter(s.run, old ? -1 : s.cp, old ? [] : s.done || []); } // 예전 저장은 길어진 맵의 처음부터

  // ───────── 이야기 장면 ─────────
  function play(id, then, list) { const L = list || SCENES[id]; if (!L) { then?.(); return; } sc = { id, list: L, i: -1, t: 0, n: 0, then, pic: null, seen: id === 'memory' || !!dex.mem[`s_${id}`] }; mode = 'scene'; keys.clear(); for (const k in press) press[k] = false; if (id === 'prologue' || id === 'memory') playBgm('memory'); advance(); }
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
    sc.t++; if (sc.flash > 0) sc.flash--; const len = fullText().length; if (sc.n < len && sc.t % 2 === 0) { sc.n++; if (sc.n % 2 && fullText()[sc.n - 1] !== ' ') sfx(!sc.line ? 'blipl' : ['tori', 'lumi', 'boy', 'hero'].includes(sc.line[0]) ? 'bliph' : ['king', 'hongdu', 'voice'].includes(sc.line[0]) ? 'blipl' : 'blip'); }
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
      const tx = me ? x + 24 * u : px + pw + 18 * u, tw = w - pw - 56 * u, z = 15 * u; txt(CAST[who].name, tx, y + 25 * u, 13.5 * u, { hero: '#ffb070', lumi: '#ffe08c', voice: '#9cf4e4', king: '#a8d8ff', serin: '#a8d8ff', moram: '#b8e47c', tori: '#8ce0a0', granny: '#e0b8f0', hongdu: '#ff9c6c' }[who] || GOLD); let n = sc.n; wrap(text, z, tw).forEach((l, i) => { txt(l.slice(0, Math.max(0, n)), tx, y + 50 * u + i * 23 * u, z, '#fdf6ea', { out: null }); n -= l.length + 1; });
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
      else if (e.type === 'chase') { say(e.look === 'snow' ? '눈사태가 밀려와요! 뒤돌아보지 말고 달려요!' : '독안개가 밀려와요! 멈추지 말고 달려요!', 150); shake = 30; playBgm('chase'); } else if (e.type === 'chaseEnd') { shake = 20; music(); }
      else if (e.type === 'battle') { const o = g.ents[e.id], go = () => { b = startBattle(g, o, () => rand(g)); mark('seen', b.foe.sid); mode = 'battle'; fade = 24; fx = []; bfx = []; slash = null; stop = 0; sfx('battle'); playBgm(o.boss ? 'boss' : 'battle'); }; if (o.pre && !g.seen.includes(o.pre)) { g.seen.push(o.pre); save(); play(o.pre, go); } else go(); }
      else if (e.type === 'retry') { mode = 'retry'; tick = 0; stopBgm(); sfx('lose'); } else if (e.type === 'clear') { mode = 'clear'; tick = 0; stopBgm(); sfx('clear'); if (g.stage === STAGE_COUNT - 1) { dex.ends[ending || 'true'] = 1; dex.clears++; dex.best = dex.best ? Math.min(dex.best, g.frames) : g.frames; store(DEX_KEY, dex); store(SAVE_KEY, null); } else { store(SAVE_KEY, { v: 2, run: nextRun(), cp: -1, done: [] }); } }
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
      stepFx(bfx); if (slash && ++slash.t > 16) slash = null; if (stop > 0) { stop--; return; }
      stepBattle(g, b); for (const e of b.ev) { sfx(e); if (e === 'bite' || e.startsWith('el_') || e === 'guard' || e === 'perfect') { const foe = b.phase === 'me', [X, Y] = foe ? b.fp || [0, 0] : b.mp || [0, 0]; if (e !== 'perfect') { shake = 11; stop = b.grade === 'perfect' && foe ? 9 : 5; slash = { t: 0, x: X, y: Y, el: e.startsWith('el_') ? e.slice(3) : '', foe }; sfx('slash'); } addFx(bfx, { name: e === 'perfect' ? 'sk_shield' : e.startsWith('el_') ? { fire: 'burst', ice: 'sk_freeze', poison: 'sk_bounce', water: 'sk_surf', thunder: 'sk_blink', wind: 'sk_glide', earth: 'sk_quake', grass: 'leaf' }[e.slice(3)] || 'hit' : 'hit', x: X, y: Y, face: foe ? 1 : -1 }); } } b.ev = [];
      if (b.final && b.phase === 'choice') { play('w_choice'); sc.onPick = (k) => { ending = k === 'spare' ? 'true' : 'cold'; if (k === 'eat') { devour(g, b, 'power'); mark('ate', b.foe.sid); sfx('eat'); } mark('got', b.foe.sid); trainerDone(g, b.entId); g.ents[b.entId].stay = true; b = null; fade = 24; play(k === 'spare' ? 'end_true' : 'end_cold', () => { g.p.freeze = 9999; g.ev.push({ type: 'clear' }); events(); }); }; return; }
      if (b.result === 'win') { const id = b.entId, sid = b.foe.sid, how = b.how; mark('ate', sid); mark('got', sid); trainerDone(g, id); const m0 = g.cur; g.cur = b.me.idx; if (how === 'ride') { addMon(g, sid); say(`${SPECIES[sid].name}, 새 탈것이 됐어요! ${SKILL[SPECIES[sid].skill].name}`, 260); } else { g.cur = m0; say('힘을 흡수했어요! 이제 길이 열렸어요.', 200); } const o = g.ents[id]; b = null; mode = 'play'; fade = 20; music(); save(); if (o.post) { o.stay = true; play(o.post, () => { o.stay = false; o.s = 0; }); } } else if (b.result === 'lose') { lost = { foe: b.foe.sid, me: b.me.sid, stage: g.stage, eaten: g.eaten }; store(SAVE_KEY, null); mode = 'over'; tick = 0; stopBgm(); }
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

  // ───────── 화면: 대결 ─────────
  function drawBattle() {
    const F = b.foe, M = b.me, fs = SPECIES[F.sid], ms = SPECIES[M.sid], P0 = portrait, sh = (o) => (o.shake > 0 ? (o.shake % 4 < 2 ? 2 : -2) : 0), area = areaAt(g, Math.floor(g.ents[b.entId].x / TS)), A = AREAS[area], L = [];
    const mz = 48, fz = b.boss ? 64 : 48, fxp = Math.round(ZW * (P0 ? 0.7 : 0.71)), fy = Math.round(ZH * (P0 ? 0.42 : 0.53)), mx = Math.round(ZW * (P0 ? 0.27 : 0.27)), my = Math.round(ZH * (P0 ? 0.57 : 0.625)); b.fp = [fxp, fy - fz * 0.42]; b.mp = [mx, my - mz * 0.42];
    const intro = b.phase === 'intro' ? Math.max(0, 1 - b.t / 46) ** 2 : 0, push = b.phase === 'time' ? 1 : 0; zx.fillStyle = '#0c0818'; zx.fillRect(0, 0, ZW, ZH); zx.drawImage(arena(area, ZW, Math.max(ZH, 40), g.ents[b.entId].x), 0, 0);
    if (['snow', 'crystal', 'pass'].includes(area)) for (let i = 0; i < 40; i++) { zx.fillStyle = i % 3 ? '#c8d8f8' : '#ffffff'; zx.fillRect(Math.round((((i * 61 - tick * 0.5) % ZW) + ZW) % ZW), Math.round((i * 43 + tick * (0.3 + (i % 3) * 0.2)) % ZH), 1, 1); } else for (let i = 0; i < 22; i++) if (Math.sin(tick / 20 + i) > 0) { zx.fillStyle = area === 'ash' ? '#ffb060' : A.mist; zx.fillRect(Math.round((i * 71 + Math.sin(tick / 50 + i) * 9) % ZW), Math.round((((i * 37 - tick * 0.2) % ZH) + ZH) % ZH), 1, 1); }
    const lunge = b.phase === 'me' ? Math.sin(Math.min(1, b.t / 34) * 3.14) * (fxp - mx - 46) * 0.8 : -push * 3, fl = b.phase === 'foe' && b.t > 0 ? Math.sin(Math.min(1, Math.max(0, b.t - 6) / 34) * 3.14) * (fxp - mx - 46) * 0.8 : 0; const eat = b.phase === 'eat' ? Math.min(1, b.t / 60) : 0, down = b.phase === 'win' || b.phase === 'choice' || mode === 'scene' ? 1 : 0, lose = b.phase === 'lose' ? Math.min(1, b.t / 90) : 0, sg = b.move === 'el' ? 0 : 1, fg2 = F.intent === 'el' ? 0 : 1;
    const X1 = mx - intro * 80 + lunge * sg + sh(M), X2 = fxp + intro * 80 - fl * fg2 + sh(F); pad(zx, X2, fy + 1, fz * 0.44, 4); pad(zx, X1, my + 1, mz * 0.44, 4); person(zx, g.ents[b.entId].who || 'rider', Math.min(ZW - 9, fxp + fz * 0.5 + 14) + intro * 50, fy - 1, true, tick);
    const drawFoe = () => { if (eat < 1) { zx.save(); if (down) zx.globalAlpha = 0.85; drawMon(zx, F.sid, X2 - eat * (fxp - mx - 20) - lose * 26, fy + 1 + eat * 14 + down * 2, down ? 0 : tick + 20, true, { n: fz, size: Math.max(2, Math.round(fz * (1 - eat * 0.85))), white: F.flash > 0 && F.flash % 4 < 2, still: !!down, sy: down ? 0.82 : 1 + Math.sin(tick / 18) * 0.012 }); zx.restore(); } }, drawMe = () => { if (lose < 1) { zx.globalAlpha = 1 - lose; drawMon(zx, M.sid, X1 + lose * 40, my + 1 + (M.guard ? 2 : 0), tick, false, { n: mz, size: Math.max(2, Math.round(mz * (1 - lose * 0.5))), white: M.flash > 0 && M.flash % 4 < 2, sy: M.guard ? 0.93 : 1 + Math.sin(tick / 16) * 0.014 }); zx.globalAlpha = 1; } }; if (fl > 0) { drawMe(); drawFoe(); } else { drawFoe(); drawMe(); }
    L.push({ x: X2, y: fy - fz * 0.4, r: 72, c: '#fff0e0', a: 0.75, g: 0 }, { x: X1, y: my - mz * 0.4, r: 66, c: '#fff0e0', a: 0.75, g: 0 });
    const bolt = (el, x0, y0, x1, y1, k) => { const c = ELEMENTS[el].color; for (let i = 0; i < 26; i++) { const q = k * 1.25 - i * 0.012; if (q <= 0 || q > 1) continue; const X = x0 + (x1 - x0) * q, Y = y0 + (y1 - y0) * q - Math.sin(q * 3.14) * 12, a = i * 2.4 + tick / 3, rr = 2 + (i % 6); zx.fillStyle = i % 4 === 0 ? '#ffffff' : c; const z = 4 - Math.floor(i / 8); zx.fillRect(Math.round(X + Math.cos(a) * rr), Math.round(Y + Math.sin(a) * rr), Math.max(1, z), Math.max(1, z)); if (i === 0) L.push({ x: X, y: Y, r: 70, c, a: 1, g: 1 }); } };
    if (b.move === 'el' && b.phase === 'me' && b.t < 24) bolt(b.hit.el, mx + 14, my - 22, fxp, fy - fz * 0.4, b.t / 22); if (F.intent === 'el' && b.phase === 'foe' && b.t > 6 && b.t < 28) bolt(fs.el, fxp - 16, fy - fz * 0.45, mx, my - 20, (b.t - 6) / 20);
    if (push) { L.push({ x: mx, y: my - 20, r: 50 + (tick % 20), c: b.move === 'el' ? ELEMENTS[bestEl(g, b)].color : '#ffd84c', a: 0.7, g: 0.8 }); for (let i = 0; i < 10; i++) { const a = i * 0.63 + tick / 9, rr = 30 - ((tick * 0.7 + i * 5) % 26); zx.fillStyle = i % 3 ? GOLD : '#ffffff'; zx.fillRect(Math.round(mx + Math.cos(a) * rr), Math.round(my - 20 + Math.sin(a) * rr), 1, 1); } }
    if (M.guard) for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.283 + tick / 50; zx.fillStyle = i % 4 ? '#ffe08a' : '#ffffff'; zx.fillRect(Math.round(mx + Math.cos(a) * 27), Math.round(my - 20 + Math.sin(a) * 25), 1, 1); }
    if (slash) { const k = slash.t / 16, c = slash.el ? ELEMENTS[slash.el].color : '#ffffff', d = slash.foe ? 1 : -1; for (let j = -1; j <= 1; j++) for (let i = 0; i < 30; i++) { const q = i / 29; if (q > k * 2.4 || q < k * 2 - 1) continue; const w = Math.sin(q * 3.14) * 3.4 * (1 - k * 0.5); zx.fillStyle = Math.abs(j) ? c : '#ffffff'; zx.fillRect(Math.round(slash.x + d * (q - 0.5) * 42 + j * 6), Math.round(slash.y - 20 + q * 40 - Math.sin(q * 3.14) * 6), Math.ceil(w), Math.ceil(w)); } L.push({ x: slash.x, y: slash.y, r: 80 * (1 - k) + 10, c, a: 1 - k, g: 1 - k }); }
    for (const f of bfx) { zx.fillStyle = f.c; const z = f.life < 8 ? 1 : f.s; zx.fillRect(Math.round(f.x), Math.round(f.y), z, z); }
    applyLight(zx, ZW, ZH, A.cave || area === 'castle' ? '#8890c0' : '#c8c0d8', L, { glow: 0.42 }); vignette(zx, ZW, ZH, 0.7);
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); const q = shake > 0 ? (shake % 4 < 2 ? 1 : -1) * Math.ceil(shake / 4) * S : 0; ctx.drawImage(zoom, q, shake > 6 ? -q / 2 : 0, ZW * Z, ZH * Z); if (slash && slash.t < 3) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, 0, W, H); } if (mode === 'scene') return;
    for (const p of b.pops) if (p.t >= 0) txt(p.text, (p.who === 'foe' ? fxp : mx) * Z, ((p.who === 'foe' ? fy - fz * 0.8 : my - mz * 0.85) - (p.t < 12 ? Math.sin(p.t / 12 * 1.57) * 9 : 9 + (p.t - 12) * 0.08)) * Z, (p.big ? 36 : 24) * u, p.big ? GOLD : '#fff', { align: 'center' });
    // 이름표
    const cw = Math.min(W * 0.46, 250 * u), info = (x, y, sp, hp, mxh, foe) => { box(x, y, cw, 46 * u, PAPER, INK, 2.4 * u); txt(sp.name, x + 10 * u, y + 14 * u, 13.5 * u, INK, { out: null, max: cw * 0.52 }); txt(ELEMENTS[sp.el].name, x + cw - 10 * u, y + 14 * u, 11 * u, '#6a5a4a', { align: 'right', out: null }); ctx.fillStyle = '#3a2c44'; ctx.fillRect(Math.round(x + cw - 60 * u), Math.round(y + 4 * u), Math.round(19 * u), Math.round(18 * u)); icon(ICON(sp.el), x + cw - 58.5 * u, y + 5 * u, 16 * u); bar(x + 10 * u, y + 25 * u, cw - 20 * u, 9 * u, hp / mxh, hp / mxh > 0.5 ? '#5ac85a' : hp / mxh > 0.22 ? '#ffb82a' : '#ff4a3a'); if (!foe) txt(`${hp} / ${mxh}`, x + cw / 2, y + 30 * u, 9.5 * u, '#fff', { align: 'center', w: 0.3 }); };
    const pd = 8 * u; info(W - cw - pd, pd, fs, F.hp, F.max, true); txt(`${b.trainer}${b.boss ? ' (대장)' : ''}`, W - pd - 4 * u, pd + 57 * u, 12 * u, '#fff', { align: 'right' }); info(pd, pd, ms, M.hp, M.max, false);
    txt('기운', pd + 4 * u, pd + 58 * u, 11 * u, '#fff'); for (let i = 0; i < 5; i++) { const x = pd + 32 * u + i * 15 * u, y = pd + 52 * u; ctx.fillStyle = INK; ctx.fillRect(x, y, 12 * u, 12 * u); ctx.fillStyle = i < b.energy ? GOLD : '#5a4e64'; ctx.fillRect(x + 2 * u, y + 2 * u, 8 * u, 8 * u); }
    if (b.phase === 'pick' || b.phase === 'time') { const t = { bite: ['다음: 물기', '#fff'], heavy: ['다음: 큰 공격! 막기로 받아쳐요', '#ffb0a0'], el: [`다음: ${ELEMENTS[fs.el].name} 기술`, '#ffe08a'] }[F.intent]; const iy = Math.max((fy - fz - 2) * Z, pd + 80 * u); txt(t[0], Math.min(W - 8 * u, fxp * Z + 90 * u), iy, 13 * u, t[1], { align: 'right', max: W * 0.7 }); }
    // 아래 명령 칸
    const P = portrait, bh = P ? Math.max(H * 0.3, 190 * u) : Math.min(H * 0.36, 128 * u), y0 = H - bh; box(6 * u, y0, W - 12 * u, bh - 6 * u, '#3a2a48', INK, 3 * u); const msg = b.phase === 'intro' ? `${josa(b.trainer, '이/가')} ${josa(fs.name, '을/를')} 내보냈다!` : b.msg; txt(msg, W / 2, y0 + 20 * u, 14 * u, '#fff', { align: 'center', out: null, max: W - 40 * u });
    const gx = 16 * u, gw = W - 32 * u, gy = y0 + 36 * u, gh = bh - 50 * u;
    if (b.phase === 'pick' && b.picking) { // 교체할 친구 고르기: 상성을 함께 보여 준다
      const n = g.team.length + 1, c = P ? Math.min(3, n) : Math.min(6, n), rr = Math.ceil(n / c), w = (gw - (c - 1) * 6 * u) / c, h = (gh - (rr - 1) * 6 * u) / rr; g.team.forEach((m, i) => { const sp = SPECIES[m.sid], atk = Math.max(...[sp.el, ...m.els].map((e) => typeMul(e, fs.el))), def = typeMul(fs.el, sp.el), now = i === M.idx; button(`p${i}`, sp.name, gx + (i % c) * (w + 6 * u), gy + Math.floor(i / c) * (h + 6 * u), w, h, () => { if (now) { b.picking = false; return; } b.picking = false; choose(g, b, 'swap', i); }, { fill: now ? '#6a6070' : atk > 1 && def <= 1 ? '#2f8a4a' : def > 1 ? '#a04a3a' : '#4a5a8a', icon: monsterCanvas(m.sid), size: 12, sub: now ? '싸우는 중' : `${atk > 1 ? '공격 유리' : atk < 1 ? '공격 불리' : '공격 보통'}${def > 1 ? ' · 약함' : ''}` }); });
      const i = n - 1; button('pb', '돌아가기', gx + (i % c) * (w + 6 * u), gy + Math.floor(i / c) * (h + 6 * u), w, h, () => { b.picking = false; }, { fill: '#5a4a6a', size: 13 });
    } else if (b.phase === 'pick') {
      const e = bestEl(g, b), mul = typeMul(e, fs.el), list = [['b1', '물기', '기운 +1', () => choose(g, b, 'bite'), { fill: RED }], ['b2', `${ELEMENTS[e].name} 기술`, `기운 -2 · ${mul > 1 ? '효과 굉장' : mul < 1 ? '효과 약함' : '보통'}`, () => choose(g, b, 'el'), { fill: '#c8862a', off: b.energy < 2 }], ['b3', '막기', '큰 공격은 받아치기', () => choose(g, b, 'guard'), { fill: '#3a6ab0' }], ['b4', '교체', g.team.length < 2 ? '친구 없음' : b.turn || b.freeUsed ? '한 번 맞아요' : '첫 교체는 공짜', () => { if (g.team.length > 1) b.picking = true; else choose(g, b, 'swap'); }, { fill: '#2f8a7a', off: g.team.length < 2 }]];
      const c = P ? 2 : 4, r = P ? 2 : 1, w = (gw - (c - 1) * 8 * u) / c, h = (gh - (r - 1) * 8 * u) / r; list.forEach(([id, l, s, fn, o], i) => button(id, `${touch ? '' : `${i + 1} `}${l}`, gx + (i % c) * (w + 8 * u), gy + Math.floor(i / c) * (h + 8 * u), w, h, fn, { ...o, sub: s, size: 15 }));
    } else if (b.phase === 'time') {
      const w = Math.min(gw, 460 * u), x = W / 2 - w / 2, y = gy + gh * 0.28, h = 26 * u; box(x - 4 * u, y - 4 * u, w + 8 * u, h + 8 * u, '#1e1426', INK, 2 * u); ctx.fillStyle = '#6a5a7a'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#e8a83a'; ctx.fillRect(x + w * 0.28, y, w * 0.44, h); ctx.fillStyle = '#6ae07a'; ctx.fillRect(x + w * 0.425, y, w * 0.15, h); const c = x + w * cursorAt(b.t); ctx.fillStyle = INK; ctx.fillRect(c - 5 * u, y - 7 * u, 10 * u, h + 14 * u); ctx.fillStyle = '#fff'; ctx.fillRect(c - 3 * u, y - 5 * u, 6 * u, h + 10 * u); txt(touch ? '초록 칸에서 화면을 톡!' : '초록 칸에서 Space!', W / 2, y + h + 22 * u, 14 * u, GOLD, { align: 'center' }); btns.push({ id: 'tap', x: 0, y: 0, w: W, h: H, fn: () => tapTiming(g, b) });
    } else if (b.phase === 'choice') {
      const w = (gw - 8 * u) / 2; button('c1', `${touch ? '' : '1 '}힘 흡수하기`, gx, gy, w, gh, () => devour(g, b, 'power'), { fill: RED, sub: `모든 친구 힘 +10%${fs.el !== ms.el ? ` · ${ELEMENTS[fs.el].name} 기술 배움` : ''}` }); const have = g.team.some((m) => m.sid === F.sid); button('c2', `${touch ? '' : '2 '}탈것으로 삼기`, gx + w + 8 * u, gy, w, gh, () => devour(g, b, 'ride'), { fill: '#2f8a7a', off: have, sub: have ? '이미 함께하는 친구' : SKILL[fs.skill].name }); if (have) btns.pop(); b.msg = `${josa(fs.name, '을/를')} 잡아먹자! 어떻게 쓸까?`;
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
    const ts = Math.min(W / 7.2, 64 * u), ty = H * (portrait ? 0.17 : 0.2) + Math.sin(tick / 40) * 2 * u; for (const [o, c1] of [[0.07, '#5c1c3c'], [0, '#fff3d6']]) txt('스톤몬스터', W / 2 - ts * 0.5, ty + ts * o, ts, c1, { align: 'center' }); ctx.save(); ctx.translate(W / 2 + ts * 2.62, ty - ts * 0.08); ctx.rotate(-0.08); txt('2', 0, 0, ts * 1.5, '#ff7038', { align: 'center' }); ctx.restore(); txt('사라지지 않는 겨울 이야기', W / 2, ty + ts * 0.98, 15 * u, '#fff', { align: 'center' });
    const has = !!load(SAVE_KEY, null)?.run, bw = Math.min(W * 0.72, 250 * u), bh = 48 * u; let y = ty + ts * 0.98 + (portrait ? 44 : 26) * u; const x = W / 2 - bw / 2;
    if (has) { button('go', '이어하기', x, y, bw, bh, resume, { fill: RED, size: 18 }); y += bh + 8 * u; } button('new', has ? '처음부터' : '모험 시작', x, y, bw, has ? 40 * u : bh, () => { if (has && !confirmNew) { confirmNew = 200; return; } confirmNew = 0; startNew(); }, { fill: has ? '#5a4a6a' : RED, size: has ? 15 : 18 }); if (confirmNew > 0) { confirmNew--; txt('한 번 더 누르면 지금 기록을 지우고 시작해요', W / 2, y - 6 * u + (has ? 54 : 62) * u, 12 * u, '#ffe08a', { align: 'center' }); }
    y += (has ? 40 : 48) * u + (confirmNew > 0 ? 24 : 8) * u; const hw = (bw - 8 * u) / 2; button('dex', '도감', x, y, hw, 40 * u, () => openDex('title'), { fill: '#2f8a7a', size: 15 }); button('help', '조작법', x + hw + 8 * u, y, hw, 40 * u, () => { back = 'title'; mode = 'help'; }, { fill: '#c8862a', size: 15 });
    button('mute', set.mute ? '소리 꺼짐' : '소리 켜짐', 8 * u, 8 * u, 84 * u, 34 * u, toggleMute, { fill: '#5a4a6a', size: 12 }); if (opts.onFull) button('full', full ? '✕ 닫기' : '전체화면', W - 104 * u, 8 * u, 96 * u, 34 * u, () => opts.onFull(!full), { fill: '#5a4a6a', size: 12 }); const mem = Object.keys(SHARDS).filter((k) => dex.mem[k]).length; if (dex.clears || mem) txt(`${dex.clears ? `클리어 ${dex.clears}번 · 최고 ${clock(dex.best)} · 결말 ${Object.keys(dex.ends).length}/2 · ` : ''}기억 조각 ${mem}/6`, W / 2, H - 14 * u, 12 * u, '#fff', { align: 'center' });
  }
  let confirmNew = 0; const clock = (f) => { const s = Math.floor(f / 60); return `${Math.floor(s / 60)}분 ${String(s % 60).padStart(2, '0')}초`; };
  function toggleMute() { set.mute = !set.mute; setMuted(set.mute); store(SET_KEY, set); if (!set.mute) { unlock(); sfx('ok'); if (g && mode !== 'title') music(); } }
  function panel(title, h0) { ctx.fillStyle = 'rgba(18,10,26,0.66)'; ctx.fillRect(0, 0, W, H); const w = Math.min(W - 24 * u, 420 * u), h = Math.min(H - 16 * u, h0 * u), x = W / 2 - w / 2, y = H / 2 - h / 2; box(x, y, w, h, PAPER, INK, 4 * u); txt(title, W / 2, y + 28 * u, 21 * u, INK, { align: 'center', out: null, max: w - 30 * u }); return { x, y, w, h }; }
  function drawPause() { const n6 = Object.keys(SHARDS).some((k) => dex.mem[k]) ? 6 : 5, p = panel('잠깐 멈춤', n6 > 5 ? 340 : 300), bw = p.w - 60 * u, x = p.x + 30 * u; let y = p.y + 52 * u; const gap = (p.h - 66 * u) / n6, h = gap - 8 * u; const add = (id, l, fn, fill) => { button(id, l, x, y, bw, h, fn, { fill, size: 15 }); y += gap; }; add('go', '계속하기', () => { mode = 'play'; }, RED); add('dex', '도감 보기', () => openDex('pause'), '#2f8a7a'); const mem = Object.keys(SHARDS).filter((k) => dex.mem[k]); if (mem.length) add('mem', `기억 조각 ${mem.length}/6`, () => { play('memory', () => { mode = 'pause'; }, mem.map((k) => ({ pic: SHARDS[k].pic, text: SHARDS[k].text, title: `기억 조각 ${SHARDS[k].no}  ${SHARDS[k].title}` }))); }, '#3c5c9c'); add('help', '조작법', () => { back = 'pause'; mode = 'help'; }, '#c8862a'); add('mute', set.mute ? '소리 켜기' : '소리 끄기', toggleMute, '#5a4a6a'); add('title', '저장하고 처음 화면으로', () => { save(); stopBgm(); mode = 'title'; }, '#5a4a6a'); }
  function drawHelp() {
    if (back === 'title') bg('village', 0.3); const L = touch ? [['◀ ▶', '걷기 · 달리기'], ['점프', '길게 누르면 높이, 달리면 멀리'], ['탑승', '친구에 타기 · 내리기 · 친구 되기'], ['스킬', '탈것의 고유 스킬'], ['교체', '다른 친구로 바꾸기']] : [['◀ ▶ / A D', '걷기 · 달리기'], ['Space / W / ▲', '점프 (길게 누르면 높이)'], ['E', '친구에 타기 · 내리기 · 친구 되기'], ['K / Shift', '탈것의 고유 스킬'], ['Q', '다른 친구로 바꾸기'], ['Tab / Esc / F', '도감 / 멈춤 / 전체화면']];
    const T2 = ['높은 벽은 내려서 점프, 끝을 잡으면 한 번 더 점프!', '하트가 다 닳으면 마지막 깃발부터예요.', `조련사 대결에서 지면 ${NAMES.village}부터 다시 시작해요.`]; const p = panel('조작법', 370), k = Math.min(1, p.h / (370 * u)); let y = p.y + 58 * u * k; for (const [a, d] of L) { txt(a, p.x + 22 * u, y, 13.5 * u, RED, { out: null, max: 100 * u }); txt(d, p.x + 128 * u, y, 13 * u, INK, { out: null, max: p.w - 146 * u, weight: 400 }); y += 27 * u * k; } y += 4 * u; for (const t of T2) { txt(`· ${t}`, p.x + 20 * u, y, 12.5 * u, '#5a4a3a', { out: null, max: p.w - 40 * u, weight: 400 }); y += 22 * u * k; } button('ok', '알겠어요', W / 2 - 70 * u, p.y + p.h - 52 * u * k - 4 * u, 140 * u, 42 * u * k, () => { mode = back; }, { fill: RED, size: 15 });
  }
  function drawOver() {
    ctx.fillStyle = '#12080f'; ctx.fillRect(0, 0, W, H); if (!lost) return; const a = Math.min(1, tick / 40); ctx.globalAlpha = a; const k = Math.min(150 * u, H * 0.3); ctx.save(); ctx.translate(W / 2 + k / 2, H * 0.12); ctx.scale(-1, 1); icon(monsterCanvas(lost.foe, { frame: Math.floor(tick / 20) % 2 }), 0, 0, k); ctx.restore(); const y = H * 0.12 + k; txt('잡아먹혔다…', W / 2, y + 26 * u, 32 * u, '#ff5a4a', { align: 'center' }); txt(`${SPECIES[lost.foe].name}의 배 속에서 모험이 끝났어요`, W / 2, y + 58 * u, 14 * u, '#fff', { align: 'center', max: W * 0.92 }); txt(`${NAMES.stages[lost.stage]}까지 · 포식 ${lost.eaten}마리 · 도감 기록은 남아요`, W / 2, y + 80 * u, 12.5 * u, '#cfc4dc', { align: 'center', max: W * 0.92 }); ctx.globalAlpha = 1;
    if (tick > 50) { const w = Math.min(W * 0.8, 270 * u); button('re', `${NAMES.village}부터 다시`, W / 2 - w / 2, y + 100 * u, w, 48 * u, startNew, { fill: RED, size: 17 }); button('t', '처음 화면', W / 2 - w / 2, y + 156 * u, w, 36 * u, () => { mode = 'title'; g = null; }, { fill: '#5a4a6a', size: 14 }); }
  }
  function drawRetry() { ctx.fillStyle = `rgba(18,8,15,${Math.min(0.75, tick / 60)})`; ctx.fillRect(0, 0, W, H); if (tick < 40) return; txt('하트가 다 닳았어요', W / 2, H * 0.34, 27 * u, '#ff7a6a', { align: 'center' }); txt('친구들은 그대로예요. 마지막 깃발에서 다시 해 봐요.', W / 2, H * 0.34 + 32 * u, 13.5 * u, '#fff', { align: 'center', max: W * 0.92 }); const w = Math.min(W * 0.8, 260 * u); button('re', '다시 도전', W / 2 - w / 2, H * 0.34 + 58 * u, w, 50 * u, retry, { fill: RED, size: 18 }); }
  function retry() { const r = runOf(g); r.hearts = r.maxHearts; r.team = r.team.map((m) => ({ ...m, hp: 100 })); enter(r, g.cp, g.doneTrainers); }
  function drawClear() {
    const end = g.stage === STAGE_COUNT - 1; ctx.fillStyle = `rgba(20,14,34,${Math.min(0.78, tick / 50)})`; ctx.fillRect(0, 0, W, H); if (tick < 30) return; const cy = H * (end ? 0.13 : 0.28);
    if (!end) { txt(`${g.name} 통과!`, W / 2, cy, 32 * u, GOLD, { align: 'center', max: W * 0.92 }); txt(`모험 시간 ${clock(g.frames)} · 포식 ${g.eaten}마리 · 친구 ${g.team.length}마리`, W / 2, cy + 34 * u, 13.5 * u, '#fff', { align: 'center', max: W * 0.92 }); const w = Math.min(W * 0.8, 270 * u); button('nx', `${josa(NAMES.stages[g.stage + 1], '으로/로')} 출발`, W / 2 - w / 2, cy + 66 * u, w, 50 * u, () => enter(nextRun()), { fill: RED, size: 17 }); return; }
    txt(ending === 'cold' ? '그치지 않는 눈' : '다시 뛰는 심장', W / 2, cy + 6 * u, 36 * u, GOLD, { align: 'center' }); txt(ending === 'cold' ? '눈은 아직 그치지 않았다. 다른 결말이 하나 더 있어요' : '겨울이 끝나고, 모두의 돌알이 다시 뛰기 시작했어요', W / 2, cy + 42 * u, 13.5 * u, '#fff', { align: 'center', max: W * 0.94 }); const n = Math.min(8, g.team.length), k = Math.min(46 * u, (W * 0.9) / n); g.team.slice(0, n).forEach((m, i) => icon(monsterCanvas(m.sid, { frame: Math.floor(tick / 24 + i) % 2 }), W / 2 - (n * k) / 2 + i * k, cy + 56 * u - Math.abs(Math.sin(tick / 12 + i)) * 6 * u, k)); const y = cy + 66 * u + k; txt(`${clock(g.frames)} · 포식 ${g.eaten}마리 · 도감 ${Object.keys(dex.seen).length}/150`, W / 2, y + 12 * u, 15 * u, '#ffe8b0', { align: 'center', max: W * 0.92 }); txt(`기억 조각 ${Object.keys(SHARDS).filter((k) => dex.mem[k]).length}/6 · 결말 ${Object.keys(dex.ends).length}/2`, W / 2, y + 34 * u, 12 * u, '#cfc4dc', { align: 'center' });
    const w = Math.min(W * 0.8, 270 * u); if (opts.onShare) button('sh', shared > 0 ? '링크를 복사했어요' : '친구에게 자랑하기', W / 2 - w / 2, y + 52 * u, w, 44 * u, () => { opts.onShare(`${NAMES.game} ${ending === 'cold' ? '차가운 결말' : '진짜 결말'}! ${clock(g.frames)} 만에 포식 ${g.eaten}마리, 도감 ${Object.keys(dex.seen).length}/150`); shared = 150; }, { fill: '#2f8a7a', size: 16 }); button('t', '처음 화면', W / 2 - w / 2, y + (opts.onShare ? 102 : 54) * u, w, 38 * u, () => { mode = 'title'; g = null; }, { fill: RED, size: 14 });
  }

  function render() {
    btns = []; const wide = !g || ['title', 'dex', 'battle', 'over', 'load'].includes(mode) || (mode === 'help' && back === 'title'); [low, lx] = wide ? lowF : lowW; VH = wide ? VHf : VHw; // 필드는 버튼 칸을 뺀 높이, 나머지 화면은 전체 높이
    const world = () => { drawWorld(lx, VW, VH, g, cam, fx, { cv: low, lumi: g.stage === 3 || (g.stage === 2 && g.seen.includes('f_lumi') && !(sc && sc.id === 'f_lumi')) ? lumi : null }); ctx.imageSmoothingEnabled = false; ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); const q = shake > 0 ? (shake % 4 < 2 ? 1 : -1) * (shake > 12 ? 2 : 1) * S : 0; ctx.drawImage(low, q, q, VW * S, VH * S); };
    if (mode === 'title') drawTitle(); else if (mode === 'dex') drawDex(); else if (mode === 'help' && back === 'title') drawHelp(); else if (mode === 'load') drawLoad(); else if (mode === 'battle') drawBattle(); else if (mode === 'over') drawOver();
    else if (mode === 'scene') { if (b) drawBattle(); else if (g && !sc.pic) world(); if (!g && !sc.pic) { ctx.fillStyle = INK; ctx.fillRect(0, 0, W, H); } btns = []; drawScene(); } else if (g) { world(); hud(); if (mode !== 'play') btns = []; if (mode === 'pause') drawPause(); if (mode === 'help') drawHelp(); if (mode === 'retry') drawRetry(); if (mode === 'clear') drawClear(); }
    if (fade > 0) { ctx.fillStyle = `rgba(18,10,26,${fade / 24})`; ctx.fillRect(0, 0, W, H); }
    [low, lx] = lowW; VH = VHw;
  }
  function frame(t) { if (dead) return; raf = requestAnimationFrame(frame); const d = Math.min(100, t - (last || t)); last = t; acc += d; let n = 0; while (acc >= 16.6 && n < 5) { update(); acc -= 16.6667; n++; } if (n === 5) acc = 0; if (n || !raf) render(); }

  // ───────── 입력 ─────────
  const KEYMAP = { ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyE: 'ride', KeyK: 'skill', ShiftLeft: 'skill', ShiftRight: 'skill', KeyQ: 'swap' };
  function click(id) { const f = btns.find((a) => a.id === id); if (f && f.fn) { f.fn(); return true; } return false; }
  function onKey(e) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (['title', 'over'].includes(mode) && document.activeElement !== cv && !full) return; const live = ['play', 'battle', 'dex', 'scene'].includes(mode); if (c === 'KeyF' && !e.repeat && opts.onFull) { e.preventDefault(); opts.onFull(!full); return; } if (!live && !['Space', 'Enter', 'Escape'].includes(c)) return; if (mode === 'title' && !['Space', 'Enter'].includes(c)) return; if (mode === 'title' && document.activeElement !== cv && !full) return;
    if (/^(Arrow|Space|Tab|Key[WASDEKQ]$|Shift|Escape|Enter|Digit[1-9])/.test(c)) e.preventDefault(); if (e.repeat) return; keys.add(c); const ok = c === 'Space' || c === 'Enter';
    if (mode === 'load') return; if (mode === 'scene') { if (sc.pick) { if (c === 'Digit1') click('k0'); if (c === 'Digit2') click('k1'); } else if (ok || c === 'KeyE') next(); else if (c === 'Escape') skip(); return; }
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
    test: { get mode() { return mode; }, set mode(v) { mode = v; }, get g() { return g; }, get b() { return b; }, get btns() { return btns; }, get cam() { return cam; }, enter, update, render, click, press, resize, openDex, play, next, skip, get sc() { return sc; }, get ending() { return ending; }, sel(i) { dexSel = i; }, get view() { return { W, H, VW, VH, S, u }; }, dex, cv },
  };
}
