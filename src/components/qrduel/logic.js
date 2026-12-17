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

// 게임별 설정
// kind: hidden(기록 비공개·라운드 진행만 중계) | bars(실시간 점수 막대) | race(레이스 트랙)
// lower: 낮을수록 잘한 기록(오차·반응시간), fmt: 기록 표시, detail: 라운드별 기록
export const REACT_ROUNDS = 5;
export const POUR_ROUNDS = 3;
const withMiss = (label) => (p) => `${p.score}점${p.miss ? ` (${label}${p.miss})` : ''}`;

export const MINI_GAMES = {
  stop: {
    emoji: '⏱️',
    title: '초감각 10.00초 멈추기',
    tag: '눈치·감각전',
    kind: 'hidden', lower: true, rounds: STOP_ROUNDS,
    fmt: (p) => `평균 오차 ${p.score.toFixed(2)}초`,
    detail: (p) => (p.times || []).map((t) => `${t.toFixed(2)}초`).join(' · '),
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
    kind: 'bars',
    fmt: (p) => `${p.score}점 (💣${p.miss || 0})`,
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
    kind: 'race',
    fmt: (p) => `${p.score}회`,
    rules: [
      '30초 동안 거대 버튼을 미친 듯이 연타!',
      '10초·20초에 버튼 위치가 바뀌어요',
      '총 터치 수가 가장 적은 사람이 커피',
    ],
  },
  react: {
    emoji: '🚦',
    title: '신호등 반응속도',
    tag: '반사신경전',
    kind: 'hidden', lower: true, rounds: REACT_ROUNDS,
    fmt: (p) => `평균 ${Math.round(p.score)}ms`,
    detail: (p) => (p.times || []).map((t) => (t >= 1000 ? '부정출발' : `${t}`)).join(' · '),
    rules: [
      '화면이 🟢 초록으로 바뀌는 순간 바로 터치!',
      '초록 전에 누르면 부정출발 (1000ms 처리)',
      `${REACT_ROUNDS}라운드 평균 반응속도가 가장 느린 사람이 커피`,
    ],
  },
  math: {
    emoji: '🧮',
    title: '사칙연산 암산 러시',
    tag: '두뇌회전전',
    kind: 'bars',
    fmt: withMiss('❌'),
    rules: [
      '문제를 보고 정답 버튼을 빠르게 터치',
      '정답 +1 · 오답 -1 (0.7초 멈춤)',
      '30초 뒤 점수 꼴찌가 커피 (전원 같은 문제)',
    ],
  },
  color: {
    emoji: '🎨',
    title: '색깔 함정 스트룹',
    tag: '집중력전',
    kind: 'bars',
    fmt: withMiss('❌'),
    rules: [
      '글자 뜻 말고 글자의 "색깔"을 고르세요',
      '예: 파란색으로 쓴 "빨강" → 파랑이 정답',
      '정답 +1 · 오답 -1, 30초 뒤 꼴찌가 커피',
    ],
  },
  order: {
    emoji: '🔢',
    title: '1→25 순서대로 터치',
    tag: '눈썰미전',
    kind: 'bars',
    fmt: (p) => `${p.score}개`,
    rules: [
      '섞여 있는 숫자를 1부터 순서대로 터치',
      '25까지 끝내면 새 판이 이어져요 (틀리면 0.5초 멈춤)',
      '30초 동안 누른 개수가 가장 적은 사람이 커피',
    ],
  },
  pairs: {
    emoji: '🃏',
    title: '같은 그림 짝 맞추기',
    tag: '기억력전',
    kind: 'bars',
    fmt: (p) => `${p.score}쌍`,
    rules: [
      '카드 2장을 뒤집어 같은 그림을 찾으세요',
      '다 맞추면 새 판! (전원 같은 배치)',
      '30초 동안 찾은 짝이 가장 적은 사람이 커피',
    ],
  },
  pour: {
    emoji: '☕',
    title: '커피 정량 따르기',
    tag: '손맛·감각전',
    kind: 'hidden', lower: true, rounds: POUR_ROUNDS,
    fmt: (p) => `평균 오차 ${p.score.toFixed(1)}%`,
    detail: (p) => (p.times || []).map((t) => `${t.toFixed(1)}%`).join(' · '),
    rules: [
      '버튼을 꾹 누르면 커피가 차오르고, 떼면 멈춰요',
      '떼도 조금 더 차오르니 목표선 직전에 떼세요! 넘치면 큰 감점',
      `${POUR_ROUNDS}잔 평균 오차가 가장 큰 사람이 커피`,
    ],
  },
  arrow: {
    emoji: '🧭',
    title: '화살표 청개구리',
    tag: '반사·두뇌전',
    kind: 'bars',
    fmt: withMiss('❌'),
    rules: [
      '🔵 파란 화살표는 같은 방향, 🔴 빨간 화살표는 반대 방향!',
      '정답 +1 · 오답 -1 (0.6초 멈춤)',
      '30초 뒤 점수 꼴찌가 커피',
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
  return MINI_GAMES[game].fmt(p);
}

export function detailScore(game, p) {
  const d = MINI_GAMES[game].detail;
  return p && p.done && d ? d(p) : '';
}

// 순위: 1등 → 꼴찌(커피) 순서. 기록 없는 사람(도중 이탈)은 맨 뒤, 동점이면 실수 적은 사람 → 랜덤
export function rankPlayers(game, players, seed) {
  const r = rng(seed ^ 0x5bd1e995);
  const tie = new Map(players.map((p) => [p.id, r()]));
  const lower = !!MINI_GAMES[game].lower;
  const better = (a, b) => {
    if (a.done !== b.done) return a.done ? -1 : 1;
    if (a.done) {
      if (a.score !== b.score) return lower ? a.score - b.score : b.score - a.score;
      if ((a.miss || 0) !== (b.miss || 0)) return (a.miss || 0) - (b.miss || 0);
    }
    return tie.get(a.id) - tie.get(b.id);
  };
  return [...players].sort(better);
}

// ── 시드 고정 문제 생성기 (전원 같은 문제) ──
const shuffleWith = (r, arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const sub = (seed, i) => rng((seed ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0);

// 🚦 라운드별 초록불 대기 시간(ms)
export const reactDelays = (seed) => {
  const r = sub(seed, 101);
  return Array.from({ length: REACT_ROUNDS }, () => Math.round(1300 + r() * 2300));
};

// ☕ 라운드별 목표선(%)·따르는 속도·뗀 뒤 더 차오르는 양(%)
export const pourRounds = (seed) => {
  const r = sub(seed, 202);
  return Array.from({ length: POUR_ROUNDS }, () => ({
    target: Math.round(45 + r() * 40),
    speed: 22 + r() * 18, // 초당 % (점점 빨라짐)
    drip: 2 + r() * 5,
  }));
};

// 🧮 i번째 문제
export function mathQuestion(seed, i) {
  const r = sub(seed, 300 + i);
  const lv = Math.min(3, Math.floor(i / 5));
  const op = ['+', '-', '×'][Math.floor(r() * (lv === 0 ? 2 : 3))];
  let a; let b;
  if (op === '×') { a = 2 + Math.floor(r() * (lv >= 3 ? 11 : 8)); b = 2 + Math.floor(r() * 8); }
  else { const max = [20, 50, 99, 99][lv]; a = 3 + Math.floor(r() * max); b = 2 + Math.floor(r() * max); }
  if (op === '-' && b > a) [a, b] = [b, a];
  const answer = op === '+' ? a + b : op === '-' ? a - b : a * b;
  const wrong = new Set();
  while (wrong.size < 2) {
    const d = (1 + Math.floor(r() * (op === '×' ? 12 : 10))) * (r() < 0.5 ? -1 : 1);
    if (answer + d >= 0) wrong.add(answer + d);
  }
  return { text: `${a} ${op} ${b}`, choices: shuffleWith(r, [answer, ...wrong]), answer };
}

// 🎨 i번째 문제
export const COLORS = [
  { name: '빨강', hex: '#e53935' }, { name: '파랑', hex: '#1e88e5' },
  { name: '초록', hex: '#43a047' }, { name: '노랑', hex: '#f9a825' },
];
export function colorQuestion(seed, i) {
  const r = sub(seed, 500 + i);
  const word = Math.floor(r() * 4);
  let ink = Math.floor(r() * 4);
  if (r() < 0.8) while (ink === word) ink = Math.floor(r() * 4); // 대부분 함정
  return { word: COLORS[word].name, ink: COLORS[ink].hex, answer: ink, choices: shuffleWith(r, [0, 1, 2, 3]) };
}

// 🧭 i번째 문제: dir 0↑ 1→ 2↓ 3←, reverse면 반대 방향이 정답
export function arrowQuestion(seed, i) {
  const r = sub(seed, 700 + i);
  const dir = Math.floor(r() * 4);
  const reverse = r() < 0.5;
  return { dir, reverse, answer: reverse ? (dir + 2) % 4 : dir };
}

// 🔢 b번째 판 배치 (1~25)
export const orderBoard = (seed, b) => shuffleWith(sub(seed, 900 + b), Array.from({ length: 25 }, (_, i) => i + 1));

// 🃏 b번째 판 카드 배치 (8쌍)
const PAIR_EMOJIS = ['☕', '🍩', '🥐', '🍪', '🧃', '🍰', '🍫', '🥤', '🍙', '🍕', '🍔', '🍜'];
export function pairsBoard(seed, b) {
  const r = sub(seed, 1100 + b);
  const picks = shuffleWith(r, PAIR_EMOJIS).slice(0, 8);
  return shuffleWith(r, [...picks, ...picks]);
}
