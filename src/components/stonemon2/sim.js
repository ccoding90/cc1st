// ⚙️ 횡스크롤 규칙 엔진 (화면 · 소리와 분리된 순수 계산). 1초에 60번 step(g, input) 을 부른다.
//  화면에 알릴 일은 g.ev 에 쌓는다: { type:'sfx'|'fx'|'battle'|'clear'|'say'|'retry'|'befriend'|'egg'|'saved' ... }
import { STAGES, T, TS, ROWS, isSolid, isLiquid, isOneWay, isIcy } from './stages.js';
import { SPECIES, SKILL, POOLS, STARTERS, rideStat, idOf } from './species.js';

export const FOOT = { w: 10, h: 20 };
export const RIDE = { w: 18, h: 28 };
const GRAV = 0.42, VMAX = 7.2;

export function rand(g) { // 저장 가능한 난수
  g.seed = (g.seed * 16807) % 2147483647;
  return g.seed / 2147483647;
}
const choose = (g, a) => a[Math.floor(rand(g) * a.length)];

export function newRun(seed = 1 + Math.floor(Math.random() * 2e9)) {
  return { seed, stage: 0, hearts: 5, maxHearts: 5, team: [], cur: 0, eaten: 0, wins: 0, pow: 0, frames: 0, falls: 0, seen: [] };
}
export function newMon(sid) { return { sid, hp: 100, els: [], ate: 0 }; }

// 스테이지 불러오기 — cp: 다시 시작할 깃발 번호(-1 = 처음)
export function loadStage(run, cp = -1, doneTrainers = []) {
  const st = STAGES[run.stage]();
  const g = {
    ...run, seen: [...(run.seen || [])], team: run.team.map((m) => ({ ...m, els: [...m.els] })), areas: st.areas, w: st.w, theme: st.theme, name: st.name, sub: st.sub, t: 0, tiles: new Uint8Array(st.w * ROWS),
    temp: [], shots: [], ev: [], cp, doneTrainers: [...doneTrainers],
    p: { x: st.start * TS, y: 0, vx: 0, vy: 0, w: FOOT.w, h: FOOT.h, face: 1, ground: false, coyote: 0, buf: 0, hang: null, hangCd: 0, climb: 0, vine: -1, vineCd: 0, ride: false, inv: 0, cd: 0, dash: 0, shield: 0, surf: 0, air: 0, glide: false, drop: 0, run: 0, hurt: 0, freeze: 0, on: -1 },
    safe: null, gust: 0,
  };
  st.cols.forEach((c, x) => c.forEach((v, y) => { g.tiles[y * st.w + x] = v; }));
  let trainers = 0, flags = 0;
  g.ents = st.ents.map((e, i) => {
    const o = { ...e, id: i, s: 0, t: 0 };
    if (e.kind === 'trainer') { o.no = trainers++; o.sid = choose(g, POOLS.trainer[run.stage][e.tier] || POOLS.trainer[run.stage][0]); o.done = doneTrainers.includes(o.no); }
    if (e.kind === 'flag') { o.no = flags++; o.on = o.no <= cp; }
    if (e.kind === 'wild') { o.sid = choose(g, POOLS.wild[e.skill]); }
    if (e.kind === 'egg') { o.sid = STARTERS[e.pick]; o.done = run.team.length > 0; }
    if (e.kind === 'log') { o.x0 = e.x; o.y0 = e.y; }
    if (e.kind === 'roller') o.x0 = e.x;
    if (e.kind === 'vine') { o.a = 0.5; o.va = 0; o.t = e.phase; }
    if (e.kind === 'crumble') { o.y0 = e.y; }
    if (e.kind === 'icicle') { o.y0 = e.y; }
    if (e.kind === 'frozen') o.sid = idOf(e.sid);
    if (e.kind === 'scene') o.s = g.seen.includes(e.tale) ? 1 : 0;
    return o;
  });
  if (g.team.length) openFence(g);
  if (cp >= 0) { const f = g.ents.find((e) => e.kind === 'flag' && e.no === cp); if (f) g.p.x = f.x; }
  const p = g.p;
  p.y = groundY(g, p.x + p.w / 2) - p.h; p.ground = true;
  g.safe = { x: p.x, y: p.y + p.h };
  if (g.team.length) for (const m of g.team) m.hp = Math.max(m.hp, 60);
  return g;
}
function groundY(g, x) { const tx = Math.floor(x / TS); for (let r = 0; r < ROWS; r++) if (isSolid(tile(g, tx, r)) && !isSolid(tile(g, tx, r - 1)) && r > 4) return r * TS; return 14 * TS; }
export function runOf(g) { // 스테이지를 넘어 이어지는 기록만
  const { seed, stage, hearts, maxHearts, team, cur, eaten, wins, pow, frames, falls, seen, path } = g;
  return { seed, stage, hearts, maxHearts, team, cur, eaten, wins, pow, frames, falls, seen, path };
}
export const tile = (g, x, y) => (x < 0 || x >= g.w ? T.SOLID : y < 0 ? (g.tiles[x] === T.SOLID ? T.SOLID : T.AIR) : y >= ROWS ? T.AIR : g.tiles[y * g.w + x]);
const setT = (g, x, y, v) => { if (x >= 0 && x < g.w && y >= 0 && y < ROWS) g.tiles[y * g.w + x] = v; };
function tempTile(g, x, y, v, life) { if (x < 0 || x >= g.w || y < 0 || y >= ROWS) return; const f = g.temp.find((a) => a.x === x && a.y === y); if (f) { f.life = Math.max(f.life, life); return; } g.temp.push({ x, y, was: tile(g, x, y), life }); setT(g, x, y, v); }
function openFence(g) { for (let i = 0; i < g.tiles.length; i++) if (g.tiles[i] === T.FENCE) g.tiles[i] = T.AIR; }
const sfx = (g, name) => g.ev.push({ type: 'sfx', name });
const fx = (g, name, x, y, o) => g.ev.push({ type: 'fx', name, x, y, ...o });
const say = (g, text) => g.ev.push({ type: 'say', text });

