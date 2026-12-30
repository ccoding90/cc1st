// ⚔️ 실시간 대결 규칙 (화면과 분리). 위에서 내려다본 원형장에서 자유롭게 움직이며 싸운다.
//  royal: 여럿이 함께 싸워 마지막 하나가 남는 배틀로얄 · duel: 1대1 · dodge: 싸우지 않고 장애물만 피하는 버티기 대결
//  1초에 60번 stepArena(g, b, input) 을 부른다. input = { mx, my(-1~1), fire(Q), skill(W), roll(E), ult(R), swap }
//  fire 가 맞을 때마다 me.ult 스택이 1씩 쌓이고, ULT_MAX 가 되면 스톤몬 고유 필살기(ults.js)를 쓸 수 있다
import { SPECIES, POOLS } from './species.js';
import { monStats, typeMul, bestEl } from './battle.js';
import { ULT_MAX, castUlt, stepUlts, wire } from './ults.js';

// 대결 순서(0~14)별 세기: 대장 체력, 공격 / 끼어든 스톤몬은 이보다 약하다
const HP_K = (n) => 1.25 + n * 0.32 + n * n * 0.004;
const TOUGH = (n) => (n ? (n > 8 ? 1.26 : 1.2) : 1); // 필살기가 생긴 만큼 상대도 더 버틴다
const ATK_K = (n) => ((n ? 0.98 : 0.7) + n * 0.078) * (n > 8 ? 1.08 : 1);
export const SK_CD = { dash: 200, shield: 330, neck: 190, glide: 200, fire: 210, freeze: 230, quake: 250, bounce: 260, blink: 230, surf: 240 };
const ROLL = 15, ROLL_CD = 52;
const RIVAL_NAMES = ['방랑객 두리', '사냥꾼 노을', '떠돌이 마루', '쌍둥이 아람', '쌍둥이 가람', '돌깨비 단단', '바람꾼 여울', '약초꾼 솔', '별난이 콩새', '막내 다솜', '돌장수 억새', '길잃은 바다'];

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ev = (b, name, o) => b.ev.push({ name, ...o });
const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

function fighter(b, sid, o) {
  const s = SPECIES[sid];
  const f = { id: b.nid++, sid, el: s.el, kind: s.skill, x: 0, y: 0, vx: 0, vy: 0, kx: 0, ky: 0, r: 9, n: 32, a: 0, face: 1, hp: 1, max: 1, atk: 1, def: s.base.def, spd: 1.25 + Math.min(20, s.base.spd) * 0.022, cd: 40, sk: 150, roll: 0, rollCd: 0, inv: 0, stun: 0, slow: 0, shield: 0, dash: 0, dult: null, ult: 0, flash: 0, shake: 0, lunge: 0, drop: 50, team: b.nid, out: 0, ko: 0, think: 0, tx: 0, ty: 0, power: 0, ...o };
  b.fs.push(f); return f;
}
const free = (b, x, y, r) => !b.obs.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r);

export function startArena(g, ent, area, rnd = Math.random) {
  const mode = ent.fight || 'duel', no = ent.lv || 0, big = mode === 'royal';
  const b = { mode, area, entId: ent.id, no, boss: !!ent.boss, final: ent.final || '', trainer: ent.name, foeSid: ent.sid, mech: !!ent.mech, look: ent.look || '', rnd, nid: 0, t: 0, phase: 'intro', pt: 0, msg: '', fs: [], shots: [], zones: [], items: [], obs: [], ev: [], feed: [], pops: [], casts: [], wells: [], cut: null, result: null, w: big ? 620 : mode === 'dodge' ? 380 : 440, h: big ? 480 : mode === 'dodge' ? 300 : 340, kills: 0, haz: 0 };
  // 바위와 나무: 숨을 곳이자 길을 막는 것
  if (mode !== 'dodge') for (let i = 0, n = big ? 15 : 6; i < 200 && b.obs.length < n; i++) { const o = { x: 50 + rnd() * (b.w - 100), y: 56 + rnd() * (b.h - 96), r: 9 + rnd() * 7, v: Math.floor(rnd() * 3) }; if (Math.hypot(o.x - b.w / 2, o.y - b.h / 2) > 46 && free(b, o.x, o.y, 44)) b.obs.push(o); }
  const place = (f, i, n) => { const a = Math.PI + (i / n) * Math.PI * 2; f.x = b.w / 2 + Math.cos(a) * b.w * 0.36; f.y = b.h / 2 + Math.sin(a) * b.h * 0.34; b.obs = b.obs.filter((o) => Math.hypot(o.x - f.x, o.y - f.y) > o.r + 26); };
  const mi = g.team[g.cur].hp > 0 ? g.cur : Math.max(0, g.team.findIndex((m) => m.hp > 0));
  const st = monStats(g.team[mi], g), me = fighter(b, g.team[mi].sid, { me: 1, idx: mi, name: '나', atk: st.atk, def: st.def, max: st.max, hp: st.max, r: 8 });
  b.me = me; const rivals = big ? ent.rivals || 5 : 0, total = rivals + 2; place(me, 0, total);
  const s = SPECIES[ent.sid], bossN = ent.boss ? (mode === 'dodge' ? 48 : 64) : 40;
  const foe = fighter(b, ent.sid, { foe: 1, boss: ent.boss ? 1 : 0, name: ent.name, n: bossN, r: ent.boss ? 17 : 11, atk: (13 + s.base.atk * 0.3) * ATK_K(no), spd: (ent.boss ? 1.05 : 1.2) + Math.min(20, s.base.spd) * 0.014, pats: PATTERNS[ent.look] || [], wait: 150, act: null, mech: b.mech });
  foe.max = foe.hp = Math.round((74 + s.base.hp * 0.42) * HP_K(no) * (ent.boss ? 1.5 : 1) * (mode === 'duel' && no > 4 ? 1.4 : 1) * TOUGH(no)); b.foe = foe; place(foe, Math.floor(total / 2), total);
  const names = RIVAL_NAMES.slice(); const pool = POOLS.rival[g.stage] || POOLS.rival[1];
  for (let i = 0; i < rivals; i++) { const sid = pool[Math.floor(rnd() * pool.length)], r = SPECIES[sid], f = fighter(b, sid, { name: names.splice(Math.floor(rnd() * names.length), 1)[0], atk: (13 + r.base.atk * 0.3) * ATK_K(no) * 0.62, mech: b.mech && i % 2 === 0, drop: 50 + i * 7 }); f.max = f.hp = Math.round((70 + r.base.hp * 0.3) * HP_K(no) * 0.42 * TOUGH(no)); let k = i + 1; if (k >= Math.floor(total / 2)) k++; place(f, k, total); }
  if (!no) me.ult = ULT_MAX / 2; // 첫 대결에서는 필살기를 꼭 한 번 써 볼 수 있게 반쯤 채워 준다
  if (mode === 'dodge') { me.hp = me.max = 3; foe.hp = foe.max = 3; foe.r = 11; b.left = 45 * 60; }
  const R0 = Math.hypot(b.w, b.h) / 2 + 10; b.ring = { x: b.w / 2, y: b.h / 2, r: R0, fx: b.w / 2, fy: b.h / 2, fr: R0, tx: b.w / 2, ty: b.h / 2, tr: R0, t: 0, step: -1, move: 0 };
  if (mode === 'dodge') { b.ring.r = 9999; b.ring.fr = 9999; }
  b.count = b.fs.length; b.msg = mode === 'dodge' ? '장애물을 피해요!' : big ? '마지막까지 살아남아요!' : '쓰러뜨려요!';
  return b;
}
export const alive = (b) => b.fs.filter((f) => !f.out && !f.minion).length;

