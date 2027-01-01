// 유형 테스트 공통 채점
// 문항마다 등장하는 유형이 달라서, 단순히 많이 고른 유형으로 정하면 적게 등장하는 유형은 결과로 나올 수 없다.
// 그래서 '무작위로 골랐을 때의 기대치보다 얼마나 더 골랐는지'로 비교하고, 같으면 더 나중에 고른 유형으로 정한다.
export function pickTopType(scores, questions, lastType) {
  const shown = {};
  questions.forEach((q) => q.options.forEach((o) => { shown[o.type] = (shown[o.type] || 0) + 1 / q.options.length; }));
  const gain = (k) => (scores[k] - (shown[k] || 0)) / Math.sqrt((shown[k] || 1) / 2);
  const keys = Object.keys(scores);
  const best = Math.max(...keys.map(gain));
  const top = keys.filter((k) => best - gain(k) < 1e-9);
  return top.includes(lastType) ? lastType : top[top.length - 1];
}
