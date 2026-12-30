// 스톤몬스터2 이름표 모음 — 화면에 나오는 지명 · 주인공 이름은 여기 한 곳에서만 바꾼다
export const NAMES = {
  game: '스톤몬스터2',
  hero: '스톤이',
  village: 'GG타운',
  stages: ['', '화염맵', '숲지대맵', '겨울맵', '사막맵', '기계도시맵', '별하늘맵'],
};
NAMES.stages[0] = NAMES.village; // 첫 스테이지 = 마을
export const SAVE_KEY = 'ccgg_stonemon2_run';
export const DEX_KEY = 'ccgg_stonemon2_dex';
export const SET_KEY = 'ccgg_stonemon2_set';

// 받침에 맞춰 조사를 붙인다: josa('마그둥', '을/를') → '마그둥을'
export function josa(w, pair) {
  const [a, b] = pair.split('/'), c = w.charCodeAt(w.length - 1) - 0xac00, f = c >= 0 && c < 11172 ? c % 28 : 0;
  return w + (pair === '으로/로' ? (f && f !== 8 ? a : b) : f ? a : b);
}
