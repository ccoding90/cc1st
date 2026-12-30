// ⚔️ 조련사 대결 규칙 (화면과 분리). 물기로 기운을 모으고 → 속성 기술로 크게 때리고 → 큰 공격은 막기로 받아친다.
import { SPECIES, ELEMENTS, TYPE_CHART } from './species.js';

const FOE_NAMES = ['견습 또리', '불돌 조련사', '덤불 조련사', '서리 조련사'];
const BOSS_NAMES = ['', '용암지기 홍두', '숲지기 모람', '얼음왕 백한'];
// 대결 순서(0~7)별 상대 세기
const HP_K = [0.65, 1.0, 1.15, 1.4, 1.6, 1.75, 1.9, 1.95];
const ATK_K = [0.65, 1.0, 1.15, 1.4, 1.55, 1.75, 1.85, 1.85];

export const WIN_K = 0.09, POW_K = 0.1;

export function typeMul(a, d) { return TYPE_CHART[a]?.[d] ?? 1; }
// 대결을 이길 때마다 모두 조금씩, '힘 흡수'를 고르면 모든 친구가 크게 강해진다 (g.pow = 흡수 횟수)
export function monStats(m, g) {
  const b = SPECIES[m.sid].base, k = 1 + g.wins * WIN_K + (g.pow || 0) * POW_K;
  return { max: Math.round((86 + b.hp * 0.44) * k), atk: (14 + b.atk * 0.38) * k, def: b.def };
}
export function startBattle(g, ent, rnd = Math.random) {
  const no = Math.min(7, [0, 1, 3, 5][g.stage] + (g.stage ? ent.tier : 0));
  const f = SPECIES[ent.sid], me = g.team[g.cur].hp > 0 ? g.cur : Math.max(0, g.team.findIndex((m) => m.hp > 0));
  const s = monStats(g.team[me], g), hp = Math.round((80 + f.base.hp * 0.5) * HP_K[no]);
  const b = {
    entId: ent.id, no, boss: !!ent.boss, final: !!ent.final, trainer: ent.name || (ent.boss ? BOSS_NAMES[g.stage] : FOE_NAMES[g.stage]), rnd,
    foe: { sid: ent.sid, hp, max: hp, atk: (13 + f.base.atk * 0.42) * ATK_K[no], def: f.base.def, intent: 'bite', shake: 0, flash: 0 },
    me: { idx: me, sid: g.team[me].sid, ...s, hp: s.max, shake: 0, flash: 0, guard: false },
    energy: 1, turn: 0, phase: 'intro', t: 0, msg: '', timing: 0, move: null, pops: [], result: null, ev: [],
  };
  nextIntent(b); return b;
}
function nextIntent(b) { const r = b.rnd(); b.foe.intent = b.turn === 0 ? 'bite' : r < 0.46 ? 'bite' : r < 0.74 ? 'heavy' : 'el'; if (b.no === 0 && b.turn === 1) b.foe.intent = 'heavy'; }
export const meEls = (g, b) => [SPECIES[b.me.sid].el, ...g.team[b.me.idx].els];
export function bestEl(g, b) { const d = SPECIES[b.foe.sid].el; return meEls(g, b).reduce((a, e) => (typeMul(e, d) > typeMul(a, d) ? e : a)); }
const dmg = (atk, def, pow, mul, rnd) => Math.max(1, Math.round(atk * pow * mul * (0.92 + rnd() * 0.16) * (44 / (44 + def))));