// ───── 맞고 때리기 ─────
function pop(b, f, text, big) { b.pops.push({ x: f.x, y: f.y - f.n * 0.8, text, big, t: 0, me: f.me }); if (b.pops.length > 14) b.pops.shift(); }
export function strike(g, b, f, from, pow, el, o = {}) {
  if (f.out || (f.inv > 0 && !(o.ult && f.leap)) || f.drop > 0 || b.phase !== 'fight') return false;
  if (from && from.team === f.team) return false;
  if (b.mode === 'dodge') { f.hp--; f.inv = 80; f.flash = 10; f.shake = 14; ev(b, 'bite', { x: f.x, y: f.y - 10, me: f.me }); pop(b, f, '앗!', 1); if (f.hp <= 0) knock(g, b, f, null); return true; }
  if (f.shield > 0 && !o.pierce) { ev(b, 'guard', { x: f.x, y: f.y - 10 }); return false; }
  let k = 1; if (from && !from.me && !f.me) k = from.foe ? 0.75 : f.foe ? 0.22 : 0.5; if (!from) k = 1;
  const mul = el === 'primal' || !el ? 1 : o.ult ? Math.max(1, typeMul(el, f.el)) : typeMul(el, f.el), crit = from && from.me && b.rnd() < 0.08 ? 1.6 : 1;
  if (o.ult) { const c = o.ult, had = c.dealt[f.id] || 0; pow = Math.max(0.04, Math.min(pow, c.cap - had)); c.dealt[f.id] = had + pow; } // 한 번의 필살기가 한 상대에게 주는 피해의 한도
  const atk = from ? from.atk * (from.power > 0 ? 1.35 : 1) : f.max / 9;
  const d = Math.max(1, Math.round(atk * pow * mul * crit * k * (0.92 + b.rnd() * 0.16) * (from ? 44 / (44 + f.def) : 1)));
  f.hp -= d; f.flash = 7; f.shake = 9; if (f.me) f.inv = Math.max(f.inv, 16);
  if (o.push && from) { const a = o.pa ?? angle(from, f), w = f.boss ? 0.25 : 1; f.kx += Math.cos(a) * o.push * w; f.ky += Math.sin(a) * o.push * w; }
  if (o.stun && !f.boss) f.stun = Math.max(f.stun, f.me ? o.stun * 0.5 : o.stun); if (o.slow) f.slow = Math.max(f.slow, o.slow);
  if ((from && from.me) || f.me) pop(b, f, String(d), mul > 1 || crit > 1); if (from && from.me && mul > 1) ev(b, 'perfect'); ev(b, el && el !== 'primal' ? `el_${el}` : 'bite', { x: f.x, y: f.y - f.n * 0.35, me: f.me, big: pow > 1 });
  if (f.hp <= 0) knock(g, b, f, from); return true;
}
function knock(g, b, f, from) {
  if (f.me && b.mode !== 'dodge' && !b.saved && g.team.length > 1) { b.saved = 1; b.swapCd = 0; f.hp = f.max * 0.5; swapIn(g, b); f.inv = 120; f.stun = 0; b.msg = `${SPECIES[f.sid].name}, 이어서 싸운다!`; b.mt = 110; ev(b, 'mount', { x: f.x, y: f.y - 8 }); ev(b, 'sk_shield', { x: f.x, y: f.y - 8 }); return; } // 한 번은 다른 친구가 이어 싸운다
  f.hp = 0; f.out = 1; f.act = null; ev(b, 'ko', { x: f.x, y: f.y, me: f.me, foe: f.foe }); if (f.minion) return;
  if (from) { from.ko++; if (from.me) { b.kills++; from.hp = Math.min(from.max, from.hp + from.max * 0.14); pop(b, from, '회복!', 0); } }
  b.feed.push({ t: 0, a: from ? from.name : '폭풍', b: f.name, me: from?.me, lost: f.me }); if (b.feed.length > 4) b.feed.shift();
  if (b.mode === 'royal' && !f.me && b.rnd() < 0.7) b.items.push({ x: f.x, y: f.y, kind: b.rnd() < 0.6 ? 'berry' : 'power', t: 0 });
  if (f.foe) for (const m of b.fs) if (m.minion) { m.out = 1; m.hp = 0; }
}
const shoot = (b, f, a, v, o = {}) => b.shots.push({ x: f.x + Math.cos(a) * (f.r + 3), y: f.y - f.n * 0.22 + Math.sin(a) * (f.r + 3), vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4, life: 64, pow: 0.34, el: 'primal', from: f, ...o });
const zone = (b, f, o) => { b.zones.push({ from: f, x: f ? f.x : 0, y: f ? f.y : 0, r: 30, warn: 42, life: 10, t: 0, pow: 1, el: f ? f.el : 'primal', hit: [], ...o }); };
export function aimOf(b, f, range = 210) { let best = null, bd = 1e9; for (const o of b.fs) { if (o === f || o.out || o.drop > 0 || o.hide || o.team === f.team) continue; const d = dist(o, f) - (Math.cos(angle(f, o) - f.a) > 0.4 ? 26 : 0) + (o.minion ? 14 : 0); if (dist(o, f) < range && d < bd) { bd = d; best = o; } } return best; }