export const mon = (g) => g.team[g.cur] || null;
export const skillKind = (g) => { const m = mon(g); return m ? SPECIES[m.sid].skill : null; };
const riding = (g, kind) => g.p.ride && (!kind || skillKind(g) === kind);

const overlap = (a, bx, by, bw, bh) => a.x < bx + bw && a.x + a.w > bx && a.y < by + bh && a.y + a.h > by;
function solidAt(g, x, y, w, h) {
  const x0 = Math.floor(x / TS), x1 = Math.floor((x + w - 0.01) / TS), y0 = Math.floor(y / TS), y1 = Math.floor((y + h - 0.01) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (isSolid(tile(g, tx, ty))) return true;
  return false;
}

function moveX(g, dx) {
  const p = g.p; p.x += dx;
  if (!solidAt(g, p.x, p.y, p.w, p.h)) return false;
  if (dx > 0) p.x = Math.floor((p.x + p.w - 0.01) / TS) * TS - p.w; else p.x = (Math.floor(p.x / TS) + 1) * TS;
  p.vx = 0; return true;
}
function platforms(g) { // 움직이는 · 무너지는 발판 (위에서만 밟힘)
  return g.ents.filter((e) => (e.kind === 'crumble' && e.s < 2) || e.kind === 'log' || (e.kind === 'phase' && e.on));
}
function moveY(g, dy) {
  const p = g.p; const b0 = p.y + p.h; p.y += dy; p.on = -1;
  if (dy < 0) { if (solidAt(g, p.x, p.y, p.w, p.h)) { p.y = (Math.floor(p.y / TS) + 1) * TS; p.vy = 0; } return false; }
  const b1 = p.y + p.h;
  let best = Infinity, on = -1;
  const tx0 = Math.floor(p.x / TS), tx1 = Math.floor((p.x + p.w - 0.01) / TS);
  for (let ty = Math.floor(b0 / TS) - 1; ty <= Math.floor(b1 / TS); ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const t = tile(g, tx, ty), top = ty * TS;
    if (b0 <= top + 0.01 && b1 >= top && (isSolid(t) || (isOneWay(t) && !p.drop) || (isLiquid(t) && p.surf > 0 && !isLiquid(tile(g, tx, ty - 1))))) best = Math.min(best, top);
  }
  for (const e of platforms(g)) if (p.x + p.w > e.x && p.x < e.x + e.w && b0 <= e.y + 3 && b1 >= e.y && e.y < best && !p.drop) { best = e.y; on = e.id; }
  if (best < Infinity) { p.y = best - p.h; p.vy = 0; p.on = on; return true; }
  return false;
}

// 다침: kind = fire(불) poison(독) cold(추위) spike(가시) fall(추락 · 액체)
function hurt(g, kind, { respawn = false } = {}) {
  const p = g.p;
  if (!respawn && (p.inv > 0 || p.dash > 0 || p.freeze > 0)) return;
  if (!respawn && p.shield > 0) return;
  if (!respawn && riding(g) && ((kind === 'fire' && skillKind(g) === 'fire') || (kind === 'poison' && skillKind(g) === 'bounce') || (kind === 'cold' && skillKind(g) === 'freeze'))) return;
  const m = mon(g);
  if (p.ride && m) {
    m.hp -= respawn ? 34 : 25;
    if (m.hp <= 0) { m.hp = 0; dismount(g, true); say(g, `${SPECIES[m.sid].name}, 지쳐서 돌 속으로 들어갔어요. 깃발에 닿으면 회복돼요.`); }
  } else if (kind !== 'water') g.hearts--;
  p.inv = 90; p.hurt = 24; p.vine = -1; p.hang = null; p.climb = 0;
  sfx(g, 'hurt'); fx(g, 'hit', p.x + p.w / 2, p.y + p.h / 2);
  if (g.hearts <= 0) { g.ev.push({ type: 'retry' }); p.freeze = 9999; return; }
  if (respawn) {
    g.falls++; for (const e of g.ents) if (e.kind === 'chase' && e.s === 1) e.cx = Math.min(e.cx, g.safe.x - 150);
    p.x = g.safe.x; p.y = g.safe.y - p.h; p.vx = 0; p.vy = 0; p.freeze = 26; p.dash = 0; p.surf = 0; p.glide = false; p.on = -1;
    fx(g, 'poof', p.x + p.w / 2, p.y + p.h / 2);
  } else { p.vx = -p.face * 1.6; p.vy = -2.6; p.ground = false; }
}

function resize(g, ride) {
  const p = g.p, n = ride ? RIDE : FOOT, cx = p.x + p.w / 2, b = p.y + p.h;
  let nx = cx - n.w / 2; const ny = b - n.h;
  if (solidAt(g, nx, ny, n.w, n.h)) { let ok = false; for (const d of [4, -4, 8, -8]) if (!solidAt(g, nx + d, ny, n.w, n.h)) { nx += d; ok = true; break; } if (!ok) return false; }
  p.x = nx; p.y = ny; p.w = n.w; p.h = n.h; return true;
}
function mount(g) {
  const p = g.p, m = mon(g);
  if (!m || p.ride) return false;
  if (m.hp <= 0) { const i = g.team.findIndex((a) => a.hp > 0); if (i < 0) { say(g, '친구들이 모두 지쳤어요. 깃발을 찾아가요.'); return false; } g.cur = i; }
  if (!resize(g, true)) return false;
  p.ride = true; p.cd = Math.max(p.cd, 6); sfx(g, 'mount'); fx(g, 'poof', p.x + p.w / 2, p.y + p.h / 2); return true;
}
function dismount(g, force) {
  const p = g.p; if (!p.ride) return;
  p.ride = false; p.dash = 0; p.shield = 0; p.surf = 0; p.glide = false; resize(g, false);
  if (!force) sfx(g, 'dismount'); fx(g, 'poof', p.x + p.w / 2, p.y + p.h / 2);
}
export function swapMon(g, i) { // 다른 친구로 바꾸기
  const p = g.p; if (g.team.length < 2) return;
  let n = i;
  if (n == null) { n = g.cur; for (let k = 1; k < g.team.length; k++) { const c = (g.cur + k) % g.team.length; if (g.team[c].hp > 0) { n = c; break; } } }
  if (n === g.cur || !g.team[n] || g.team[n].hp <= 0) return;
  g.cur = n; p.dash = 0; p.shield = 0; p.surf = 0; p.cd = 20; p.air = 0;
  sfx(g, 'mount'); fx(g, 'poof', p.x + p.w / 2, p.y + p.h / 2);
}
export function addMon(g, sid, extra = {}) { // 친구 추가 → 바로 그 친구로 바꾼다
  const have = g.team.findIndex((m) => m.sid === sid);
  if (have >= 0) { g.team[have].hp = 100; g.cur = have; return g.team[have]; }
  const m = { ...newMon(sid), ...extra }; g.team.push(m); g.cur = g.team.length - 1; return m;
}

// 이어진 같은 타일을 한꺼번에 부순다
function breakFrom(g, tx, ty, kinds, max = 80) {
  const t0 = tile(g, tx, ty); if (!kinds.includes(t0)) return false;
  const q = [[tx, ty]]; let n = 0;
  while (q.length && n < max) { const [x, y] = q.pop(); if (tile(g, x, y) !== t0) continue; setT(g, x, y, T.AIR); n++; if (n % 2) fx(g, t0 === T.THORN ? 'leaf' : t0 === T.ICEBLK ? 'ice' : 'rock', x * TS + 8, y * TS + 8); q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  sfx(g, 'break'); return true;
}

function useSkill(g) {
  const p = g.p, m = mon(g); if (!p.ride || !m) { if (g.team.length) say(g, '먼저 E(탑승)로 친구에 올라타요.'); return; }
  if (p.cd > 0) return;
  const k = SPECIES[m.sid].skill; const cx = p.x + p.w / 2, by = p.y + p.h, ftx = Math.floor((p.face > 0 ? p.x + p.w + 2 : p.x - 2) / TS), row = Math.floor((by - 1) / TS);
  p.cd = SKILL[k].cd; sfx(g, `sk_${k}`); fx(g, `sk_${k}`, cx, by - 10, { face: p.face });
  // 허수아비(튜토리얼)는 어떤 스킬로도 치운다
  for (let d = 0; d < 5; d++) for (let r = row - 2; r <= row; r++) breakFrom(g, ftx + d * p.face, r, [T.DUMMY]);
  if (k === 'dash') { p.dash = 18; p.vy = 0; }
  if (k === 'shield') p.shield = 130;
  if (k === 'neck') {
    let wall = false; for (let d = 0; d < 2; d++) if (isSolid(tile(g, ftx + d * p.face, row)) && isSolid(tile(g, ftx + d * p.face, row - 1))) wall = true;
    const gr = Math.floor((by + 1) / TS); let gap = false; for (let d = 0; d < 4; d++) if (!isSolid(tile(g, ftx + d * p.face, gr)) && !isSolid(tile(g, ftx + d * p.face, gr - 1))) gap = true;
    if (wall || !gap) { p.vy = -9.7; p.ground = false; p.lift = 1; } else for (let d = 0; d < 9; d++) { const x = ftx + d * p.face, t = tile(g, x, gr); if (t === T.AIR || isLiquid(t)) tempTile(g, x, gr, T.BRIDGE, 260); else if (isSolid(t) && d > 0) break; }
  }
  if (k === 'glide') { p.dash = 13; p.air = Math.max(p.air, 1); p.vy = 0; }
  if (k === 'fire') g.shots.push({ x: cx + p.face * 10, y: p.y + 10, vx: p.face * 4.2, life: 55 });
  if (k === 'freeze') {
    const c0 = Math.floor(cx / TS);
    for (let d = 0; d < 10; d++) { const x = c0 + d * p.face; for (let r = 1; r < ROWS; r++) if (isLiquid(tile(g, x, r)) && !isLiquid(tile(g, x, r - 1)) && Math.abs(r - row) < 6) { tempTile(g, x, r, T.FROZEN, 330); break; } }
    for (const e of g.ents) if (e.kind === 'geyser' && Math.abs(e.x - cx) < 170 && (e.x - cx) * p.face > -20) e.ice = 330;
  }
  if (k === 'quake') {
    p.vy = p.ground ? -3.4 : 6; p.ground = false;
    for (let d = -1; d < 4; d++) for (let r = row - 4; r <= row; r++) breakFrom(g, ftx + d * p.face, r, [T.ROCK, T.ICEBLK]);
    for (const e of g.ents) if (e.kind === 'icicle' && e.s < 2 && Math.abs(e.x - cx) < 110) { e.s = 3; e.t = 0; fx(g, 'ice', e.x + 8, e.y + 12); }
  }
  if (k === 'bounce') { p.vy = -9.9; p.ground = false; p.lift = 1; }
  if (k === 'blink') { for (let d = 6; d >= 1; d--) { const nx = p.x + p.face * d * TS; if (nx > 0 && nx + p.w < g.w * TS && !solidAt(g, nx, p.y, p.w, p.h) && !blockedByTrainer(g, nx)) { p.x = nx; p.vy = Math.min(p.vy, 0); p.inv = Math.max(p.inv, 12); break; } } fx(g, 'sk_blink', p.x + p.w / 2, by - 10, { face: p.face }); }
  if (k === 'surf') p.surf = 250;
}
const blockedByTrainer = (g, nx) => g.ents.some((e) => e.kind === 'trainer' && !e.done && g.p.x < e.x && nx + g.p.w > e.x - 6);

export function step(g, I) {
  const p = g.p; g.t++; g.frames++;
  stepEnts(g, I);
  if (p.freeze > 0) { p.freeze--; if (p.inv > 0) p.inv--; return; }
  for (const k of ['inv', 'cd', 'shield', 'surf', 'hangCd', 'vineCd', 'drop', 'hurt']) if (p[k] > 0) p[k]--;
  if (I.jump) p.buf = 7; else if (p.buf > 0) p.buf--;
  if (p.shield === 1) p.shield = 0;

  // ── 말 걸기 · 탑승 ──
  if (I.ride) {
    const cx = p.x + p.w / 2, b = p.y + p.h;
    const near = g.ents.find((e) => (e.kind === 'wild' || (e.kind === 'egg' && !e.done)) && !e.s && Math.abs(e.x + 8 - cx) < 26 && Math.abs(e.y - b) < 40);
    if (near && near.kind === 'wild') {
      near.s = 1; dismount(g, true); addMon(g, near.sid); mount(g); sfx(g, 'friend'); g.ev.push({ type: 'befriend', sid: near.sid });
    } else if (near) {
      g.ents.forEach((e) => { if (e.kind === 'egg') { e.done = true; if (e === near) e.s = 1; } });
      openFence(g); addMon(g, near.sid); mount(g); sfx(g, 'friend'); g.ev.push({ type: 'befriend', sid: near.sid, first: true });
    } else if (p.ride) dismount(g); else if (p.vine < 0 && !p.hang) mount(g);
  }
  if (I.swap) swapMon(g);
  if (I.skill && !p.hang && p.vine < 0) useSkill(g);

  // ── 난간 매달리기 ──
  if (p.climb > 0) { // 올라가는 중
    p.climb--; const h = p.hang; const k = 1 - p.climb / 14;
    p.y = h.top - p.h * k; p.x = h.fromX + (h.toX - h.fromX) * Math.max(0, (k - 0.5) * 2);
    if (p.climb === 0) { p.x = h.toX; p.y = h.top - p.h; p.hang = null; p.ground = true; p.vy = 0; }
    return;
  }
  if (p.hang) {
    p.vx = p.vy = 0; const h = p.hang;
    if (!isSolid(tile(g, h.tx, h.ty))) { p.hang = null; return; }
    if (p.buf > 0 || I.up) { p.buf = 0; const toX = h.dir > 0 ? h.tx * TS + 2 : (h.tx + 1) * TS - p.w - 2; if (!solidAt(g, toX, h.top - p.h, p.w, p.h)) { h.fromX = p.x; h.toX = toX; p.climb = 14; sfx(g, 'climb'); } } else if (I.d || (h.dir > 0 ? I.l : I.r)) { p.hang = null; p.hangCd = 16; }
    return;
  }

  // ── 덩굴 그네 ──
  if (p.vine >= 0) {
    const e = g.ents[p.vine];
    if (I.l) e.va -= 0.0011; if (I.r) e.va += 0.0011;
    if (I.l) p.face = -1; if (I.r) p.face = 1;
    if (I.up) p.grip = Math.max(0.45, p.grip - 0.012); if (I.d) p.grip = Math.min(1, p.grip + 0.012);
    const L = e.len * p.grip;
    p.x = e.x + 8 + Math.sin(e.a) * L - p.w / 2; p.y = e.y + Math.cos(e.a) * L - 4;
    if (p.buf > 0) { p.buf = 0; const v = e.va * L; p.vine = -1; p.vineCd = 26; p.vx = Math.max(-3.4, Math.min(3.4, v * Math.cos(e.a) * 1.15 + ((I.r ? 1 : 0) - (I.l ? 1 : 0)) * 1.0)); p.vy = -5.2 - Math.min(1.2, Math.abs(v) * 0.4); sfx(g, 'jump'); }
    return;
  }

  // ── 달리기 ──
  const m = mon(g), rs = p.ride ? rideStat(m.sid) : { speed: 1.95, jump: 6.35 };
  const dir = (I.r ? 1 : 0) - (I.l ? 1 : 0);
  const footY = Math.floor((p.y + p.h + 1) / TS), under = tile(g, Math.floor((p.x + p.w / 2) / TS), footY);
  const slip = p.ground && isIcy(under) && !riding(g, 'freeze') && p.on < 0;
  let max = rs.speed * (p.surf > 0 ? 1.25 : 1); const acc = slip ? 0.055 : p.ground ? 0.24 : 0.17, fric = slip ? 0.988 : p.ground ? 0.72 : 0.95;
  if (p.dash > 0) {
    p.dash--; const v = skillKind(g) === 'glide' ? 4.4 : 5.0; p.vx = p.face * v; p.vy = 0;
    const tx = Math.floor((p.face > 0 ? p.x + p.w + v : p.x - v) / TS);
    if (skillKind(g) === 'dash') for (let r = Math.floor(p.y / TS); r <= Math.floor((p.y + p.h - 1) / TS); r++) breakFrom(g, tx, r, [T.ROCK, T.ICEBLK, T.DUMMY]);
    if (p.dash === 0) p.vx = p.face * rs.speed;
  } else {
    if (dir) { p.face = dir; if (Math.abs(p.vx) <= max || Math.sign(p.vx) !== dir) { p.vx += dir * acc; if (Math.abs(p.vx) > max && Math.sign(p.vx) === dir) p.vx = dir * max; } else p.vx *= 0.96; } else p.vx *= fric;
    if (Math.abs(p.vx) < 0.03) p.vx = 0;
  }
  if (g.gust && p.dash <= 0 && !riding(g, 'freeze')) p.vx = Math.max(-3, Math.min(3, p.vx + g.gust * (p.ground ? 0.045 : 0.085)));
  if (p.shield > 0) { const tx = Math.floor((p.face > 0 ? p.x + p.w + 2 : p.x - 2) / TS); for (let r = Math.floor(p.y / TS); r <= Math.floor((p.y + p.h - 1) / TS); r++) breakFrom(g, tx, r, [T.THORN]); }

  // ── 점프 ──
  if (p.ground) { p.coyote = 7; p.air = p.ride && skillKind(g) === 'glide' ? 1 : 0; p.lift = 0; } else if (p.coyote > 0) p.coyote--;
  if (p.buf > 0 && I.d && p.ground && (p.on >= 0 || isOneWay(under))) { p.buf = 0; p.drop = 10; p.ground = false; }
  if (p.buf > 0 && p.coyote > 0) { p.vy = -rs.jump; p.buf = 0; p.coyote = 0; p.ground = false; sfx(g, 'jump'); fx(g, 'dust', p.x + p.w / 2, p.y + p.h); } else if (p.buf > 0 && p.air > 0 && !p.ground) { p.vy = -5.7; p.air--; p.buf = 0; sfx(g, 'flap'); fx(g, 'puff', p.x + p.w / 2, p.y + p.h); }
  if (!I.jumpHeld && p.vy < -2.6 && !p.lift && p.dash <= 0) p.vy = -2.6; // 짧게 누르면 낮게
  p.glide = false;
  if (p.dash <= 0) { p.vy = Math.min(VMAX, p.vy + GRAV); if (I.jumpHeld && p.vy > 0.85 && riding(g, 'glide')) { p.vy = 0.85; p.glide = true; } }

  // ── 바닥과 바람 ──
  for (const e of g.ents) if ((e.kind === 'belt' || e.kind === 'draft') && p.x + p.w / 2 > e.x && p.x + p.w / 2 < e.x1) {
    if (e.kind === 'belt') { if (p.ground && p.on < 0) moveX(g, e.dir * e.v); } else if (p.y > e.top && p.dash <= 0) { p.vy = Math.max(p.vy - 0.8, -3.6); p.lift = 1; } else if (p.dash <= 0) p.vy = Math.min(p.vy, 0.6);
  }

  // ── 이동 · 충돌 ──
  if (p.on >= 0) { const e = g.ents[p.on]; if (e && e.dx) moveX(g, e.dx); if (e && e.kind === 'log' && e.dy) p.y += e.dy; }
  const x0 = p.x, wasG = p.ground;
  const hitWall = moveX(g, p.vx);
  for (const e of g.ents) if (e.kind === 'trainer' && !e.done && x0 + p.w <= e.x - 6 && p.x + p.w > e.x - 6) { p.x = e.x - 6 - p.w; p.vx = 0; }
  if (p.x < 0) p.x = 0; if (p.x + p.w > g.w * TS) p.x = g.w * TS - p.w;
  const vy0 = p.vy; p.ground = moveY(g, p.vy);
  if (p.ground && !wasG && vy0 > 4) { sfx(g, 'land'); fx(g, 'dust', p.x + p.w / 2, p.y + p.h); }
  p.run += Math.abs(p.x - x0);

  // 난간 잡기 (내린 상태에서 벽 쪽으로 떨어질 때)
  if (!p.ride && !p.ground && p.vy > -1.2 && !p.hangCd && dir && (hitWall || solidAt(g, p.x + dir * 2, p.y, p.w, p.h))) {
    const tx = Math.floor((dir > 0 ? p.x + p.w + 3 : p.x - 3) / TS);
    for (let ty = Math.floor((p.y - 3) / TS); ty <= Math.floor((p.y + 7) / TS); ty++) {
      const top = ty * TS;
      if (p.y >= top - 3 && p.y <= top + 7 && isSolid(tile(g, tx, ty)) && !isSolid(tile(g, tx, ty - 1)) && !isSolid(tile(g, tx, ty - 2)) && tile(g, tx, ty - 1) !== T.THORN) { p.hang = { dir, tx, ty, top }; p.y = top; p.x = dir > 0 ? tx * TS - p.w : (tx + 1) * TS; p.vx = p.vy = 0; p.face = dir; sfx(g, 'grab'); return; }
    }
  }

  // ── 위험한 것들 ──
  const X0 = Math.floor((p.x + 2) / TS), X1 = Math.floor((p.x + p.w - 2.01) / TS), Y0 = Math.floor((p.y + 2) / TS), Y1 = Math.floor((p.y + p.h - 1) / TS);
  let liquid = 0;
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const t = tile(g, x, y); if (isLiquid(t) && p.y + p.h > y * TS + 6) liquid = t; else if (t === T.THORN || t === T.SPIKE) hurt(g, 'spike'); }
  if (liquid) { fx(g, 'splash', p.x + p.w / 2, p.y + p.h - 6, { liquid }); hurt(g, liquid === T.WATER ? 'water' : 'fall', { respawn: true }); return; }
  if (p.y > ROWS * TS + 10) { hurt(g, 'fall', { respawn: true }); return; }

  // 안전한 자리 기억 (떨어지면 여기로)
  if (p.ground && p.on < 0 && !p.inv) {
    const tx = Math.floor((p.x + p.w / 2) / TS), fy = Math.floor((p.y + p.h + 1) / TS); let ok = true;
    for (let d = -1; d <= 1; d++) { const t = tile(g, tx + d, fy), a = tile(g, tx + d, fy - 1); if (!isSolid(t) || t === T.FROZEN || a === T.THORN || a === T.SPIKE) ok = false; }
    if (ok && !g.ents.some((e) => ['geyser', 'spore', 'laser', 'press'].includes(e.kind) && Math.abs(e.x - p.x) < 34) && !g.ents.some((e) => e.kind === 'roller' && p.x > e.x0 - 24 && p.x < e.x0 + e.len + 24)) g.safe = { x: p.x, y: p.y + p.h };
  }
}

export function stepEnts(g, I) {
  const p = g.p, cx = p.x + p.w / 2; g.gust = 0;
  for (let i = g.temp.length - 1; i >= 0; i--) { const a = g.temp[i]; if (--a.life <= 0) { setT(g, a.x, a.y, a.was); g.temp.splice(i, 1); } }
  for (let i = g.shots.length - 1; i >= 0; i--) {
    const s = g.shots[i]; s.x += s.vx; s.life--; const tx = Math.floor(s.x / TS), ty = Math.floor(s.y / TS); let hit = false;
    for (const r of [ty, ty + 1]) if (breakFrom(g, tx, r, [T.ICEBLK, T.THORN, T.DUMMY])) hit = true;
    if (hit || isSolid(tile(g, tx, ty)) || s.life <= 0) { fx(g, 'burst', s.x, s.y); g.shots.splice(i, 1); }
  }
  for (const e of g.ents) {
    const far = Math.abs(e.x - cx) > 420;
    switch (e.kind) {
      case 'flag':
        if (overlap(p, e.x - 2, e.y - 34, 20, 34)) {
          const tired = g.team.some((m) => m.hp < 100);
          if (!e.on || tired) { for (const m of g.team) m.hp = 100; if (!e.on) { if (g.hearts < g.maxHearts) g.hearts++; g.ents.forEach((f) => { if (f.kind === 'flag' && f.no <= e.no) f.on = true; }); g.cp = Math.max(g.cp, e.no); sfx(g, 'flag'); g.ev.push({ type: 'saved' }); } else sfx(g, 'heal'); fx(g, 'heal', e.x + 8, e.y - 16); }
        } break;
      case 'heart': if (!e.s && overlap(p, e.x + 2, e.y - 14, 12, 14)) { e.s = 1; if (g.hearts < g.maxHearts) g.hearts++; const m = mon(g); if (m) m.hp = Math.min(100, m.hp + 50); sfx(g, 'heal'); fx(g, 'heal', e.x + 8, e.y - 6); } break;
      case 'sign': e.near = Math.abs(e.x + 8 - cx) < 40 && Math.abs(e.y - p.y - p.h) < 60; break;
      case 'crumble':
        if (e.s === 0 && p.on === e.id) { e.s = 1; e.t = 0; sfx(g, 'crack'); } else if (e.s === 1) { if (++e.t > 26) { e.s = 2; e.t = 0; e.vy = 0; if (p.on === e.id) { p.on = -1; p.ground = false; } fx(g, 'rock', e.x + e.w / 2, e.y + 6); } } else if (e.s === 2) { e.t++; e.vy += 0.3; e.y += e.vy; if (e.t > 170) { e.s = 0; e.t = 0; e.y = e.y0; } }
        break;
      case 'log': { const a = ((g.t + e.phase) / e.period) * Math.PI * 2, nx = e.x0 + Math.sin(a) * e.ax, ny = e.y0 + Math.sin(a) * e.ay; e.dx = nx - e.x; e.dy = ny - e.y; e.x = nx; e.y = ny; break; }
      case 'vine': {
        e.va += -Math.sin(e.a) * 0.0021; e.va *= p.vine === e.id ? 0.9995 : e.a > 0.62 || e.a < -0.62 ? 0.985 : 1.0; e.a += e.va; if (e.a > 1.15) { e.a = 1.15; e.va = 0; } if (e.a < -1.15) { e.a = -1.15; e.va = 0; }
        if (p.vine < 0 && !p.ride && !p.ground && !p.vineCd && p.freeze <= 0 && !p.hang) {
          for (let k = 0.5; k <= 1; k += 0.1) { const hx = e.x + 8 + Math.sin(e.a) * e.len * k, hy = e.y + Math.cos(e.a) * e.len * k; if (Math.abs(hx - cx) < 11 && hy > p.y - 4 && hy < p.y + 14) { p.vine = e.id; p.grip = k; e.va += (p.vx / e.len) * 0.55; p.vx = p.vy = 0; p.buf = 0; sfx(g, 'grab'); break; } }
        } break;
      }
      case 'geyser': {
        if (e.ice > 0) { e.ice--; e.s = 0; break; }
        const c = (g.t + e.phase) % 210; e.s = c < 120 ? 0 : c < 155 ? 1 : 2; e.k = c;
        if (e.s === 2) { const h = 82 * Math.min(1, (c - 155) / 10, (210 - c) / 8); e.h = h; if (c === 156 && !far) sfx(g, 'geyser'); if (overlap(p, e.x + 2, e.y - h, e.w - 4, h)) hurt(g, 'fire'); } break;
      }
      case 'meteor': {
        const inZ = cx > e.x - 60 && cx < e.x1;
        if (inZ && g.t % e.every === 0) { const tx = Math.max(e.x, Math.min(e.x1, cx + p.vx * 34 + (rand(g) - 0.35) * 120)); (e.list = e.list || []).push({ x: tx + 95, y: -30, tx, t: 0 }); if (e.list.length > 8) e.list.shift(); }
        if (e.list) for (let i = e.list.length - 1; i >= 0; i--) { const r = e.list[i]; r.t++; if (r.t < 34) continue; r.x -= 1.5; r.y += 3.7; if (overlap(p, r.x - 6, r.y - 6, 12, 12)) { if (p.shield <= 0) hurt(g, e.look === 'star' ? 'star' : 'fire'); r.y = 9999; } if (r.y > 9000 || isSolid(tile(g, Math.floor(r.x / TS), Math.floor((r.y + 6) / TS))) || r.y > ROWS * TS) { fx(g, 'burst', r.x, Math.min(r.y, 9000)); if (r.y < 9000) sfx(g, 'boom'); e.list.splice(i, 1); } }
        break;
      }
      case 'laser': { const c = (g.t + e.phase) % e.period, on = e.period * 0.62; e.s = c > on ? 2 : c > on - 34 ? 1 : 0; e.k = c; if (Math.floor(c) === Math.floor(on) + 1 && !far) sfx(g, 'zap'); if (e.s === 2 && overlap(p, e.x + 5, e.y - e.h, 6, e.h)) hurt(g, 'spark'); break; }
      case 'press': { const c = (g.t + e.phase) % 210; e.s = c < 100 ? 0 : c < 126 ? 1 : c < 134 ? 2 : c < 168 ? 3 : 4; e.d = e.s < 2 ? 0 : e.s === 2 ? (c - 126) / 8 : e.s === 3 ? 1 : 1 - (c - 168) / 42; if (c === 134 && !far) { sfx(g, 'boom'); fx(g, 'dust', e.x + e.w / 2, e.y); } const b = e.y - e.h + e.h * e.d; if (e.d > 0 && (e.s === 2 || e.s === 3) && overlap(p, e.x + 2, b - 90, e.w - 4, 90)) hurt(g, 'crush'); break; }
      case 'phase': { const c = (g.t + e.phase) % 210; e.k = c; const on = c < 140; if (e.on && !on && p.on === e.id) { p.on = -1; p.ground = false; } e.on = on; break; }
      case 'roller': { const a = (g.t * e.v) % (e.len * 2); e.x = e.x0 + (a < e.len ? a : e.len * 2 - a); e.rot = (e.x - e.x0) / 9; const y = e.look === 'saw' ? 12 : 9 + Math.abs(Math.sin(g.t / 13)) * 7; e.up = y; if (overlap(p, e.x - 6, e.y - y - 6, 12, 14)) hurt(g, 'spike'); break; }
      case 'spore': { const c = (g.t + e.phase) % 210; e.k = c; e.r = c < 95 ? 0 : c < 110 ? ((c - 95) / 15) * 27 : c < 185 ? 27 : ((210 - c) / 25) * 27; if (e.r > 14) { const dx = cx - (e.x + 8), dy = p.y + p.h / 2 - (e.y - 14); if (dx * dx + dy * dy < (e.r + 5) ** 2) hurt(g, 'poison'); } break; }
      case 'icicle':
        if (e.s === 0) { if (Math.abs(e.x + 8 - cx) < 30 && p.y > e.y) { e.s = 1; e.t = 0; sfx(g, 'crack'); } } else if (e.s === 1) { if (++e.t > 24) { e.s = 2; e.vy = 0; } } else if (e.s === 2) { e.vy = Math.min(7, e.vy + 0.36); e.y += e.vy; if (overlap(p, e.x + 4, e.y, 8, 20)) { hurt(g, 'cold'); e.s = 3; e.t = 0; fx(g, 'ice', e.x + 8, e.y + 14); } else if (isSolid(tile(g, Math.floor((e.x + 8) / TS), Math.floor((e.y + 18) / TS)))) { e.s = 3; e.t = 0; fx(g, 'ice', e.x + 8, e.y + 14); if (!far) sfx(g, 'ice'); } } else if (++e.t > 190) { e.s = 0; e.y = e.y0; }
        break;
      case 'scene': if (!e.s && p.ground && p.freeze <= 0 && cx > e.x && cx < e.x + 160) { e.s = 1; if (!g.seen.includes(e.tale)) { g.seen.push(e.tale); g.ev.push({ type: 'scene', id: e.tale }); } } break;
      case 'shard': if (!e.s && overlap(p, e.x - 2, e.y - 8, 20, 20)) { e.s = 1; sfx(g, 'shard'); fx(g, 'heal', e.x + 8, e.y); g.ev.push({ type: 'shard', id: e.tale }); } break;
      case 'shroom': if (e.t > 0) e.t--; if (p.freeze <= 0 && p.vy >= 0 && p.vine < 0 && !p.hang && overlap(p, e.x - 3, e.y - 10, 22, 10)) { p.vy = -e.pow; p.ground = false; p.coyote = 0; p.lift = 1; p.dash = 0; e.t = 22; sfx(g, 'boing'); fx(g, 'sk_bounce', e.x + 8, e.y - 10); } break;
      case 'chase': { // 뒤에서 밀려오는 안개 · 눈사태
        if (e.s === 0 && p.freeze <= 0 && cx > e.x && cx < e.x1) { e.s = 1; e.cx = e.x - 210; sfx(g, 'rumble'); g.ev.push({ type: 'chase', look: e.look }); }
        if (e.s !== 1) break; if (cx > e.x1) { e.s = 2; g.ev.push({ type: 'chaseEnd', look: e.look }); break; }
        if (p.freeze <= 0) e.cx = Math.max(e.cx + e.v, cx - 250); if (g.t % 50 === 0) sfx(g, 'rumble');
        if (p.freeze <= 0 && e.cx > p.x + 4) { e.cx = e.x - 230; g.safe = { x: e.x - 8, y: groundY(g, e.x) }; hurt(g, 'chase', { respawn: true }); e.cx = e.x - 230; } break;
      }
      case 'wind': if (cx > e.x && cx < e.x1) { const c = g.t % e.period; const k = c < 110 ? 0 : c < 135 ? (c - 110) / 25 : c < 235 ? 1 : Math.max(0, 1 - (c - 235) / 25); g.gust = k * e.dir; e.k = k; if (c === 112) sfx(g, 'wind'); } else e.k = 0; break;
      case 'trainer': if (!e.done && !e.lock && p.freeze <= 0 && e.x - (p.x + p.w) < 26 && e.x > p.x && p.ground) { e.lock = true; p.vx = 0; g.ev.push({ type: 'battle', id: e.id }); } else if (e.done && e.s < 60) e.s++; break;
      case 'goal': if (!e.s && overlap(p, e.x + 2, e.y - 40, 26, 40)) { e.s = 1; p.vx = 0; p.freeze = 9999; g.ev.push({ type: 'clear' }); } break;
      default: break;
    }
  }
}
export function trainerDone(g, id) { const e = g.ents[id]; e.done = true; e.s = 0; g.doneTrainers.push(e.no); }
