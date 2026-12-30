// 🏁 달리기 대결 규칙 (화면과 분리). 세 줄 트랙을 달리며 장애물을 뛰어넘고, 기운 알을 모아 질주한다. 먼저 도착하면 승리
//  input = { up, down, jump, boost } (모두 누른 순간만 true)
import { SPECIES } from './species.js';

export const LANES = 3;
export function startRace(g, ent, area, rnd = Math.random) {
  const no = ent.lv || 1, len = 5600 + no * 170, lv = Math.min(1, no / 12), items = [];
  let x = 420, last = -1;
  while (x < len - 240) { // 한 줄은 반드시 비워 두고 나머지에 장애물을 놓는다
    const open = Math.floor(rnd() * LANES), r = rnd();
    if (r < 0.62) { for (let l = 0; l < LANES; l++) if (l !== open && rnd() < 0.62 + lv * 0.3) items.push({ x: x + (rnd() - 0.5) * 20, lane: l, kind: rnd() < 0.72 ? 'hurdle' : 'mud' }); } else if (r < 0.74) for (let l = 0; l < LANES; l++) items.push({ x, lane: l, kind: 'hurdle' }); // 세 줄 모두 막히면 뛰어넘기
    else { const l = open === last ? (open + 1) % LANES : open; items.push({ x, lane: l, kind: 'pad' }); }
    if (rnd() < 0.75) { const l = Math.floor(rnd() * LANES); for (let i = 0; i < 2; i++) items.push({ x: x + 78 + i * 24, lane: l, kind: 'orb' }); } last = open;
    x += 158 - lv * 24 + rnd() * 60;
  }
  const run = (sid, lane, o) => ({ sid, lane, ly: lane, x: 60, v: 0, y: 0, vy: 0, stun: 0, boost: 0, slow: 0, en: 0, inv: 0, top: 2.72 + Math.min(20, SPECIES[sid].base.spd) * 0.014, ...o });
  const m = g.team[g.team[g.cur].hp > 0 ? g.cur : Math.max(0, g.team.findIndex((a) => a.hp > 0))];
  return { mode: 'race', area, entId: ent.id, no, trainer: ent.name, foeSid: ent.sid, mech: !!ent.mech, len, items, rnd, t: 0, pt: 0, phase: 'intro', msg: '', mt: 0, ev: [], pops: [], result: null, me: run(m.sid, 2, { me: 1, idx: g.team.indexOf(m) }), foe: run(ent.sid, 0, { top: 2.77 + no * 0.008, skill: 0.72 + lv * 0.14 }) };
}
const ev = (b, name, o) => b.ev.push({ name, ...o });
function stepRunner(b, r, I) {
  if (r.stun > 0) r.stun--; if (r.inv > 0) r.inv--; if (r.boost > 0) r.boost--; if (r.slow > 0) r.slow--;
  if (I.up && r.lane > 0 && r.stun <= 0) { r.lane--; if (r.me) ev(b, 'ok'); } if (I.down && r.lane < LANES - 1 && r.stun <= 0) { r.lane++; if (r.me) ev(b, 'ok'); }
  r.ly += (r.lane - r.ly) * 0.25;
  if (I.jump && r.y === 0 && r.stun <= 0) { r.vy = 5.4; r.y = 0.01; if (r.me) ev(b, 'jump'); }
  if (r.y > 0) { r.y += r.vy; r.vy -= 0.34; if (r.y <= 0) { r.y = 0; r.vy = 0; if (r.me) ev(b, 'land'); } }
  if (I.boost && r.en >= 3 && r.boost <= 0) { r.en -= 3; r.boost = 85; if (r.me) ev(b, 'sk_dash'); }
  const top = r.stun > 0 ? 0.5 : (r.top + (r.adj || 0)) * (r.slow > 0 ? 0.6 : 1) + (r.boost > 0 ? 1.7 : 0); r.v += (top - r.v) * (r.v > top ? 0.12 : 0.045); r.x += r.v;
  const lane = Math.round(r.ly); for (const i of b.items) {
    if (i.x < r.x - 12 || i.x > r.x + 12 || i.lane !== lane) continue;
    if (i.kind === 'hurdle' && r.y < 13 && r.inv <= 0) { if (r.boost > 0) { r.boost = 0; r.inv = 50; i.hit = 1; ev(b, 'break', { r }); } else { r.stun = 34; r.inv = 90; i.hit = 1; ev(b, 'hurt', { r }); if (r.me) b.shake = 12; } } else if (i.kind === 'hurdle' && r.y >= 13 && !(i.jump || []).includes(r)) { (i.jump = i.jump || []).push(r); r.en = Math.min(6, r.en + 1); if (r.me) { ev(b, 'perfect'); b.pops.push({ text: '좋아! 기운 +1', t: 0 }); } }
    if (i.kind === 'mud' && r.y < 6 && r.inv <= 0 && r.slow < 10) { r.slow = 40; if (r.me) ev(b, 'sk_bounce'); }
    if (i.kind === 'pad' && r.y < 6 && r.boost < 40) { r.boost = 56; if (r.me) ev(b, 'sk_dash'); }
    if (i.kind === 'orb' && !(i.got || []).includes(r) && r.y < 26) { (i.got = i.got || []).push(r); r.en = Math.min(6, r.en + 1); if (r.me) ev(b, 'heal'); }
  }
}
function brain(b, r) { // 상대: 앞을 보고 줄을 바꾸거나 뛰어넘는다. 가끔 실수한다
  const I = {}, ahead = (l, a, z) => b.items.find((i) => i.lane === l && (i.kind === 'hurdle' || i.kind === 'mud') && i.x > r.x + a && i.x < r.x + z);
  const o = ahead(r.lane, 12, 96); if (o && o !== r.seen) { r.seen = o; r.plan = b.rnd() < r.skill ? (b.rnd() < 0.5 && o.kind === 'hurdle' ? 'jump' : 'move') : 'miss'; }
  if (o && r.plan === 'move') { const f = [r.lane - 1, r.lane + 1].filter((l) => l >= 0 && l < LANES && !ahead(l, -10, 110)); if (f.length) { if (f[0] < r.lane) I.up = 1; else I.down = 1; r.plan = 'done'; } else r.plan = o.kind === 'hurdle' ? 'jump' : 'done'; }
  if (o && r.plan === 'jump' && o.x - r.x < 34) { I.jump = 1; r.plan = 'done'; }
  if (r.en >= 3 && b.rnd() < 0.012) I.boost = 1; const gap = r.x - b.me.x; r.adj = gap > 150 ? -0.22 : gap > 60 ? -0.1 : gap < -220 ? 0.2 : gap < -90 ? 0.1 : 0; return I;
}
export function stepRace(b, I) {
  b.t++; b.pt++; if (b.shake > 0) b.shake--; if (b.mt > 0 && --b.mt === 0) b.msg = ''; b.pops = b.pops.filter((p) => ++p.t < 44);
  if (b.phase === 'intro') { if ([60, 100, 140].includes(b.pt)) ev(b, 'blip'); b.msg = b.pt < 60 ? '' : b.pt < 100 ? '3' : b.pt < 140 ? '2' : '1'; if (b.pt > 180) { b.phase = 'fight'; b.pt = 0; b.msg = '달려!'; b.mt = 50; ev(b, 'go'); } return; }
  if (b.phase !== 'fight') { for (const r of [b.me, b.foe]) { r.v *= 0.96; r.x += r.v; if (r.y > 0) { r.y = Math.max(0, r.y + r.vy); r.vy -= 0.34; } r.ly += (r.lane - r.ly) * 0.25; } return; }
  stepRunner(b, b.me, I); stepRunner(b, b.foe, brain(b, b.foe));
  if (b.me.x >= b.len || b.foe.x >= b.len) { const w = b.me.x >= b.foe.x; b.phase = w ? 'win' : 'lose'; b.pt = 0; b.msg = w ? '먼저 도착했다!' : '한발 늦었다…'; b.mt = 999; ev(b, w ? 'win' : 'lose'); }
}
