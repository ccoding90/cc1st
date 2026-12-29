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
  constructor(ground = 14) { this.cols = []; this.x = 0; this.y = ground; this.ents = []; this.top = T.SOLID; this.liq = T.LAVA; }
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
  done(o) { return { w: this.cols.length, cols: this.cols, ents: this.ents, start: 3, ...o }; }
}

function village() {
  const b = new Builder(14); b.liq = T.WATER;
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
  b.trainer(0, 0, { name: '견습 또리' }).flat(9);
  b.goal(0).flat(8);
  return b.done({ theme: 'village', name: NAMES.stages[0], sub: '모험의 시작' });
}

function volcano() {
  const b = new Builder(14); b.liq = T.LAVA;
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
  b.checkpoint(0).flat(8).trainer(0, 1, { boss: true }).flat(9).goal(0).flat(8);
  return b.done({ theme: 'volcano', name: NAMES.stages[1], sub: '붉은 하늘 아래' });
}

function forest() {
  const b = new Builder(14); b.liq = T.SWAMP;
  const thorn = (n = 1) => { const x = b.x; b.flat(n); b.fill(x, x + n - 1, b.y - 1, b.y - 1, T.THORN); return b; };
  b.flat(4).checkpoint(0).flat(6); thorn(1); b.flat(5); thorn(2); b.flat(4).up(1).flat(2); thorn(1); b.flat(4);
  // 덩굴 그네
  b.sign(0, '덩굴에 뛰어들면 매달려요(내린 상태). ◀ ▶로 흔들고 점프로 날아가요.').flat(4);
  b.vine(3, 5, 8).pit(6).flat(5).vine(3, 5, 8, 0).vine(9, 5, 8, 60).pit(12).flat(5);
  b.checkpoint(1).flat(5);
  // 통나무
  b.log(2, 3, 1.5, 0, 200).log(8, 3, 0, 1.5, 180, 40).log(13, 3, 1.5, 0, 200, 90).pit(17).flat(5).heart(-2, 2);
  // 독포자
  b.sign(0, '보라색 포자는 잠깐 퍼졌다가 사라져요. 사라질 때 지나가요.').flat(4);
  b.spore(0, 0).flat(6).spore(0, 70).flat(3); thorn(1); b.flat(3).spore(0, 140).flat(7);
  b.trainer(0, 0).flat(7).checkpoint(0).flat(3);
  // 높은 절벽: 목 다리 · 포자 점프 · 활공
  b.sign(0, '이 절벽은 매달려도 닿지 않아요. 목이 긴 친구라면?').flat(3).wild(0, 'neck').flat(6).up(6).flat(8);
  // 가시 굴
  b.checkpoint(0).flat(3).wild(0, 'shield').flat(5).gate(5, 4, T.THORN).flat(5).down(3).flat(3);
  b.vine(3, 5, 8).pit(6).flat(4).log(2, 3, 0, 2, 170).pit(6).flat(4).spore(0, 30).flat(5).down(3).flat(3); thorn(2); b.flat(5);
  b.checkpoint(0).flat(8).trainer(0, 1, { boss: true }).flat(9).goal(0).flat(8);
  return b.done({ theme: 'forest', name: NAMES.stages[2], sub: '오래된 나무의 숨' });
}

function winter() {
  const b = new Builder(14); b.liq = T.COLD; b.top = T.ICE;
  b.flat(4).checkpoint(0).flat(5).sign(0, '빙판은 미끄러워요. 미리 멈추고, 미리 달려요.').flat(6).pit(2).flat(6).pit(3).flat(5).up(2).flat(5).pit(3).flat(4);
  // 고드름 굴
  b.sign(0, '흔들리는 고드름은 곧 떨어져요.').flat(3);
  { const x = b.x; for (const d of [2, 5, 8, 11, 14]) b.icicle(d, 7); b.flat(9); const s = b.x; b.flat(8); b.fill(x, x + 16, 0, 6, T.SOLID); b.set(s + 1, b.y - 1, T.SPIKE); }
  b.flat(4);
  // 눈보라
  b.sign(0, '눈보라가 불 때는 뛰지 말고 잠잠해지면 뛰어요.').flat(2);
  b.zone('wind', 24, { dir: -1, period: 260 }).flat(4).pit(2).flat(5).pit(3).flat(4).heart(-2, 3).pit(2).flat(6);
  b.trainer(0, 0).flat(7).checkpoint(0).flat(3);
  // 얼음벽
  b.sign(0, '두꺼운 얼음벽이에요. 불을 뿜는 친구를 찾아봐요.').flat(3).wild(0, 'fire').flat(6).gate(3, 5, T.ICEBLK).flat(5);
  // 넓은 얼음물
  b.checkpoint(0).flat(4).wild(0, 'freeze').flat(5).pit(15).flat(5);
  // 얼음 절벽 + 무너지는 얼음
  b.up(3).flat(5).up(4).flat(4).zone('wind', 16, { dir: 1, period: 240 }).crumble(1, 2).crumble(5, 2).crumble(9, 2).pit(12).flat(5);
  { const x = b.x; b.down(4); for (const d of [2, 5, 8]) b.icicle(d, 3); b.flat(11); b.fill(x, x + 10, 0, 2, T.SOLID); }
  b.down(3).flat(4).pit(3).flat(4);
  b.checkpoint(0).flat(9).trainer(0, 1, { boss: true, final: true }).flat(9).goal(0).flat(8);
  return b.done({ theme: 'winter', name: NAMES.stages[3], sub: '얼어붙은 왕의 땅' });
}

export const STAGES = [village, volcano, forest, winter];
export const STAGE_COUNT = STAGES.length;
