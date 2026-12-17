// 📱 QR 진검승부 - 미니게임 규칙·판정 (호스트와 참가자가 같은 코드로 계산)
// 모든 참가자가 같은 seed를 받아 같은 문제(폭탄 배치 등)를 풀기 때문에 조작·운빨 차이가 없다.

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const INTRO_MS = 3500; // 게임 소개(룰렛 착지) 시간
export const COUNTDOWN_MS = 3000; // 3·2·1
export const PLAY_MS = 30000;
export const STOP_TARGET = 10; // 10.00초
export const STOP_ROUNDS = 2;
export const STOP_VISIBLE = 3; // 3초까지만 숫자 공개
export const STOP_LIMIT = 20; // 20초까지 안 누르면 자동 기록(오차 10초)
export const BOMB_LOCK_MS = 1000;
export const SHAKE_MOVES = [10000, 20000]; // 버튼 위치가 바뀌는 시점
export const SHAKE_MIN_GAP = 30; // 이보다 빠른 연속 입력은 무시(오토 클릭 방지)
// 호스트가 결과를 확정하기까지 기다리는 최대 시간(늦게 시작한 폰·지연 여유 포함)
export const HOST_DEADLINE_MS = INTRO_MS + COUNTDOWN_MS + PLAY_MS + 12000;

export const MINI_GAMES = {
  stop: {
    emoji: '⏱️',
    title: '초감각 10.00초 멈추기',
    tag: '눈치·감각전',
    rules: [
      '3초까지만 숫자가 보이고 그 뒤는 ??.?? 블라인드',
      '정확히 10.00초라고 느낄 때 STOP! 터치',
      `총 ${STOP_ROUNDS}라운드, 평균 오차가 가장 큰 사람이 커피`,
    ],
  },
  bomb: {
    emoji: '💣',
    title: '폭탄 피하기 러시',
    tag: '순발력·뇌지컬전',
    rules: [
      '☕ 커피 +10 · 🌟 황금원두 +30 · 💣 폭탄 -30',
      '폭탄을 누르면 1초간 터치 불가!',
      '30초 뒤 점수 꼴찌가 커피 (동점이면 폭탄 많이 누른 사람)',
    ],
  },
  shake: {
    emoji: '🔥',
    title: '폭풍 연타! 탕비실 쉐이크',
    tag: '피지컬·도파민전',
    rules: [
      '30초 동안 거대 버튼을 미친 듯이 연타!',
      '10초·20초에 버튼 위치가 바뀌어요',
      '총 터치 수가 가장 적은 사람이 커피',
    ],
  },
};
export const MINI_IDS = Object.keys(MINI_GAMES);

// 시드 고정 난수 (mulberry32)
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const newSeed = () => Math.floor(Math.random() * 2 ** 31);

// 완전 랜덤이면 직전 게임과 다른 게임을 뽑는다
export function pickMini(choice, last) {
  if (choice !== 'random') return choice;
  const pool = MINI_IDS.filter((id) => id !== last);
  return pool[Math.floor(Math.random() * pool.length)];
}

// 폭탄 러시: 30초 동안 나올 아이템 일정 (전원 동일)
// { at, cell(0~8), type: coffee|gold|bomb, life }
export const BOMB_ITEMS = {
  coffee: { emoji: '☕', score: 10 },
  gold: { emoji: '🌟', score: 30 },
  bomb: { emoji: '💣', score: -30 },
};

export function bombSchedule(seed) {
  const r = rng(seed);
  const list = [];
  let t = 400;
  while (t < PLAY_MS - 300) {
    const p = t / PLAY_MS; // 진행도: 갈수록 빠르고 폭탄이 많아짐
    const roll = r();
    const bombRate = 0.24 + p * 0.14;
    const type = roll < bombRate ? 'bomb' : roll < bombRate + 0.1 ? 'gold' : 'coffee';
    const life = Math.round((type === 'gold' ? 750 : 1150) - p * 300);
    list.push({ id: list.length, at: Math.round(t), cell: Math.floor(r() * 9), type, life });
    t += 520 - p * 230 + r() * 160;
  }
  return list;
}

// 기록 표시
export function formatScore(game, p) {
  if (!p || !p.done) return '기록 없음';
  if (game === 'stop') return `평균 오차 ${p.score.toFixed(2)}초`;
  if (game === 'bomb') return `${p.score}점 (💣${p.bombs || 0})`;
  return `${p.score}회`;
}

export function stopTimes(p) {
  return (p.times || []).map((t) => `${t.toFixed(2)}초`).join(' · ');
}

// 순위: 1등 → 꼴찌(커피) 순서. 기록 없는 사람(도중 이탈)은 맨 뒤
export function rankPlayers(game, players, seed) {
  const r = rng(seed ^ 0x5bd1e995);
  const tie = new Map(players.map((p) => [p.id, r()]));
  const better = (a, b) => {
    if (a.done !== b.done) return a.done ? -1 : 1;
    if (a.done) {
      if (game === 'stop' && a.score !== b.score) return a.score - b.score;
      if (game !== 'stop' && a.score !== b.score) return b.score - a.score;
      if (game === 'bomb' && (a.bombs || 0) !== (b.bombs || 0)) return (a.bombs || 0) - (b.bombs || 0);
    }
    return tie.get(a.id) - tie.get(b.id);
  };
  return [...players].sort(better);
}
