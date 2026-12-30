// 🗺️ 스테이지 설계 — 왼쪽에서 오른쪽으로 '구간'을 이어 붙이는 방식. 숫자 단위는 모두 칸(16px).
import { NAMES } from './config.js';

export const TS = 16;
export const ROWS = 20;
// 타일 종류
export const T = {
  AIR: 0, SOLID: 1, PLAT: 2, ROCK: 3, ICE: 4, ICEBLK: 5, THORN: 6, SPIKE: 7, DUMMY: 8, FENCE: 9,
  LAVA: 20, SWAMP: 21, COLD: 22, WATER: 23,
  BRIDGE: 30, FROZEN: 31, // 스킬로 잠깐 생기는 발판
};
export const isLiquid = (t) => t >= 20 && t < 30;
export const isSolid = (t) => t === 1 || t === 3 || t === 4 || t === 5 || t === 8 || t === 9 || t === 31;
export const isOneWay = (t) => t === 2 || t === 30;
export const isIcy = (t) => t === 4 || t === 31;

class Builder {
  constructor(ground = 14) { this.cols = []; this.x = 0; this.y = ground; this.ents = []; this.top = T.SOLID; this.liq = T.LAVA; this.areas = []; }
  // 구역 시작: 여기부터 하늘 · 땅 · 빛 · 음악이 바뀐다 (scenery.js 의 AREAS)
  area(id) { this.areas.push({ x: this.x, id }); return this; }
  scene(dx, id) { return this.ent('scene', dx, { tale: id }); }
  npc(dx, who, o = {}) { return this.ent('npc', dx, { who, ...o }); }
  shard(dx, dy, id) { return this.ent('shard', dx, { y: (this.y - dy) * TS, tale: id }); } // 기억 조각
  shroom(dx, pow = 9.4) { return this.ent('shroom', dx, { pow }); } // 튀는 버섯
  frozen(dx, sid) { return this.ent('frozen', dx, { sid }); } // 얼음 속 스톤몬
  chase(len, look, v = 1.5) { return this.ent('chase', 0, { x1: (this.x + len) * TS, look, v }); } // 뒤에서 밀려오는 벽
  plat(dx, dy, n) { this.later = this.later || []; this.later.push([this.x + dx, this.y - dy, n]); return this; } // 아래에서 뛰어오를 수 있는 얇은 발판
  ceil(x0, h = 4, amp = 1) { for (let x = x0; x < this.x; x++) { const k = h + Math.round(Math.sin(x * 0.9) * amp * 0.6 + Math.sin(x * 0.37) * amp); for (let y = 0; y <= k; y++) this.set(x, y, T.SOLID); } return this; }
  col(fn) { const c = new Uint8Array(ROWS); fn(c); this.cols.push(c); this.x++; return this; }
  flat(n) { for (let i = 0; i < n; i++) this.col((c) => { for (let r = this.y; r < ROWS; r++) c[r] = r < this.y + 2 ? this.top : T.SOLID; }); return this; }
  // 구덩이: liquid 가 null 이면 낭떠러지
  pit(n, liquid = this.liq) { for (let i = 0; i < n; i++) this.col((c) => { if (liquid) for (let r = this.y + 1; r < ROWS; r++) c[r] = liquid; }); return this; }
  up(n) { this.y -= n; return this; }
  down(n) { this.y += n; return this; }
  set(x, y, t) { if (this.cols[x] && y >= 0 && y < ROWS) this.cols[x][y] = t; return this; }
  fill(x0, x1, y0, y1, t) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) this.set(x, y, t); return this; }
  ent(kind, dx, o = {}) { this.ents.push({ kind, x: (this.x + dx) * TS, y: this.y * TS, ...o }); return this; }
  checkpoint(dx = 1) { return this.ent('flag', dx); }
  sign(dx, text) { return this.ent('sign', dx, { text }); }
  wild(dx, skill) { return this.ent('wild', dx, { skill }); }
  trainer(dx, tier, o = {}) { return this.ent('trainer', dx, { tier, ...o }); }
  heart(dx, dy) { return this.ent('heart', dx, { y: (this.y - dy) * TS }); }
  // 무너지는 발판
  crumble(dx, w = 2, dy = 0) { return this.ent('crumble', dx, { y: (this.y + dy) * TS, w: w * TS }); }
  log(dx, w, ax, ay, period, phase = 0, dy = 0) { return this.ent('log', dx, { y: (this.y + dy) * TS, w: w * TS, ax: ax * TS, ay: ay * TS, period, phase }); }
  vine(dx, len = 5, dy = 8, phase = 0) { return this.ent('vine', dx, { y: (this.y - dy) * TS, len: len * TS, phase }); }
  geyser(dx, w = 1, phase = 0, dy = 1) { return this.ent('geyser', dx, { y: (this.y + dy) * TS, w: w * TS, phase }); }
  spore(dx, phase = 0) { return this.ent('spore', dx, { phase }); }
  icicle(dx, row) { return this.ent('icicle', dx, { y: row * TS }); }
  zone(kind, len, o = {}) { return this.ent(kind, 0, { x1: (this.x + len) * TS, ...o }); }
  // 지금 위치부터 n칸을 두께 thick 의 벽(타일 t)으로 막고, 위쪽은 넘어갈 수 없게 바위로 채운다
  gate(n, h, t) {
    const x0 = this.x;
    this.flat(n);
    this.fill(x0, x0 + n - 1, this.y - h, this.y - 1, t);
    this.fill(x0, x0 + n - 1, 0, this.y - h - 1, T.SOLID);
    return this;
  }
  goal(dx = 6) { return this.ent('goal', dx); }
  done(o) { for (const [x, y, n] of this.later || []) for (let i = 0; i < n; i++) if (this.cols[x + i] && !this.cols[x + i][y]) this.cols[x + i][y] = T.PLAT; return { w: this.cols.length, cols: this.cols, ents: this.ents, start: 3, areas: this.areas, ...o }; }
}

