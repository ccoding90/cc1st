// ⚔️ 대결 공통 규칙: 능력치 · 상성 · 이긴 뒤 포식. 실제 싸움은 arena.js(실시간), 달리기는 race.js
import { SPECIES, TYPE_CHART } from './species.js';

export const WIN_K = 0.09, POW_K = 0.1;

export function typeMul(a, d) { return TYPE_CHART[a]?.[d] ?? 1; }
// 대결을 이길 때마다 모두 조금씩, '힘 흡수'를 고르면 모든 친구가 크게 강해진다 (g.pow = 흡수 횟수)
export function monStats(m, g) {
  const b = SPECIES[m.sid].base, k = 1 + g.wins * WIN_K + (g.pow || 0) * POW_K;
  return { max: Math.round((86 + b.hp * 0.44) * k), atk: (14 + b.atk * 0.38) * k, def: b.def };
}
export const meEls = (g, b) => [SPECIES[b.me.sid].el, ...g.team[b.me.idx].els];
export function bestEl(g, b) { const d = SPECIES[b.foe.sid].el; return meEls(g, b).reduce((a, e) => (typeMul(e, d) > typeMul(a, d) ? e : a)); }

// 포식: power = 힘을 흡수(능력치 + 속성), ride = 새 탈것으로 얻기
export function devour(g, b, how) {
  if (b.phase !== 'choice') return;
  const f = SPECIES[b.foe.sid], m = g.team[b.me.idx];
  if (how === 'power') { g.pow = (g.pow || 0) + 1; m.ate++; if (f.el !== SPECIES[m.sid].el && !m.els.includes(f.el)) m.els.push(f.el); }
  b.how = how; b.phase = 'eat'; b.pt = 0; b.ev.push({ name: 'eat' }); g.eaten++; g.wins++;
}