// ───── 기술 10종 ─────
function useSkill(g, b, f, aim) {
  const k = f.kind, a = aim ? angle(f, aim) : f.a, el = f.me ? bestEl(g, { me: f, foe: { sid: (aim || b.foe).sid } }) : f.el, big = f.me ? 1 : 0.8; f.sk = Math.round(SK_CD[k] * (f.me ? 1 : 1.5)); f.a = a; if (Math.abs(Math.cos(a)) > 0.2) f.face = Math.cos(a) > 0 ? 1 : -1;
  ev(b, `sk_${k}`, { x: f.x, y: f.y - 8, el });
  if (k === 'dash') { f.dash = 17; f.dult = null; f.da = a; f.dv = 5.6; f.dp = 1.45 * big; f.dh = []; f.del = el; f.inv = Math.max(f.inv, f.me ? 20 : 0); }
  if (k === 'shield') { f.shield = 110; zone(b, f, { r: 38, warn: 0, life: 6, pow: 0.8 * big, el, push: 5 }); }
  if (k === 'neck') zone(b, f, { shape: 'arc', a, wide: 1.15, r: 82, warn: f.me ? 5 : 22, life: 8, pow: 1.4 * big, el, push: 5 });
  if (k === 'glide') { f.kx -= Math.cos(a) * 5; f.ky -= Math.sin(a) * 5; f.inv = Math.max(f.inv, 12); for (let i = -2; i <= 2; i++) shoot(b, f, a + i * 0.17, 4.3, { pow: 0.52 * big, el, r: 5, life: 58, look: 'feather' }); }
  if (k === 'fire') shoot(b, f, a, 3.7, { pow: 0.6 * big, el, r: 7, life: 60, boom: 34, bp: 0.95 * big, look: 'ball' });
  if (k === 'freeze') for (let i = -3; i <= 3; i++) shoot(b, f, a + i * 0.14, 3 + (i % 2 ? 0.5 : 0), { pow: 0.34 * big, el, r: 5, life: 44, slow: 90, look: 'ice' });
  if (k === 'quake') zone(b, f, { r: 72, warn: f.me ? 8 : 30, life: 8, pow: 1.25 * big, el, stun: 42, push: 3 });
  if (k === 'bounce') { const d = aim ? Math.min(120, dist(f, aim)) : 80; f.leap = { t: 0, n: 30, x0: f.x, y0: f.y, x1: f.x + Math.cos(a) * d, y1: f.y + Math.sin(a) * d }; f.inv = Math.max(f.inv, 32); zone(b, f, { x: f.leap.x1, y: f.leap.y1, r: 42, warn: 30, life: 8, pow: 1.15 * big, el, cloud: 1, push: 3 }); }
  if (k === 'blink') { if (aim) { f.x = aim.x - Math.cos(a) * -(aim.r + 18); f.y = aim.y + Math.sin(a) * (aim.r + 18); f.a = angle(f, aim); f.face = -f.face; } else { f.x += Math.cos(a) * 80; f.y += Math.sin(a) * 80; } f.inv = Math.max(f.inv, 18); zone(b, f, { r: 36, warn: f.me ? 4 : 22, life: 7, pow: 1.35 * big, el, stun: 24 }); ev(b, 'sk_blink', { x: f.x, y: f.y - 8, el }); }
  if (k === 'surf') for (let i = -2; i <= 2; i++) shoot(b, { ...f, x: f.x - Math.sin(a) * i * 11, y: f.y + Math.cos(a) * i * 11 }, a, 3.1, { from: f, pow: 0.5 * big, el, r: 8, life: 62, push: 4, pierce: 1, look: 'wave' });
}