function village() {
  const b = new Builder(14); b.liq = T.WATER; b.area('town');
  b.npc(7, 'granny', { flip: true }).scene(4, 'v_start');
  b.flat(5);
  b.sign(0, `여기는 ${NAMES.village}! 방향키(◀ ▶)로 걸어 봐요.`);
  b.flat(4);
  b.sign(0, '돌알 셋 중 하나를 골라 첫 친구를 만나요. 앞에 서서 E(탑승)!');
  b.flat(3).ent('egg', 0, { pick: 0 }).flat(4).ent('egg', 0, { pick: 1 }).flat(4).ent('egg', 0, { pick: 2 }).flat(4);
  const fx = b.x; b.flat(1).fill(fx, fx, 7, 13, T.FENCE);
  b.flat(4).sign(-1, '점프는 길게 누를수록 높아요. 달리면서 뛰면 더 멀리!').flat(3).up(2).flat(4).pit(2).flat(4).up(1).flat(2).pit(3).down(2).flat(5);
  b.sign(0, '높은 벽은 친구에게서 내려서(E) 점프! 끝을 잡으면 한 번 더 점프해서 올라가요.').flat(4).up(4).flat(6);
  b.heart(-2, 2).flat(3);
  b.sign(0, 'E로 친구에 올라타고 K(스킬)를 써 봐요. 허수아비는 어떤 스킬로도 치울 수 있어요.').flat(6);
  b.gate(2, 4, T.DUMMY).flat(5).down(3).flat(4);
  b.checkpoint(0).flat(5);
  b.sign(0, '조련사가 길을 막으면 대결! 지면 잡아먹혀서 이 마을부터 다시 시작해요.').flat(7);
  b.trainer(0, 0, { name: '견습 또리', who: 'tori', pre: 'v_tori', post: 'v_tori2' }).flat(9);
  b.goal(0).flat(8);
  return b.done({ theme: 'village', name: NAMES.stages[0], sub: '모험의 시작' });
}

