// 🦕 스톤몬스터2 도감 데이터 (150종)
//  No.001 티랑이(1편) · No.002~051 2편 신규 50종 · No.052~150 1편에서 이어지는 99종
//
// 새 스톤몬을 추가하는 방법: NEW 배열에 한 줄만 넣으면 도감 · 도트 그림 · 탈것 스킬 · 대결 능력치가 자동으로 만들어진다.
//  [이름, 속성, 골격, 등급(1~4), 체력, 공격, 방어, 스피드, 몸 색, 배 색, 포인트 색, 머리 장식, 등 장식, 꼬리, 설명, (선택)스킬 종류]
//  속성: primal fire water grass thunder wind earth ice poison
//  골격: theropod sauropod ceratopsian pterosaur plesiosaur stegosaur ankylosaur crustacean mammal raptor reptile divine
//  장식 종류는 pixel.js 의 drawHead / drawBack / drawTail 참고
import { ELEMENTS as EL1, TYPE_CHART as TC1, MONSTERS as FIRST } from '../stonemon/data.js';

export const ELEMENTS = EL1;
export const TYPE_CHART = TC1;

const NEW = [
  ['티톱이', 'grass', 'ceratopsian', 1, 54, 12, 15, 8, '#4fae5a', '#f2f6c4', '#e8a03a', 'tripleHorn', 'none', 'normal', '세 뿔을 방패처럼 세우고 달리는 든든한 친구. 가시 덤불도 그냥 밀고 간다.'],
  ['브라키', 'earth', 'sauropod', 1, 64, 11, 12, 7, '#5a9ad8', '#e6f2ff', '#f0b84a', 'none', 'studs', 'whip', '긴 목을 쭉 뻗으면 다리가 되고, 벽 앞에서는 사다리가 된다.'],
  ['프테리', 'wind', 'pterosaur', 1, 38, 12, 8, 16, '#58b8b0', '#eafff2', '#ff9a6a', 'crestLong', 'wings', 'stub', '바람만 불면 신이 나는 꼬마 익룡. 공중에서 한 번 더 뛰어오른다.'],
  ['화염랩터', 'fire', 'raptor', 3, 70, 24, 13, 20, '#e2502a', '#ffe0a0', '#ffc23a', 'crest', 'feathers', 'flame', '용암 위를 스치듯 달리는 화염맵의 사냥꾼. 불덩이를 뱉어 얼음과 덤불을 태운다.', 'fire'],
  ['빙결맘모스', 'ice', 'mammal', 3, 104, 22, 20, 8, '#8fb4dc', '#f4fbff', '#5a78b8', 'tusks', 'crystals', 'stub', '숨만 쉬어도 물이 언다. 겨울맵의 끝을 지키는 거대한 왕.', 'freeze'],
  ['불꼬미', 'fire', 'reptile', 1, 42, 13, 9, 12, '#f07838', '#ffe6b0', '#c8321e', 'none', 'spines', 'flame', '꼬리 불씨로 길을 밝히는 꼬마 도마뱀룡.'],
  ['마그둥', 'fire', 'ankylosaur', 2, 62, 14, 21, 5, '#7a3a34', '#f0a860', '#ff6a2a', 'domeSpikes', 'armor', 'club', '등껍질 틈으로 용암이 비친다. 화나면 등이 새빨개진다.', 'quake'],
  ['재투리', 'fire', 'mammal', 1, 46, 11, 11, 11, '#6a5a62', '#e8d8d0', '#ff8a4a', 'ears', 'fur', 'bushy', '화산재를 뒤집어쓰고 노는 털북숭이. 재채기에 불똥이 섞인다.'],
  ['화르노', 'fire', 'theropod', 2, 60, 19, 12, 13, '#c83a4a', '#ffd8b0', '#ffb02a', 'bullHorns', 'none', 'flame', '이마의 두 뿔이 달아오르면 돌진 신호.', 'dash'],
  ['용암등', 'fire', 'stegosaur', 2, 66, 16, 18, 6, '#a04030', '#ffc890', '#ffde4a', 'spikes', 'plates', 'spike', '골판이 난로처럼 뜨끈하다. 겨울엔 친구가 많다.', 'quake'],
  ['불새룡', 'fire', 'pterosaur', 3, 58, 22, 11, 23, '#e8662a', '#fff0b0', '#c81e3a', 'crest', 'wings', 'flame', '분화구 위에서 태어나 연기를 타고 난다.', 'glide'],
  ['숯톱스', 'fire', 'ceratopsian', 2, 64, 15, 20, 7, '#3e3640', '#d8a080', '#ff7a2a', 'tripleHorn', 'none', 'normal', '뿔 끝에 숯불이 꺼지지 않는다.', 'shield'],
  ['코로나', 'fire', 'divine', 4, 108, 28, 20, 22, '#f0a02a', '#fff4d0', '#e0402a', 'crownHorns', 'wings', 'flame', '해가 두 개 뜬 날에만 보인다는 태양의 스톤몬.'],
  ['잎새랩', 'grass', 'raptor', 1, 42, 13, 9, 15, '#6cc04a', '#f4ffd0', '#2a8a4a', 'sprout', 'leaves', 'leaf', '나뭇잎 사이로 숨는 게 특기. 꼬리잎이 삐죽 나와 늘 들킨다.', 'dash'],
  ['덩굴목', 'grass', 'sauropod', 2, 78, 13, 15, 7, '#4a9a5a', '#e0f8c0', '#c8e04a', 'sprout', 'leaves', 'leaf', '목에 덩굴이 감겨 있어 숲 친구들의 그네가 된다.'],
  ['버섯고', 'poison', 'stegosaur', 3, 92, 20, 21, 7, '#8a5ab0', '#fbe8ff', '#e84a6a', 'none', 'studs', 'club', '등의 독버섯이 톡톡 터지면 온 숲이 뿌예진다. 숲지대맵의 터줏대감.', 'bounce'],
  ['포자토', 'poison', 'mammal', 1, 44, 11, 11, 12, '#b88ad0', '#fff4ff', '#7ad05a', 'longEars', 'none', 'stub', '긴 귀로 포자 냄새를 맡고 통통 뛰어간다.', 'bounce'],
  ['독꼬리', 'poison', 'reptile', 1, 42, 13, 10, 12, '#7a4ac0', '#e8d0ff', '#c0e03a', 'snout', 'spines', 'spike', '꼬리 가시만 조심하면 순한 편이다.', 'bounce'],
  ['가시덩', 'grass', 'ankylosaur', 2, 62, 13, 22, 5, '#5a7a3a', '#e8e8b0', '#c84a6a', 'domeSpikes', 'spikes', 'club', '가시 덤불인 줄 알고 앉았다가 혼난 사냥꾼이 많다.', 'shield'],
  ['늪악이', 'poison', 'reptile', 2, 60, 18, 14, 11, '#4a6a4a', '#d0e8a0', '#a04ac8', 'jaws', 'fins', 'fin', '늪 위에 눈만 내놓고 하루 종일 기다린다.', 'surf'],
  ['꽃톱스', 'grass', 'ceratopsian', 1, 50, 11, 15, 8, '#78c878', '#fff8e0', '#ff7ab0', 'frill', 'leaves', 'leaf', '봄이면 목도리가 활짝 핀다.'],
  ['맹독나비룡', 'poison', 'pterosaur', 3, 60, 21, 12, 22, '#6a3ac8', '#f8e0ff', '#5ae0a0', 'antenna', 'wings', 'fan', '날갯짓마다 보랏빛 가루가 떨어진다.', 'glide'],
  ['나무껍질', 'grass', 'theropod', 2, 66, 17, 17, 8, '#7a5a3a', '#d8c890', '#5cb84a', 'antlers', 'leaves', 'normal', '가만히 서 있으면 새가 둥지를 튼다.', 'dash'],
  ['숲의왕', 'grass', 'divine', 4, 124, 25, 26, 16, '#3a9a6a', '#f0ffd8', '#f0d04a', 'antlers', 'wings', 'leaf', '천 년 묵은 나무가 스톤몬이 되었다고 한다.'],
  ['꽁꽁이', 'ice', 'mammal', 1, 48, 11, 12, 11, '#a8d8f0', '#ffffff', '#5a9ad8', 'ears', 'fur', 'bushy', '콧물이 고드름이 되는 게 요즘 고민.'],
  ['서리랩', 'ice', 'raptor', 2, 52, 18, 10, 19, '#78b8e8', '#f0faff', '#3a5ab8', 'crest', 'feathers', 'fan', '빙판 위에서도 미끄러지지 않는 발톱을 가졌다.'],
  ['빙하목', 'ice', 'sauropod', 2, 82, 14, 17, 6, '#90c8e0', '#f8ffff', '#4a7ac0', 'none', 'crystals', 'whip', '등의 얼음 기둥으로 눈보라를 막아 준다.', 'neck'],
  ['고드름톱', 'ice', 'ceratopsian', 2, 64, 15, 20, 7, '#6a98d0', '#eaf6ff', '#d0f4ff', 'tripleHorn', 'crystals', 'normal', '뿔이 부러지면 다음 날 새 고드름이 자란다.', 'shield'],
  ['눈보라익', 'ice', 'pterosaur', 3, 60, 21, 13, 23, '#c0e0f8', '#ffffff', '#5a6ac8', 'crestLong', 'wings', 'fin', '눈보라를 몰고 오는 게 아니라 눈보라가 따라온다.', 'glide'],
  ['펭귀룡', 'ice', 'theropod', 1, 48, 12, 12, 9, '#3a4a6a', '#ffffff', '#ffb03a', 'none', 'none', 'stub', '배로 미끄러지는 게 걷는 것보다 빠르다.', 'surf'],
  ['백야', 'ice', 'divine', 4, 112, 27, 24, 21, '#e0f0ff', '#ffffff', '#8a6ae8', 'crownHorns', 'wings', 'fan', '해가 지지 않는 밤에 하늘을 건너는 스톤몬.'],
  ['물방울이', 'water', 'plesiosaur', 1, 46, 11, 11, 12, '#4ab0e8', '#e8faff', '#2a6ac0', 'none', 'fins', 'fin', '물 위를 통통 튀며 논다.'],
  ['파도목', 'water', 'plesiosaur', 2, 66, 16, 14, 14, '#2a88c8', '#d8f4ff', '#ffd04a', 'longNeck', 'none', 'fin', '파도를 등에 태우고 다닌다.'],
  ['집게도사', 'water', 'crustacean', 2, 58, 15, 22, 6, '#d85a4a', '#ffe8d0', '#5ac8e8', 'antenna', 'shell', 'spike', '집게로 악수하는 걸 좋아한다. 아프다.'],
  ['심해룡', 'water', 'divine', 4, 120, 26, 24, 18, '#1e4a8a', '#a0e8ff', '#5affe0', 'crownHorns', 'fins', 'fin', '달빛이 닿지 않는 바다의 임금.', 'surf'],
  ['찌릿이', 'thunder', 'raptor', 1, 40, 13, 8, 17, '#f0c83a', '#fff8d8', '#3a4a8a', 'crest', 'spines', 'bolt', '만지면 머리카락이 선다.'],
  ['번개뿔', 'thunder', 'ceratopsian', 2, 60, 17, 16, 11, '#e8b02a', '#fff4c0', '#5a3ac8', 'tripleHorn', 'none', 'bolt', '뿔 사이로 번개가 튀면 이미 옆에 와 있다.'],
  ['뇌조룡', 'thunder', 'pterosaur', 3, 58, 23, 11, 25, '#5a5ad0', '#fff0a0', '#ffe03a', 'doubleCrest', 'wings', 'bolt', '천둥보다 먼저 도착하는 새.'],
  ['콩알돌', 'earth', 'ankylosaur', 1, 50, 10, 17, 5, '#a08868', '#f0e4c8', '#6a5a4a', 'dome', 'studs', 'stub', '굴러다니다 돌무더기에 섞이면 찾을 수 없다.', 'quake'],
  ['바위곰', 'earth', 'mammal', 2, 74, 18, 18, 7, '#8a7058', '#e8d4b0', '#5a8a5a', 'ears', 'armor', 'stub', '겨울잠을 자는 동안 등에 이끼가 낀다.', 'quake'],
  ['모래상어룡', 'earth', 'plesiosaur', 2, 62, 19, 13, 14, '#d0a868', '#fff4d8', '#8a5a3a', 'jaws', 'dorsal', 'fin', '모래 위로 등지느러미만 보이면 조심.', 'dash'],
  ['산맥룡', 'earth', 'sauropod', 4, 138, 23, 28, 5, '#6a7a6a', '#d8e0c8', '#f4f8ff', 'none', 'plates', 'club', '산인 줄 알고 마을을 지은 사람도 있다.'],
  ['솔바람', 'wind', 'pterosaur', 2, 46, 15, 9, 21, '#8ad8b0', '#ffffff', '#f0c04a', 'crest', 'wings', 'fan', '나뭇가지를 흔들어 인사한다.'],
  ['회오리랩', 'wind', 'raptor', 2, 48, 18, 10, 21, '#68c8c0', '#f0fff8', '#e87a9a', 'crestLong', 'feathers', 'fan', '달리면 발밑에 작은 회오리가 생긴다.', 'blink'],
  ['꼬마렉스', 'primal', 'theropod', 1, 48, 14, 10, 10, '#c89858', '#fff0c8', '#8a5a3a', 'none', 'spines', 'normal', '자기가 제일 큰 줄 안다.'],
  ['검치냥', 'primal', 'mammal', 2, 54, 19, 11, 17, '#e0a050', '#fff8e8', '#7a4a2a', 'sabre', 'mane', 'normal', '낮잠과 사냥, 둘 중 하나만 한다.'],
  ['뼈다귀룡', 'primal', 'theropod', 3, 76, 24, 15, 14, '#e8e0c8', '#ffffff', '#7a6a8a', 'spikes', 'spikes', 'spike', '화석에서 깨어났다. 배가 고프지만 먹으면 다 샌다.', 'dash'],
  ['엄니코', 'primal', 'mammal', 2, 72, 17, 16, 8, '#a87858', '#f0dcc0', '#fff4e0', 'tusks', 'mane', 'stub', '코로 물을 뿜어 불도 끄고 장난도 친다.'],
  ['장갑돌이', 'primal', 'crustacean', 1, 46, 10, 18, 6, '#8a90a0', '#f0f0e8', '#c86a4a', 'antenna', 'shell', 'stub', '겁이 나면 돌돌 말린다. 자주 말린다.'],
  ['스톤몬왕', 'primal', 'divine', 4, 140, 32, 26, 20, '#8a8a98', '#f0ecff', '#ffce3a', 'crownHorns', 'wings', 'spike', '모든 스톤몬의 조상. 돌알 150개가 모이면 깨어난다고 한다.'],
];