// ───── 대장의 공격 ─────  look 마다 쓰는 기술이 다르다. 모두 바닥에 예고가 먼저 보인다
export const PATTERNS = {
  tori: ['fan'], hongdu: ['charge', 'rain', 'ringshot'], moram: ['cloud', 'fan', 'slam'], serin: ['charge', 'fan', 'cross'], mammoth: ['slam', 'ringshot', 'charge'], baekya: ['spiral', 'slam', 'cross', 'fan'],
  saran: ['burrow', 'fan', 'ringshot'], mujin: ['cross', 'call', 'rain', 'spiral'], ara: ['charge', 'spiral', 'rain'], king: ['slam', 'cross', 'rain', 'spiral', 'ringshot', 'charge'],
};
function bossAct(g, b, f, T) {
  const rage = f.hp < f.max * 0.5, sp = rage ? 0.78 : 1;
  if (!f.act) { if (--f.wait > 0 || !T) return false; const list = f.pats.filter((p) => p !== f.lastP && !(p === 'call' && b.fs.filter((m) => m.minion && !m.out).length > 1)); const n = list[Math.floor(b.rnd() * list.length)]; if (!n) { f.wait = 90; return false; } f.lastP = n; f.act = { n, t: 0, a: angle(f, T), x: T.x, y: T.y }; ev(b, 'crack', { x: f.x, y: f.y }); if (rage && !f.raged) { f.raged = 1; ev(b, 'roar', { x: f.x, y: f.y }); b.msg = `${f.name}의 스톤몬이 화났다!`; b.mt = 110; } }
  const A = f.act, t = ++A.t, W = Math.round(46 * sp), end = (w) => { f.act = null; f.wait = Math.round((w + b.rnd() * 50) * sp * (b.no > 8 ? 0.85 : 1)); };
  switch (A.n) {
    case 'charge': if (t === 1) { A.len = 210; zone(b, f, { shape: 'line', x: f.x, y: f.y, a: A.a, r: A.len, wide: f.r + 4, warn: W, life: 1, pow: 0, show: 1 }); f.face = Math.cos(A.a) > 0 ? 1 : -1; } if (t === W) { f.dash = 34; f.da = A.a; f.dv = 6.2; f.dp = 1.5; f.dh = []; f.del = f.el; ev(b, 'sk_dash', { x: f.x, y: f.y }); } if (t > W + 36) { if (f.wall) { f.stun = 46; f.wall = 0; ev(b, 'boom', { x: f.x, y: f.y }); } if (rage && !A.again) { A.again = 1; A.t = 0; A.a = angle(f, T || b.me); } else end(110); } break;
    case 'slam': if (t === 1) { const n = 34; f.leap = { t: -14, n, x0: f.x, y0: f.y, x1: clamp(A.x, 30, b.w - 30), y1: clamp(A.y, 40, b.h - 30), high: 1 }; zone(b, f, { x: f.leap.x1, y: f.leap.y1, r: 50, warn: n + 14, life: 9, pow: 1.5, push: 5, stun: 20 }); } if (t === 49) { ev(b, 'boom', { x: f.x, y: f.y, big: 1 }); if (rage) for (let i = 0; i < 10; i++) shoot(b, f, (i / 10) * 6.283, 2.3, { pow: 0.6, el: f.el, r: 5, life: 90 }); } if (t > 62) end(100); break;
    case 'ringshot': if (t % 26 === 14 && t < (rage ? 100 : 70)) { const n = 13, o = (t / 26) * 0.24; for (let i = 0; i < n; i++) shoot(b, f, (i / n) * 6.283 + o, 2.15, { pow: 0.62, el: f.el, r: 5, life: 130 }); ev(b, `el_${f.el}`, { x: f.x, y: f.y, soft: 1 }); } if (t > 112) end(90); break;
    case 'fan': if (t % 30 === 18 && T) { const a = angle(f, T), n = rage ? 3 : 2; for (let i = -n; i <= n; i++) shoot(b, f, a + i * 0.2, 2.9, { pow: 0.6, el: f.el, r: 5, life: 90 }); f.lunge = 8; ev(b, 'slash', { x: f.x, y: f.y, soft: 1 }); } if (t > (rage ? 100 : 70)) end(90); break;
    case 'rain': if (t % 11 === 1 && t < (rage ? 100 : 70) && T) zone(b, f, { x: clamp(T.x + (b.rnd() - 0.5) * 130, 12, b.w - 12), y: clamp(T.y + (b.rnd() - 0.5) * 110, 20, b.h - 10), r: 25, warn: 46, life: 8, pow: 1.05, fall: 1 }); if (t > 130) end(80); break;
    case 'cross': if (t === 1 || (rage && t === 58)) { const o = b.rnd() * 0.8; for (let i = 0; i < 4; i++) zone(b, f, { shape: 'line', x: f.x, y: f.y, a: o + i * Math.PI / 2, r: 420, wide: 9, warn: 50, life: 24, pow: 1.1, beam: 1 }); } if (t > (rage ? 138 : 84)) end(90); break;
    case 'spiral': if (t > 16 && t < (rage ? 150 : 112) && t % 5 === 0) for (let i = 0; i < 2; i++) shoot(b, f, t * 0.09 + i * Math.PI, 2, { pow: 0.55, el: f.el, r: 5, life: 140 }); if (t % 20 === 0) ev(b, 'blip', { soft: 1 }); if (t > 165) end(80); break;
    case 'cloud': if (t === 10 || t === 34 || (rage && t === 58)) { const p = T || b.me; zone(b, f, { x: p.x + p.vx * 12, y: p.y + p.vy * 12, r: 36, warn: 40, life: 210, pow: 0.36, linger: 1 }); } if (t > 74) end(90); break;
    case 'burrow': if (t === 1) { f.hide = 1; f.inv = 200; ev(b, 'rumble', { x: f.x, y: f.y }); } if (t < 74 && T) { f.x += clamp(T.x - f.x, -2.5, 2.5); f.y += clamp(T.y - f.y, -2.5, 2.5); if (t % 5 === 0) ev(b, 'dig', { x: f.x, y: f.y, soft: 1 }); } if (t === 74) zone(b, f, { x: f.x, y: f.y, r: 48, warn: 34, life: 9, pow: 1.5, push: 6 }); if (t === 108) { f.hide = 0; f.inv = 0; ev(b, 'boom', { x: f.x, y: f.y, big: 1 }); f.stun = 40; if (rage) for (let i = 0; i < 9; i++) shoot(b, f, (i / 9) * 6.283, 2.4, { pow: 0.6, el: f.el, r: 5, life: 80 }); } if (t > 116) end(110); break;
    case 'call': if (t === 20) { for (const s of [-1, 1]) { const m = fighter(b, POOLS.minion[Math.floor(b.rnd() * POOLS.minion.length)], { minion: 1, name: '태엽 병사', team: f.team, atk: f.atk * 0.4, mech: 1, n: 24, r: 7, drop: 36 }); m.x = clamp(f.x + s * 40, 20, b.w - 20); m.y = clamp(f.y + 16, 30, b.h - 20); m.max = m.hp = Math.round(f.max * 0.07); } ev(b, 'sk_blink', { x: f.x, y: f.y }); } if (t > 50) end(110); break;
    default: end(60);
  }
  return !!f.act && ['charge', 'slam', 'cross', 'spiral', 'burrow'].includes(A.n);
}