function volcano() {
  const b = new Builder(14); b.liq = T.LAVA; b.area('ash');
  b.flat(4).checkpoint(0).flat(6).pit(2).flat(4).pit(3).flat(3).up(2).flat(4).geyser(1, 1, 0).pit(3).flat(4);
  // 무너지는 돌다리
  b.sign(0, '금 간 돌다리는 밟으면 무너져요. 멈추지 말고 달려요!').flat(4);
  b.crumble(1, 2).crumble(4, 2).crumble(7, 2).crumble(10, 2).pit(13).flat(5);
  // 운석 들판
  b.zone('meteor', 20, { every: 58 }).flat(5).heart(0, 3).flat(3).pit(2).flat(4).up(1).flat(3).pit(2).flat(3).down(1);
  b.checkpoint(1).flat(4);
  // 넓은 용암 호수: 활공 · 다리 · 얼리기 중 하나
  b.sign(1, '용암 호수가 너무 넓어요. 근처 친구의 힘을 빌려 볼까요?').flat(3).wild(0, 'glide').flat(5).up(1).flat(2).pit(11).down(1).flat(7);
  b.trainer(0, 0).flat(8);
  // 분출 구간
  b.sign(0, '용암이 부글거리면 곧 솟아올라요. 가라앉을 때 건너요.').flat(3);
  b.geyser(0, 2, 0).pit(2).flat(3).geyser(0, 2, 70).pit(2).flat(3).geyser(0, 3, 140).pit(3).flat(5);
  b.checkpoint(0).flat(3).wild(0, 'dash').flat(5).gate(2, 5, T.ROCK).flat(4);
  // 절벽 오르기 + 무너지는 다리
  b.sign(0, '절벽은 내려서 매달려 올라가요.').flat(3).up(4).flat(4).up(3).flat(4);
  b.crumble(1, 2).crumble(5, 2, 1).crumble(9, 2).pit(12).flat(4).heart(-2, 2);
  b.down(4).zone('meteor', 14, { every: 64 }).flat(5).pit(3).flat(4).down(3).flat(4);
  b.checkpoint(0).flat(8).trainer(0, 1, { boss: true, who: 'hongdu', pre: 'a_boss', post: 'a_boss2' }).flat(9).goal(0).flat(8);
  return b.done({ theme: 'volcano', name: NAMES.stages[1], sub: '붉은 하늘 아래' });
}