// ───── 탈것 고유 스킬 10종 ─────  cd: 재사용 대기(프레임, 60 = 1초)
export const SKILL = {
  dash: { name: '바위 돌진', icon: '💥', cd: 80, desc: '앞으로 돌진해 금 간 바위와 얼음벽을 부순다.' },
  shield: { name: '뿔 방패', icon: '🛡️', cd: 230, desc: '2초 동안 함정을 막고 가시 덤불을 밀어낸다.' },
  neck: { name: '목 다리', icon: '🌉', cd: 170, desc: '낭떠러지에는 다리를 놓고, 벽 앞에서는 높이 올려 준다.' },
  glide: { name: '바람 가르기', icon: '🪽', cd: 100, desc: '앞으로 쭉 난다. 공중 점프 1번, 점프를 누르고 있으면 활공.' },
  fire: { name: '불덩이', icon: '🔥', cd: 45, desc: '얼음벽과 가시 덤불을 태운다. 불 함정에 다치지 않는다.' },
  freeze: { name: '얼음 숨결', icon: '❄️', cd: 130, desc: '용암 · 늪 · 물을 얼려 길을 만든다. 빙판과 눈보라에 강하다.' },
  quake: { name: '충격파', icon: '🪨', cd: 110, desc: '땅을 울려 가까운 바위와 얼음벽을 무너뜨린다.' },
  bounce: { name: '포자 점프', icon: '🍄', cd: 110, desc: '버섯을 밟고 아주 높이 뛴다. 독포자에 다치지 않는다.' },
  blink: { name: '번개 이동', icon: '⚡', cd: 110, desc: '벽도 뚫고 여섯 칸 앞으로 순간 이동한다.' },
  surf: { name: '물결 타기', icon: '🌊', cd: 260, desc: '4초 동안 용암 · 늪 · 물 위를 달린다.' },
};
const BY_EL = { fire: 'fire', ice: 'freeze', poison: 'bounce', thunder: 'blink', wind: 'glide' };
const BY_ARCH = {
  theropod: 'dash', raptor: 'dash', mammal: 'dash', ceratopsian: 'shield', crustacean: 'shield', ankylosaur: 'quake', stegosaur: 'quake',
  sauropod: 'neck', pterosaur: 'glide', plesiosaur: 'surf', reptile: 'surf', divine: 'glide',
};
const skillOf = (sp) => (sp.arch === 'pterosaur' ? 'glide' : sp.arch === 'sauropod' ? 'neck' : BY_EL[sp.el] || BY_ARCH[sp.arch] || 'dash');