// ───── 상대의 판단 ─────
function think(g, b, f) {
  let T = null, bd = 1e9; for (const o of b.fs) if (o !== f && !o.out && o.team !== f.team && !o.hide) { const d = dist(o, f) * (f.foe && o.me ? 0.55 : f.minion && o.me ? 0.3 : o.foe ? 1.35 : 1); if (d < bd) { bd = d; T = o; } }
  const R = b.ring, out = Math.hypot(f.x - R.tx, f.y - R.ty) > R.tr * 0.86; let ax = 0, ay = 0;
  if (f.boss && bossAct(g, b, f, T)) return [0, 0, T];
  if (--f.think <= 0) {
    f.think = 18 + b.rnd() * 26; f.st = b.rnd() < 0.5 ? 1 : -1; const it = !f.boss && b.items.find((i) => dist(i, f) < 90);
    if (out) { f.tx = R.tx + (b.rnd() - 0.5) * R.tr; f.ty = R.ty + (b.rnd() - 0.5) * R.tr; f.go = 1; } else if (it) { f.tx = it.x; f.ty = it.y; f.go = 1; } else f.go = 0;
  }
  if (f.go) { ax = f.tx - f.x; ay = f.ty - f.y; } else if (T) { const d = dist(f, T), a = angle(f, T), want = f.boss ? 74 : f.minion ? 40 : 96, k = clamp((d - want) / 40, -1, 1); ax = Math.cos(a) * k - Math.sin(a) * 0.7 * f.st; ay = Math.sin(a) * k + Math.cos(a) * 0.7 * f.st; }
  // 바닥 예고와 날아오는 공격 피하기 (가끔 늦는다)
  for (const z of b.zones) if (z.from !== f && z.from?.team !== f.team && inZone(z, f, 8) && (f.id * 7 + Math.floor(z.t / 14)) % 5 > (b.mode === 'dodge' ? (b.no > 5 ? 0 : 1) : f.boss ? 2 : 1)) { if (z.shape === 'line') { ax = -Math.sin(z.a) * f.st; ay = Math.cos(z.a) * f.st; } else { ax = f.x - z.x + 0.1; ay = f.y - z.y; } }
  const l = Math.hypot(ax, ay) || 1; return [ax / l, ay / l, T];
}
export function inZone(z, f, m = 0) {
  const r = f.r * 0.7 + m; if (z.shape === 'line') { const dx = f.x - z.x, dy = f.y - z.y, u = dx * Math.cos(z.a) + dy * Math.sin(z.a), v = -dx * Math.sin(z.a) + dy * Math.cos(z.a); return u > (z.back ? -z.r : 0) && u < z.r && Math.abs(v) < z.wide + r; }
  const d = Math.hypot(f.x - z.x, f.y - z.y); if (d > z.r + r) return false; if (z.shape === 'arc') { let q = Math.atan2(f.y - z.y, f.x - z.x) - z.a; q = Math.atan2(Math.sin(q), Math.cos(q)); return Math.abs(q) < z.wide || d < 18; } return true;
}

// ───── 장애물 피하기 ─────  구역마다 다른 위험. 시간이 갈수록 촘촘해진다
function hazards(b) {
  const t = b.pt, lv = Math.min(1, t / 2000), k = b.look, hard = b.no > 5 ? 1 : 0, every = Math.round(74 - lv * 30 - hard * 14), R = b.rnd, w = b.w, h = b.h;
  if (t % every === 0) { const p = b.fs[R() < 0.5 ? 0 : 1]; zone(b, null, { x: clamp(p.x + (R() - 0.5) * 120, 20, w - 20), y: clamp(p.y + (R() - 0.5) * 90, 30, h - 16), r: 22 + R() * 10, warn: 58 - lv * 14, life: 8, el: k === 'laser' ? 'thunder' : 'poison', fall: 1 }); }
  if (t > 420 && t % (230 - hard * 30) === 0) { const v = R() < 0.5, n = lv > 0.5 ? 2 : 1; for (let i = 0; i < n; i++) { const q = 0.18 + R() * 0.64; zone(b, null, { shape: 'line', x: v ? w * q : 0, y: v ? 0 : h * q, a: v ? Math.PI / 2 : 0, r: 640, wide: 13, warn: 62 - lv * 12, life: 30, el: k === 'laser' ? 'thunder' : 'grass', beam: 1 }); } }
  if (t > 900 && t % 150 === 50) { const s = R() < 0.5 ? 1 : -1, y = 40 + R() * (h - 70); for (let i = 0; i < 3; i++) b.shots.push({ x: s > 0 ? -10 - i * 26 : w + 10 + i * 26, y, vx: s * (2.1 + lv), vy: 0, r: 8, life: 330, pow: 1, el: k === 'laser' ? 'thunder' : 'poison', from: null, look: 'roller', far: 1 }); }
  if (hard && t > 1300 && t % 420 === 0) { const o = R() * 3; for (let i = 0; i < 3; i++) zone(b, null, { shape: 'line', x: w / 2, y: h / 2, a: o + i * 2.094, r: 400, wide: 8, warn: 60, life: 100, el: 'thunder', beam: 1, spin: 0.011 * (R() < 0.5 ? 1 : -1) }); }
}