// 2탄: 숨은 숲길 → 버섯 동굴 → 숨 막힌 늪 → 어미나무
function forest() {
  const b = new Builder(14); b.liq = T.SWAMP; let c;
  const thorn = (n = 1) => { const x = b.x; b.flat(n); b.fill(x, x + n - 1, b.y - 1, b.y - 1, T.THORN); return b; };
  // ── 1. 숨은 숲길
  b.area('wood').flat(4).checkpoint(0).scene(3, 'f_enter').flat(9); thorn(1); b.flat(5); thorn(2); b.flat(4).up(1).flat(2); thorn(1); b.flat(4);
  b.sign(0, '덩굴에 뛰어들면 매달려요(내린 상태). ◀ ▶로 흔들고 점프로 날아가요.').flat(4);
  b.vine(3, 5, 8).pit(6).flat(4).plat(1, 3, 4).shard(2, 4, 'f1').flat(5).vine(3, 5, 8, 0).vine(9, 5, 8, 60).pit(12).flat(5);
  b.checkpoint(1).flat(5).log(2, 3, 1.5, 0, 200).log(8, 3, 0, 1.5, 180, 40).log(13, 3, 1.5, 0, 200, 90).pit(17).flat(5).heart(-2, 2);
  b.down(1).flat(4); thorn(1); b.flat(4).down(1).scene(2, 'f_lumi').npc(6, 'lumi', { fly: 26 }).flat(9);
  // ── 2. 버섯 동굴 (어둡다. 루미가 길을 밝힌다)
  c = b.x; b.area('hollow').flat(4).checkpoint(0).flat(5).sign(0, '빛나는 버섯을 밟으면 아주 높이 튀어 올라요.').flat(4).shroom(0).flat(2).up(5).flat(6).pit(3).flat(5).down(2).flat(3);
  b.crumble(1, 2).crumble(5, 2, -1).crumble(9, 2).pit(12).flat(4).heart(-2, 3).down(2).flat(4).spore(0, 0).flat(6).spore(0, 80).flat(6);
  b.shroom(0, 8.6).flat(3).pit(5).shard(2, 7, 'f2').flat(3).shroom(0, 9.8).flat(2).up(5).flat(5).down(2).flat(4).pit(3).flat(4).down(2).flat(5);
  b.ceil(c + 3, 2, 1);
  b.checkpoint(0).flat(8).trainer(0, 0, { name: '또리', who: 'tori', pre: 'f_tori', post: 'f_tori2' }).flat(10);
  // ── 3. 숨 막힌 늪
  b.area('mire').flat(2).checkpoint(0).scene(2, 'f_mire').flat(5).sign(0, '보라색 포자는 잠깐 퍼졌다가 사라져요. 사라질 때 지나가요.').flat(4);
  b.spore(0, 0).flat(6).spore(0, 70).flat(3); thorn(1); b.flat(4).log(2, 3, 1.5, 0, 190).log(8, 3, 1.5, 0, 210, 60).pit(12).flat(5).spore(0, 140).flat(6);
  b.sign(0, '늪이 너무 넓어요. 물 위를 달리는 친구가 근처에 있어요.').flat(3).wild(0, 'surf').flat(5).pit(20).flat(5);
  b.checkpoint(0).flat(5).chase(74, 'fog', 1.45).flat(9).pit(2).flat(8).up(1).flat(6).pit(3).flat(7).up(1).flat(4).pit(2).flat(6).down(2).flat(8).pit(3).flat(7).up(1).flat(6).down(1).flat(4).scene(2, 'f_fog').flat(6);
  // ── 4. 어미나무
  b.area('mother').flat(4).checkpoint(0).scene(3, 'f_mother').flat(7);
  b.sign(0, '이 절벽은 매달려도 닿지 않아요. 목이 긴 친구라면?').flat(3).wild(0, 'neck').flat(6).up(6).flat(8);
  b.vine(3, 5, 8).pit(6).flat(4).plat(1, 3, 3).shard(1, 4, 'f3').flat(5).vine(3, 5, 8, 30).vine(9, 5, 8, 90).pit(12).flat(5);
  b.checkpoint(0).flat(3).wild(0, 'shield').flat(5).gate(5, 4, T.THORN).flat(5).down(3).flat(3);
  b.log(2, 3, 0, 2, 170).pit(6).flat(4).shroom(0, 9).flat(2).up(4).flat(4).crumble(1, 2).crumble(5, 2, 1).crumble(9, 2).pit(12).flat(4).heart(-2, 2).down(3).flat(3); thorn(2); b.flat(4).down(1).flat(4);
  b.checkpoint(0).flat(10).trainer(0, 1, { boss: true, who: 'moram', pre: 'f_boss', post: 'f_boss2' }).flat(11).goal(0).flat(8);
  return b.done({ theme: 'forest', name: NAMES.stages[2], sub: '숨 쉬지 않는 나무' });
}