const fromNew = (r) => ({
  name: r[0], el: r[1], arch: r[2], tier: r[3], base: { hp: r[4], atk: r[5], def: r[6], spd: r[7] }, pal: [r[8], r[9], r[10]],
  parts: { head: r[11], back: r[12], tail: r[13] }, desc: r[14], skill: r[15], size: 1, evo: Math.min(3, r[3]), trait: r[5] > r[6] + 4 ? 'jaw' : 'hide', gen: 2,
});
const fromFirst = (d) => ({
  name: d.name, el: d.element, arch: d.archetype, tier: d.tier, base: { ...d.baseStats }, pal: d.palette, parts: d.parts || {},
  desc: d.desc.replace(/^\[[^\]]*\]\s*/, ''), size: d.size || 1, evo: d.stage, trait: d.trait, gen: 1,
});

export const SPECIES = {};
export const DEX = [fromFirst(FIRST[0]), ...NEW.map(fromNew), ...FIRST.slice(1).map(fromFirst)].map((sp, i) => {
  sp.id = i + 1;
  if (sp.id === 1) sp.skill = 'dash'; // 티랑이: 기획서의 바위 부수기 · 돌진
  sp.skill = sp.skill || skillOf(sp);
  SPECIES[sp.id] = sp;
  return sp;
});
export const isBigSprite = () => false; // 필드에서 모두 32x32 도트로 그린다
export const idOf = (name) => DEX.find((s) => s.name === name).id;