export function choose(g, b, act, idx) { // 명령 고르기
  if (b.phase !== 'pick') return false;
  if (act === 'el' && b.energy < 2) { b.msg = '기운이 2칸 필요해요. 물기나 막기로 모아요.'; b.ev.push('no'); return false; }
  if (act === 'swap') {
    const c = idx != null ? idx : (() => { for (let k = 1; k < g.team.length; k++) { const i = (b.me.idx + k) % g.team.length; if (!b.used?.includes(i)) return i; } return -1; })();
    if (c < 0 || c === b.me.idx) { b.msg = '바꿀 친구가 없어요.'; b.ev.push('no'); return false; }
    const ratio = b.me.hp / b.me.max, s = monStats(g.team[c], g);
    Object.assign(b.me, { idx: c, sid: g.team[c].sid, ...s, hp: Math.max(1, Math.round(s.max * ratio)) }); b.msg = `${SPECIES[b.me.sid].name}, 나와라!`; b.ev.push('mount');
    b.move = 'swap'; b.t = 0; if (b.turn > 0 || b.freeUsed) b.phase = 'foe'; else { b.freeUsed = true; b.msg += ' (첫 교체는 공짜)'; } if (b.phase === 'foe') b.t = -20; return true;
  }
  b.move = act; b.ev.push('ok');
  if (act === 'guard') { b.me.guard = true; b.energy = Math.min(5, b.energy + 1); b.msg = '몸을 낮추고 버틴다!'; b.phase = 'foe'; b.t = -14; } else { b.phase = 'time'; b.t = 0; }
  return true;
}
export const cursorAt = (t) => { const k = (t % 64) / 32; return k < 1 ? k : 2 - k; }; // 0~1 왕복
export function tapTiming(g, b, force) { // 타이밍 막대: 가운데일수록 세다
  if (b.phase !== 'time') return;
  const d = Math.abs((force ?? cursorAt(b.t)) - 0.5); b.grade = d < 0.075 ? 'perfect' : d < 0.22 ? 'good' : 'miss';
  const tm = { perfect: 1.45, good: 1.1, miss: 0.75 }[b.grade];
  const f = SPECIES[b.foe.sid], el = b.move === 'el' ? bestEl(g, b) : 'primal', mul = b.move === 'el' ? typeMul(el, f.el) : 1;
  if (b.move === 'el') b.energy -= 2; else b.energy = Math.min(5, b.energy + 1);
  b.hit = { d: dmg(b.me.atk, b.foe.def, b.move === 'el' ? 1.75 : 1, mul * tm, b.rnd), el, mul }; b.phase = 'me'; b.t = 0;
  b.msg = b.move === 'el' ? `${ELEMENTS[el].name} 기술!` : '꽉 물었다!';
}
export function stepBattle(g, b) {
  b.t++; const F = b.foe, M = b.me;
  for (const s of [F, M]) { if (s.shake > 0) s.shake--; if (s.flash > 0) s.flash--; }
  b.pops = b.pops.filter((p) => ++p.t < 46);
  if (b.phase === 'intro' && b.t > 90) { b.phase = 'pick'; b.t = 0; b.msg = g.team.length > 1 && (typeMul(SPECIES[F.sid].el, SPECIES[M.sid].el) > 1 || typeMul(bestEl(g, b), SPECIES[F.sid].el) < 1) ? '상성이 불리해요! 첫 교체는 공짜예요.' : '어떻게 할까?'; }
  if (b.phase === 'time' && b.t > 64 * 3) tapTiming(g, b, 0);
  if (b.phase === 'me') {
    if (b.t === 22) {
      const h = b.hit; F.hp = Math.max(0, F.hp - h.d); F.shake = 16; F.flash = 6; b.pops.push({ who: 'foe', text: String(h.d), t: 0, big: b.grade === 'perfect' }); b.ev.push(b.move === 'el' ? `el_${h.el}` : 'bite');
      if (b.grade === 'perfect') b.ev.push('perfect');
      b.msg = `${{ perfect: '완벽한 타이밍! ', good: '', miss: '빗맞았다. ' }[b.grade]}${b.move === 'el' ? (h.mul > 1 ? '효과가 굉장하다!' : h.mul < 1 ? '효과가 약하다…' : '제대로 들어갔다!') : '기운이 1칸 찼다.'}`;
    }
    if (b.t > 62) { if (F.hp <= 0) { b.phase = 'win'; b.t = 0; b.msg = `${SPECIES[F.sid].name}, 쓰러졌다!`; b.ev.push('win'); } else { b.phase = 'foe'; b.t = 0; } }
  }
  if (b.phase === 'foe') {
    const kind = F.intent;
    if (b.t === 1) b.msg = { bite: `${SPECIES[F.sid].name}의 물기!`, heavy: `${SPECIES[F.sid].name}의 큰 공격!`, el: `${SPECIES[F.sid].name}의 ${ELEMENTS[SPECIES[F.sid].el].name} 기술!` }[kind];
    if (b.t === 26) {
      const e = SPECIES[F.sid].el, mul = kind === 'el' ? typeMul(e, SPECIES[M.sid].el) : 1; let d = dmg(F.atk, M.def, { bite: 0.95, heavy: 1.9, el: 1.25 }[kind], mul, b.rnd);
      if (M.guard) d = Math.max(1, Math.round(d * (kind === 'heavy' ? 0.12 : 0.45)));
      M.hp = Math.max(0, M.hp - d); M.shake = M.guard ? 6 : 16; M.flash = 6; b.pops.push({ who: 'me', text: String(d), t: 0 }); b.ev.push(kind === 'el' ? `el_${e}` : M.guard ? 'guard' : 'bite');
      if (M.guard && kind === 'heavy' && M.hp > 0) { const c = dmg(M.atk, F.def, 1.15, 1, b.rnd); F.hp = Math.max(0, F.hp - c); F.shake = 14; F.flash = 6; b.energy = Math.min(5, b.energy + 1); b.pops.push({ who: 'foe', text: String(c), t: -10, big: true }); b.msg = '막고 받아쳤다! 기운도 1칸 더.'; b.ev.push('perfect'); }
    }
    if (b.t > 66) {
      M.guard = false;
      if (M.hp <= 0) { b.phase = 'lose'; b.t = 0; b.msg = '스톤몬이 쓰러졌다…'; b.ev.push('lose'); } else if (F.hp <= 0) { b.phase = 'win'; b.t = 0; b.msg = `${SPECIES[F.sid].name}, 쓰러졌다!`; b.ev.push('win'); } else { b.turn++; nextIntent(b); b.phase = 'pick'; b.t = 0; b.msg = '어떻게 할까?'; }
    }
  }
  if (b.phase === 'win' && b.t > 70) { b.phase = 'choice'; b.t = 0; }
  if (b.phase === 'eat' && b.t > 110) b.result = 'win';
  if (b.phase === 'lose' && b.t > 170) b.result = 'lose';
}
// 포식: power = 힘을 흡수(능력치 + 속성), ride = 새 탈것으로 얻기
export function devour(g, b, how) {
  if (b.phase !== 'choice') return;
  const f = SPECIES[b.foe.sid], m = g.team[b.me.idx];
  if (how === 'power') { g.pow = (g.pow || 0) + 1; m.ate++; if (f.el !== SPECIES[m.sid].el && !m.els.includes(f.el)) m.els.push(f.el); }
  b.how = how; b.phase = 'eat'; b.t = 0; b.ev.push('eat'); g.eaten++; g.wins++;
}