// 3탄: 첫눈 언덕 → 잠든 동굴 → 눈보라 고개 → 얼음성
function winter() {
  const b = new Builder(14); b.liq = T.COLD; let c;
  const ice = () => { b.top = T.ICE; return b; }, soft = () => { b.top = T.SOLID; return b; };
  const spike = (n = 1) => { const x = b.x; b.flat(n); b.fill(x, x + n - 1, b.y - 1, b.y - 1, T.SPIKE); return b; };
  // ── 1. 첫눈 언덕
  b.area('snow').flat(4).checkpoint(0).scene(3, 'w_enter').npc(8, 'tori', { flip: true }).flat(12).pit(2).flat(5).up(1).flat(5);
  b.sign(0, '파란 빙판은 미끄러워요. 미리 멈추고, 미리 달려요.').flat(3); ice().flat(8).pit(3).flat(6); soft().flat(3).up(2).flat(5).pit(3).flat(4).plat(1, 3, 4).shard(2, 4, 'w1').flat(6);
  ice().flat(5).pit(3).flat(5); soft().down(2).flat(4).log(2, 3, 1.5, 0, 200).log(8, 3, 1.5, 0, 190, 80).pit(12).flat(5).heart(-2, 2).down(1).flat(6);
  // ── 2. 잠든 동굴
  c = b.x; b.area('crystal').flat(4).checkpoint(0).scene(4, 'w_cave').frozen(7, '엄니코').frozen(10, '콩알돌').flat(13);
  b.sign(0, '흔들리는 고드름은 곧 떨어져요.').flat(3); for (const d of [2, 5, 8, 11, 14]) b.icicle(d, 5); b.flat(9); spike(1); b.flat(7).frozen(-1, '물방울이').flat(4);
  b.crumble(1, 2).crumble(5, 2).crumble(9, 2, -1).pit(12).flat(5).shard(-3, 3, 'w2');
  b.sign(0, '두꺼운 얼음벽이에요. 불을 뿜는 친구를 찾아봐요.').flat(3).wild(0, 'fire').flat(6).gate(3, 5, T.ICEBLK).flat(5).frozen(-2, '꼬마렉스');
  b.checkpoint(0).flat(4).wild(0, 'freeze').flat(5).pit(15).flat(5).up(2).flat(3); for (const d of [2, 5, 8]) b.icicle(d, 4); b.flat(11).down(2).flat(5);
  b.ceil(c + 3, 4, 0); 
  // ── 3. 눈보라 고개
  b.area('pass').flat(4).checkpoint(0).scene(3, 'w_pass').flat(6).sign(0, '눈보라가 불 때는 뛰지 말고 잠잠해지면 뛰어요.').flat(2);
  b.zone('wind', 34, { dir: -1, period: 260 }).flat(4).pit(2).flat(5).pit(3).flat(5).up(1).flat(4).pit(2).flat(6).up(3).flat(4).shard(-2, 2, 'w3');
  b.zone('wind', 16, { dir: 1, period: 240 }).crumble(1, 2).crumble(5, 2).crumble(9, 2).pit(12).flat(5);
  b.checkpoint(0).flat(5).scene(1, 'w_slide').chase(78, 'snow', 1.5).flat(8).pit(2).flat(6).down(2).flat(7); spike(1); b.flat(6).pit(3).flat(6).down(2).flat(6).pit(2).flat(5); spike(1); b.flat(6).up(1).flat(6).pit(3).flat(7).flat(6);
  // ── 4. 얼음성
  b.area('castle').flat(4).checkpoint(0).scene(3, 'w_gate').flat(7).trainer(0, 0, { name: '서리 기사 세린', who: 'serin', pre: 'w_serin', post: 'w_serin2' }).flat(9);
  b.checkpoint(0).flat(4); spike(1); b.flat(4).pit(3).flat(4).log(2, 3, 0, 2.5, 190).log(7, 3, 0, 2.5, 190, 95).pit(12).flat(4).up(3).flat(4);
  b.sign(0, '문이 없는 벽이에요. 번개처럼 통과할 수 있다면?').flat(3).wild(0, 'blink').flat(5); { const x = b.x; b.flat(3); b.fill(x, x + 2, 0, b.y - 1, T.SOLID); } b.flat(6).pit(3).flat(3); spike(2); b.flat(4).heart(-1, 2);
  b.crumble(1, 2).crumble(5, 2, -1).crumble(9, 2, -2).pit(12).up(2).flat(5).checkpoint(-3).down(3).flat(4).gate(2, 5, T.ROCK).flat(3); 
  b.checkpoint(0).scene(2, 'w_throne').flat(11).trainer(0, 1, { boss: true, who: 'king', pre: 'w_king', post: 'w_king2' }).flat(12).trainer(0, 2, { boss: true, final: true, name: '얼음왕 백한', who: 'king', pre: 'w_last' }).flat(12).goal(0).flat(8);
  return b.done({ theme: 'winter', name: NAMES.stages[3], sub: '아무도 사라지지 않는 겨울' });
}

export const STAGES = [village, volcano, forest, winter];
export const STAGE_COUNT = STAGES.length;