export const STARTERS = [1, idOf('티톱이'), idOf('브라키')];

// 탈것 주행 능력: 스피드 종족값에서 자동 계산
export const rideStat = (sid) => {
  const sp = SPECIES[sid];
  const v = Math.min(28, Math.max(5, sp.base.spd));
  return { speed: 1.95 + (v - 5) * 0.028, jump: sp.skill === 'glide' ? 6.1 : 6.2 + (v - 5) * 0.014 };
};

// ───── 등장 목록 ─────  길에서 만나는 친구(wild)와 조련사(trainer)의 스톤몬. 매번 이 안에서 무작위로 고른다.
const pick = (f) => DEX.filter(f).map((s) => s.id);
export const POOLS = {
  trainer: [
    [pick((s) => s.el === 'primal' && s.tier === 1)],
    [pick((s) => s.el === 'fire' && s.tier <= 2 && s.name !== '티랑이'), [idOf('화염랩터')]],
    [pick((s) => (s.el === 'grass' || s.el === 'poison') && s.tier <= 2), [idOf('버섯고')]],
    [pick((s) => s.el === 'ice' && s.tier <= 3 && s.name !== '빙결맘모스'), [idOf('빙결맘모스')], [idOf('백야')]],
    [pick((s) => (s.el === 'earth' || s.el === 'wind') && s.tier === 2), [idOf('모래상어룡')]],
    [pick((s) => s.el === 'thunder' && s.tier <= 2), [idOf('뼈다귀룡')]],
    [[idOf('꼬마렉스')], [idOf('폭풍의 케찰코아틀')], [idOf('스톤몬왕')]],
  ],
  rival: [ // 배틀로얄에 끼어드는 스톤몬 (맵 번호별)
    [1], pick((s) => (s.el === 'fire' && s.tier <= 3) || (s.el === 'earth' && s.tier === 1)), pick((s) => (s.el === 'grass' || s.el === 'poison') && s.tier <= 3), pick((s) => (s.el === 'ice' && s.tier <= 2) || (s.el === 'primal' && s.tier <= 3)),
    pick((s) => (s.el === 'earth' || s.el === 'wind') && s.tier <= 3), pick((s) => (s.el === 'thunder' || s.el === 'water') && s.tier <= 3), pick((s) => s.tier >= 3 && !['스톤몬왕', '백야'].includes(s.name)),
  ],
  minion: [idOf('찌릿이'), idOf('콩알돌'), idOf('장갑돌이')],
  wild: { // 스킬 종류별: 관문 앞에서 그 관문을 뚫을 수 있는 친구가 나온다
    glide: [idOf('프테리'), idOf('솔바람'), ...pick((s) => s.skill === 'glide' && s.gen === 1 && s.tier <= 2)],
    dash: pick((s) => s.skill === 'dash' && s.tier <= 2 && ['primal', 'earth'].includes(s.el)),
    neck: [...pick((s) => s.skill === 'neck' && s.tier <= 2 && s.el !== 'ice')],
    shield: pick((s) => s.skill === 'shield' && s.tier <= 2 && ['grass', 'earth', 'primal'].includes(s.el)),
    fire: pick((s) => s.skill === 'fire' && s.tier <= 2),
    freeze: pick((s) => s.skill === 'freeze' && s.tier <= 2),
    surf: pick((s) => s.skill === 'surf' && s.tier <= 2),
    blink: pick((s) => s.skill === 'blink' && s.tier <= 2),
    bounce: pick((s) => s.skill === 'bounce' && s.tier <= 2),
    quake: pick((s) => s.skill === 'quake' && s.tier <= 2),
  },
};
// 이 버전에서 실제로 만나고 탈 수 있는 종
export const APPEARING = [...new Set([...STARTERS, ...POOLS.trainer.flat(2), ...POOLS.rival.flat(), ...Object.values(POOLS.wild).flat()])].sort((a, b) => a - b);