// ───── 한 걸음 ─────
const RINGS = [[620, 420, 0.62], [430, 380, 0.42], [380, 340, 0.26], [330, 320, 0.13], [300, 300, 0.05]];
function stepRing(g, b) {
  const R = b.ring, S = RINGS[Math.min(RINGS.length - 1, R.step + 1)], base = Math.min(b.w, b.h) * 0.62, quick = b.foe.out || alive(b) <= 2 ? 1.7 : 1; R.t += quick;
  if (R.step >= RINGS.length - 1) { R.r = Math.max(14, R.r - 0.02); } else if (!R.move && R.t >= S[0]) { R.move = 1; R.t = 0; R.fx = R.x; R.fy = R.y; R.fr = Math.min(R.r, Math.hypot(b.w, b.h) / 2); ev(b, 'wind'); } else if (!R.move && R.t >= S[0] - 260 * quick && !R.show) { R.show = 1; R.tr = base * S[2] * 1.5; const m = Math.min(120, R.r * 0.4), a = b.rnd() * 6.283; R.tx = clamp(R.x + Math.cos(a) * m * 0.7, 90, b.w - 90); R.ty = clamp(R.y + Math.sin(a) * m * 0.6, 90, b.h - 80); b.msg = '폭풍이 좁아져요! 하얀 원 안으로!'; b.mt = 120; } else if (R.move) { const k = Math.min(1, R.t / S[1]); R.x = R.fx + (R.tx - R.fx) * k; R.y = R.fy + (R.ty - R.fy) * k; R.r = R.fr + (R.tr - R.fr) * k; if (k >= 1) { R.move = 0; R.show = 0; R.t = 0; R.step++; } }
  if (b.pt % 30 === 0) for (const f of b.fs) if (!f.out && !f.drop && Math.hypot(f.x - R.x, f.y - R.y) > R.r) { f.hp -= f.max * (0.022 + 0.008 * (R.step + 1)) * (f.boss ? 0.35 : 1); f.flash = 4; if (f.me) ev(b, 'storm', { soft: 1 }); if (f.hp <= 0) knock(g, b, f, null); }
}
function moveF(b, f, dx, dy) {
  f.x += dx; f.y += dy; let wall = false; const x0 = f.r + 6, y0 = f.r + 16; if (f.x < x0) { f.x = x0; wall = true; } if (f.x > b.w - x0) { f.x = b.w - x0; wall = true; } if (f.y < y0) { f.y = y0; wall = true; } if (f.y > b.h - f.r) { f.y = b.h - f.r; wall = true; }
  if (!f.leap && !f.hide) for (const o of b.obs) { const d = Math.hypot(f.x - o.x, f.y - o.y), m = o.r + f.r * 0.7; if (d < m) { const k = (m - d) / (d || 1); f.x += (f.x - o.x || 0.1) * k; f.y += (f.y - o.y) * k; wall = true; } } return wall;
}
export function swapIn(g, b, i) {
  const M = b.me, n = g.team.length; if (n < 2 || b.swapCd > 0 || M.out) return false; if (i == null) i = (M.idx + 1) % n; if (i === M.idx) return false;
  const q = M.hp / M.max, s = monStats(g.team[i], g), sp = SPECIES[g.team[i].sid]; Object.assign(M, { idx: i, sid: g.team[i].sid, el: sp.el, kind: sp.skill, max: s.max, atk: s.atk, def: s.def, hp: Math.max(1, s.max * q), spd: 1.25 + Math.min(20, sp.base.spd) * 0.022, sk: Math.max(M.sk, 40), inv: Math.max(M.inv, 24), dash: 0 });
  if (b.mode === 'dodge') { M.max = 3; M.hp = Math.round(q * 3); } b.swapCd = 90; ev(b, 'mount', { x: M.x, y: M.y - 8 }); return true;
}
export function stepArena(g, b, I) {
  if (b.cut) { b.t++; if (++b.cut.t < b.cut.n) return; b.cut = null; } // 필살기 이름이 뜨는 동안은 모두 멈춘다
  b.t++; b.pt++; b.pops = b.pops.filter((p) => ++p.t < 46); b.feed = b.feed.filter((f) => ++f.t < 240); if (b.mt > 0 && --b.mt === 0) b.msg = ''; if (b.swapCd > 0) b.swapCd--; if (b.nope > 0) b.nope--;
  if (b.phase === 'intro') { if (b.pt > 118) { b.phase = 'fight'; b.pt = 0; b.mt = 130; ev(b, 'go'); } return; }
  const over = b.phase !== 'fight', M = b.me;
  if (!over) { if (b.mode === 'dodge') hazards(b); else { stepRing(g, b); stepUlts(g, b); } }
  for (const k of ['skill', 'swap', 'roll', 'ult']) if (I[k]) b.want = { k, t: 24 }; // 구르거나 휘청일 때 누른 버튼은 잠깐 기억했다가 쓴다
  if (b.want && !(M.roll > 0 || M.drop > 0 || M.dash > 0 || M.leap || M.stun > 0)) { I = { ...I, [b.want.k]: true }; b.want = null; } else if (b.want && --b.want.t <= 0) b.want = null;
  for (const f of b.fs) {
    for (const k of ['cd', 'sk', 'rollCd', 'inv', 'stun', 'slow', 'shield', 'flash', 'shake', 'lunge', 'power']) if (f[k] > 0) f[k]--;
    if (f.out) { f.out++; continue; } if (f.drop > 0) { if (--f.drop === 0) ev(b, 'land', { x: f.x, y: f.y, soft: 1 }); continue; }
    let ax = 0, ay = 0, T = null;
    if (over) { f.vx *= 0.8; f.vy *= 0.8; if (f.leap) f.leap = null; continue; }
    if (f.me) { const l = Math.hypot(I.mx, I.my); if (l > 0.15) { ax = I.mx / Math.max(1, l); ay = I.my / Math.max(1, l); f.a = Math.atan2(ay, ax); } T = aimOf(b, f); b.aim = T; } else if (f.stun <= 0) [ax, ay, T] = think(g, b, f);
    if (f.stun > 0) { ax = ay = 0; }
    if (f.leap) { const L = f.leap; L.t++; const k = clamp(L.t / L.n, 0, 1); f.x = L.x0 + (L.x1 - L.x0) * k; f.y = L.y0 + (L.y1 - L.y0) * k; f.z = Math.sin(k * Math.PI) * (L.high ? 74 : 44); if (L.high && L.t > 0) f.inv = Math.max(f.inv, 2); if (L.t >= L.n) { f.leap = null; f.z = 0; ev(b, 'land', { x: f.x, y: f.y }); } moveF(b, f, 0, 0); continue; }
    if (f.dash > 0) { f.dash--; const w = moveF(b, f, Math.cos(f.da) * f.dv, Math.sin(f.da) * f.dv); for (const o of b.fs) if (o !== f && !o.out && !f.dh.includes(o.id) && dist(o, f) < o.r + f.r + 3) { f.dh.push(o.id); strike(g, b, o, f, f.dp, f.del, { push: f.dult ? 2 : 6, pa: f.da, ult: f.dult, pierce: f.dult ? 1 : 0 }); } if (f.dash <= 0) f.dult = null; if (w && f.boss) { f.wall = 1; f.dash = 0; } continue; }
    if (f.hide) continue;
    if (f.roll > 0) { f.roll--; moveF(b, f, Math.cos(f.ra) * 4.3, Math.sin(f.ra) * 4.3); continue; }
    const sp = f.spd * (f.slow > 0 ? 0.6 : 1) * (f.me ? 1.18 : 1) * (f.shield > 0 ? 0.8 : 1); f.vx += (ax * sp - f.vx) * 0.24; f.vy += (ay * sp - f.vy) * 0.24;
    moveF(b, f, f.vx + f.kx, f.vy + f.ky); f.kx *= 0.82; f.ky *= 0.82; f.walk = (f.walk || 0) + Math.hypot(f.vx, f.vy); if (T && !f.me) f.a = angle(f, T); const look = T && (f.me ? I.fire || f.lunge > 0 : 1) ? T.x - f.x : ax; if (Math.abs(look) > 0.2) f.face = look > 0 ? 1 : -1;
    if (f.me) {
      if (I.roll && f.rollCd <= 0 && f.stun <= 0) { f.roll = ROLL; f.rollCd = ROLL_CD; f.inv = Math.max(f.inv, ROLL + 4); f.ra = ax || ay ? Math.atan2(ay, ax) : f.a; ev(b, 'flap', { x: f.x, y: f.y }); }
      if (b.mode !== 'dodge') { if (I.fire && f.cd <= 0 && f.stun <= 0) { const a = T ? Math.atan2(T.y - T.n * 0.2 - (f.y - f.n * 0.22), T.x - f.x) : f.a; shoot(b, f, a, 4.6, { pow: 0.36, r: 4, life: 46, tint: f.el, basic: 1 }); f.cd = 17; f.lunge = 7; ev(b, 'spit', { soft: 1 }); } if (I.skill && f.sk <= 0 && f.stun <= 0) useSkill(g, b, f, T); if (I.ult) { if (f.ult >= ULT_MAX && castUlt(g, b, f)) return; if (f.ult >= ULT_MAX) { b.msg = '상대에게 더 가까이 가서 써요!'; b.mt = 70; } b.nope = 24; ev(b, 'no'); } }
      if (I.swap) swapIn(g, b);
    } else if (b.mode === 'dodge') { for (const s of b.shots) if (Math.abs(s.y - f.y) < 26 && Math.sign(f.x - s.x) === Math.sign(s.vx) && Math.abs(s.x - f.x) < 70) moveF(b, f, 0, f.y > s.y ? 1 : -1); } else if (T && f.stun <= 0 && !f.act) {
      const d = dist(f, T); if (f.cd <= 0 && d < 170) { shoot(b, f, angle(f, T) + (b.rnd() - 0.5) * 0.34, f.minion ? 2.4 : 3, { pow: f.boss ? 0.55 : 0.5, r: 4, life: 74, tint: f.el }); f.cd = (f.boss ? 52 : f.minion ? 90 : 64) + b.rnd() * 34; f.lunge = 7; }
      if (!f.boss && !f.minion && f.sk <= 0 && d < 100 && (b.no > 0 || f.hp < f.max * 0.6)) useSkill(g, b, f, T);
    }
    for (const o of b.fs) if (o !== f && !o.out && !o.hide && !o.leap) { const d = dist(o, f), m = (o.r + f.r) * 0.8; if (d < m && d > 0) { const k = (m - d) / d / 2; f.x += (f.x - o.x) * k; f.y += (f.y - o.y) * k; } }
    for (let i = b.items.length - 1; i >= 0; i--) if (dist(b.items[i], f) < f.r + 9 && !f.minion) { const it = b.items[i]; b.items.splice(i, 1); if (it.kind === 'berry') f.hp = Math.min(f.max, f.hp + f.max * (f.boss ? 0.05 : 0.25)); else f.power = 480; ev(b, 'heal', { x: f.x, y: f.y - 8 }); if (f.me) pop(b, f, it.kind === 'berry' ? '회복!' : '힘이 솟는다!', 0); }
  }
  if (b.mode === 'royal' && !over && b.pt % 420 === 210) { const R = b.ring, a = b.rnd() * 6.283, q = b.rnd() * Math.min(R.r, 200) * 0.8, x = clamp(R.x + Math.cos(a) * q, 30, b.w - 30), y = clamp(R.y + Math.sin(a) * q, 40, b.h - 30); if (b.items.length < 4 && free(b, x, y, 12)) b.items.push({ x, y, kind: b.rnd() < 0.65 ? 'berry' : 'power', t: 0 }); } if (b.mode === 'duel' && !over && b.pt % 900 === 700 && !b.items.length) b.items.push({ x: b.w / 2 + (b.rnd() - 0.5) * 120, y: b.h / 2 + (b.rnd() - 0.5) * 80, kind: 'berry', t: 0 });
  for (const i of b.items) i.t++;
  for (let i = b.shots.length - 1; i >= 0; i--) {
    const s = b.shots[i]; if (s.home && !over) { const o = b.fs.filter((e) => !e.out && e.team !== s.from.team && !e.hide && !(e.drop > 0)).sort((p, q) => dist(p, s) - dist(q, s))[0]; if (o) { const v = Math.hypot(s.vx, s.vy), c0 = Math.atan2(s.vy, s.vx), d = Math.atan2(o.y - o.n * 0.22 - s.y, o.x - s.x) - c0, q = c0 + clamp(Math.atan2(Math.sin(d), Math.cos(d)), -s.home, s.home); s.vx = Math.cos(q) * v; s.vy = Math.sin(q) * v; } }
    if (s.orb != null) { s.age = (s.age || 0) + 1; const R = Math.min(78, 26 + s.age * 0.9), q = s.orb + s.age * 0.075; s.x = s.from.x + Math.cos(q) * R; s.y = s.from.y - 6 + Math.sin(q) * R * 0.86; s.vx = -Math.sin(q); s.vy = Math.cos(q); if (s.age % s.again === 0) s.hit = []; if (s.from.out) s.life = 0; } else { s.x += s.vx; s.y += s.vy; } let dead = --s.life <= 0 || (!s.far && (s.x < 2 || s.y < 6 || s.x > b.w - 2 || s.y > b.h + 4));
    if (!dead && !s.far && !s.pierce && !s.fly) for (const o of b.obs) if (Math.hypot(s.x - o.x, s.y + 4 - o.y) < o.r) { dead = true; ev(b, 'chip', { x: s.x, y: s.y, soft: 1 }); break; }
    if (!dead && !over) for (const f of b.fs) { if (f === s.from || f.out || f.drop > 0 || f.hide || (f.z > 14 && !s.ult) || (s.from && f.team === s.from.team) || s.hit?.includes(f.id)) continue; if (Math.hypot(s.x - f.x, s.y - (f.y - f.n * 0.22)) < s.r + f.r) { if (f.shield > 0 && s.from && !s.ult) { s.from = f; s.basic = 0; s.vx *= -1.2; s.vy *= -1.2; s.life = 60; ev(b, 'guard', { x: s.x, y: s.y }); break; } if (f.inv > 0 && !s.pierce) continue; const hit = strike(g, b, f, s.from, s.pow, s.el, { slow: s.slow, push: s.push || 0.8, pa: Math.atan2(s.vy, s.vx), ult: s.ult, pierce: s.ult ? 1 : 0 }); if (hit && s.basic && s.from === M && M.ult < ULT_MAX) { M.ult++; if (M.ult === ULT_MAX) { ev(b, 'ready', { x: M.x, y: M.y - 10 }); pop(b, M, '필살기 준비!', 1); } } if (s.pierce) (s.hit = s.hit || []).push(f.id); else dead = true; break; } }
    if (dead) { if (s.boom && !over) zone(b, s.from, { x: s.x, y: s.y + 4, r: s.boom, warn: 0, life: 8, pow: s.bp, el: s.el, push: 3 }); b.shots.splice(i, 1); }
  }
  for (let i = b.zones.length - 1; i >= 0; i--) {
    const z = b.zones[i]; z.t++; if (z.stick) { z.x = z.from.x; z.y = z.from.y - 4; } if (z.track && !z.track.out && z.t < z.warn - 5) { z.x += (z.track.x - z.x) * 0.3; z.y += (z.track.y - z.y) * 0.3; } if (z.again && z.t > z.warn && (z.t - z.warn) % z.again === 0) z.hit = []; if (z.spin && z.t > z.warn) z.a += z.spin; if (z.from?.out && z.t < z.warn) { b.zones.splice(i, 1); continue; }
    if (z.t === z.warn + 1 && !z.show && !z.dead) ev(b, z.linger ? 'sk_bounce' : `el_${z.el}`, { x: z.x, y: z.y, r: z.r, zone: z, soft: z.beam && !z.from ? 0 : 1 });
    if (z.t > z.warn && !z.show && !z.dead && !over) for (const f of b.fs) { if (f.out || f === z.from || f.hide || (f.z > 14 && !z.ult) || z.hit.includes(f.id) || !inZone(z, f)) continue; if (strike(g, b, f, z.from, z.pow, z.el, { push: z.push, stun: z.stun, slow: z.slow, ult: z.ult, pierce: z.ult ? 1 : 0 }) || f.inv <= 0) { if (z.linger) { z.next = z.next || {}; z.hit.push(f.id); z.next[f.id] = 34; } else z.hit.push(f.id); } }
    if (z.linger && z.next) for (const k in z.next) if (--z.next[k] <= 0) { delete z.next[k]; z.hit = z.hit.filter((q) => q !== +k); }
    if (z.t > z.warn + z.life) { if (z.cloud) zone(b, z.from, { x: z.x, y: z.y, r: 32, warn: 0, life: 120, pow: 0.28, linger: 1, el: z.el }); b.zones.splice(i, 1); }
  }
  if (!over) {
    if (b.mode === 'dodge') { if (b.left > 0) b.left--; else if (M.hp !== b.foe.hp && !M.out && !b.foe.out) { const w = M.hp > b.foe.hp ? b.foe : M; knock(g, b, w, null); } }
    if (M.out) { b.phase = 'lose'; b.pt = 0; b.msg = b.mode === 'dodge' ? '아깝다! 상대가 더 오래 버텼어요' : '스톤몬이 쓰러졌다…'; b.mt = 999; ev(b, 'lose'); } else if (b.fs.every((f) => f.me || f.out)) { b.phase = 'win'; b.pt = 0; b.msg = b.mode === 'dodge' ? '끝까지 버텼다!' : b.mode === 'royal' ? '최후의 하나!' : '이겼다!'; b.mt = 999; b.shots = []; b.zones = []; b.casts = []; b.wells = []; ev(b, 'win'); }
  }
}

wire({ dist, clamp, angle, ev, pop, strike, zone });
