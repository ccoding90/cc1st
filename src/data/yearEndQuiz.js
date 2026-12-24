// 2026 트렌드 연말고사(/year-end-quiz-2026) 문제은행 · 출제 · 채점
// - options의 첫 번째가 정답. 화면에서는 매번 순서를 섞는다
// - 순위는 구글 '2026 올해의 검색어'(대한민국, 2026-12-09 발표) 공식 목록, 그 밖의 수치는 source에 적은 조사 기준

export const SUBJECTS = {
  food: { name: '먹거리', emoji: '🍪', count: 2 },
  meme: { name: '밈·캐릭터', emoji: '🐺', count: 2 },
  content: { name: '콘텐츠·스포츠', emoji: '🎬', count: 3 },
  life: { name: 'AI·생활', emoji: '🤖', count: 3 },
};

export const POINTS = 10;       // 한 문제 10점, 10문제 100점
export const TIME_LIMIT = 20;   // 문제당 제한 시간(초)

const GOOGLE = '구글 2026 올해의 검색어';
const GOOGLE_BLOG = '구글코리아 블로그(12/9)';

export const QUESTION_BANK = [
  // ── 먹거리 ──
  { id: 'f1', subject: 'food', text: '2026년 구글 레시피 검색어 1위를 차지한 메뉴는?', options: ['봄동 비빔밥', '두쫀쿠', '버터떡', 'LA갈비'], note: '봄동 비빔밥이 1위, 두쫀쿠와 버터떡이 2·3위였어요. 4위도 봄동 겉절이라 올해는 봄동의 해였네요.', source: GOOGLE },
  { id: 'f2', subject: 'food', text: "'음식·간식' 부문에서 화제의 디저트들을 제치고 1위에 오른 것은?", options: ['커피', '김밥', '두쫀쿠', '버터떡'], note: '1위 커피, 2위 빵, 3위 김밥. 두쫀쿠는 8위, 버터떡은 9위였어요.', source: GOOGLE },
  { id: 'f3', subject: 'food', text: "연초를 뒤흔든 간식 '두쫀쿠'는 무엇의 줄임말일까?", options: ['두바이 쫀득 쿠키', '두유 쫀쫀 쿠키', '두부 쫀득 쿠키', '두 번 쫀득한 쿠키'], note: "'두바이 쫀득 쿠키'의 줄임말이에요. 레시피 부문 2위에도 올랐어요.", source: GOOGLE },
  { id: 'f4', subject: 'food', text: "늦여름 동네 떡집에 줄을 세운 '피자설기'의 정체는?", options: ['백설기 위에 토마토소스와 치즈를 얹은 떡', '피자 도우에 떡볶이를 올린 빵', '피자 모양으로 자른 콩설기', '치즈를 넣고 튀긴 가래떡'], note: '하얀 백설기가 도우 역할을 해요. 떡과 피자의 만남!', source: GOOGLE_BLOG },
  { id: 'f5', subject: 'food', text: '4월에 검색량이 전년보다 약 150배 늘어난 재료는?', options: ['우베', '말차', '흑임자', '피스타치오'], note: '보라색 참마인 우베예요. 두쫀쿠와 버터떡의 바통을 이어받았어요.', source: GOOGLE_BLOG },
  { id: 'f6', subject: 'food', text: '2026년 디저트 유행이 지나간 순서로 맞는 것은?', options: ['두쫀쿠 → 버터떡 → 우베 → 피자설기', '버터떡 → 두쫀쿠 → 피자설기 → 우베', '우베 → 피자설기 → 두쫀쿠 → 버터떡', '피자설기 → 우베 → 버터떡 → 두쫀쿠'], note: '연초 두쫀쿠, 3월 버터떡, 4월 우베, 늦여름 피자설기 순서였어요.', source: GOOGLE_BLOG },
  { id: 'f7', subject: 'food', text: "'음식·간식' 상위 10위 안에 들지 못한 것은?", options: ['떡볶이', '두부', '달걀', '커피믹스'], note: '두부 4위, 달걀 5위, 커피믹스 6위. 떡볶이는 10위 안에 없었어요.', source: GOOGLE },

  // ── 밈·캐릭터 ──
  { id: 'm1', subject: 'meme', text: "사람들이 '뜻'을 가장 궁금해한 '뜻·밈' 부문 1위는?", options: ['밤티', '영크크', '샤갈', '줴줴이야'], note: '1위 밤티, 2위 줴줴이야, 3위 영크크, 4위 샤갈이었어요.', source: GOOGLE },
  { id: 'm2', subject: 'meme', text: "챌린지로 퍼진 밈 'L을 가져가'에서 L의 뜻은?", options: ['패배(Loss)', '사랑(Love)', '행운(Luck)', '전설(Legend)'], note: "영어 'Take the L'에서 왔어요. 패배를 받아들이라는 뜻이에요.", source: '캐릿(10/15)' },
  { id: 'm3', subject: 'meme', text: '대전 오월드를 탈출했다가 열흘 만에 돌아온 늑대의 이름은?', options: ['늑구', '부캉이', '모몽가', '우사기'], note: '많은 사람이 무사히 돌아오길 기다린 늑대, 늑구예요.', source: GOOGLE_BLOG },
  { id: 'm4', subject: 'meme', text: "부산 북항의 스타 '부캉이'는 어떤 동물일까?", options: ['흑상어', '수달', '물범', '펭귄'], note: '북항에 나타난 흑상어예요. 늑구와 함께 올해의 동물 스타였어요.', source: GOOGLE_BLOG },
  { id: 'm5', subject: 'meme', text: "하반기에 검색이 몰린 '우사기'와 '모몽가'는 어느 작품의 캐릭터일까?", options: ['치이카와', '포코피아', '메이플 플래닛', '도깨비의 세계'], note: "우리말로는 '먼작귀'라고도 불러요. 하반기 내내 친구들이 차례로 검색어에 올랐어요.", source: GOOGLE_BLOG },
  { id: 'm6', subject: 'meme', text: '3월에 새로 검색어에 오른, 포켓몬과 함께 마을을 꾸미는 게임은?', options: ['포코피아', '붉은 사막', '아이온 2', '봉누도 2'], note: '포켓몬과 함께 사는 마을을 가꾸는 게임이에요. 3월에 새로 검색어에 이름을 올렸어요.', source: GOOGLE_BLOG },

  // ── 콘텐츠·스포츠 ──
  { id: 'c1', subject: 'content', text: '2026년 영화 검색어 1위는?', options: ['오디세이', '호프', '왕과 사는 남자', '살목지'], note: '1위 오디세이, 2위 호프, 3위 왕과 사는 남자였어요.', source: GOOGLE },
  { id: 'c2', subject: 'content', text: 'TV·드라마·예능 부문 1위는?', options: ['김부장', '참교육', '나는 SOLO', '21세기 대군부인'], note: '김부장이 1위! 참교육과 나는 SOLO가 뒤를 이었어요.', source: GOOGLE },
  { id: 'c3', subject: 'content', text: '게임 부문 검색어 1위는?', options: ['리니지 클래식', '메이플 플래닛', '붉은 사막', '아이온 2'], note: '1위부터 4위까지 리니지 클래식, 메이플 플래닛, 붉은 사막, 아이온 2 순이에요.', source: GOOGLE },
  { id: 'c4', subject: 'content', text: '종합 검색어에서 제미나이 바로 다음, 2위에 오른 것은?', options: ['2026 FIFA 월드컵', '2026년 동계올림픽', '삼성전자', '연금'], note: '월드컵이 2위, 동계올림픽은 6위였어요. 스포츠로 꽉 찬 한 해였죠.', source: GOOGLE },
  { id: 'c5', subject: 'content', text: "'스포츠 경기' 부문 1위에 오른 맞대결은?", options: ['KIA 대 삼성', '멕시코 대 한국', '한국 대 체코', 'LG 대 KIA'], note: '월드컵 경기를 제치고 프로야구가 1위! 2위도 KT 대 삼성이었어요.', source: GOOGLE },
  { id: 'c6', subject: 'content', text: '3월에 검색량이 전년보다 140배 넘게 늘어난 대회는?', options: ['WBC', '동계올림픽', '아시안게임', 'FIFA 월드컵'], note: "월드 베이스볼 클래식(WBC)이에요. 'WBC 중계'도 새로 검색어에 올랐어요.", source: GOOGLE_BLOG },
  { id: 'c7', subject: 'content', text: 'K-POP 부문에서 검색어 1위를 차지한 아티스트는?', options: ['제니', '리센느', '리사', 'BTS'], note: '1위 제니, 2위 리센느, 3위 리사, 4위 BTS였어요.', source: GOOGLE },

  // ── AI·생활 ──
  { id: 'l1', subject: 'life', text: '2026년 대한민국 구글 종합 검색어 1위는?', options: ['제미나이', '2026 FIFA 월드컵', '민생지원금', '삼성전자'], note: '사람도 사건도 아닌 AI가 1위에 올랐어요.', source: GOOGLE },
  { id: 'l2', subject: 'life', text: '말로 설명하면 AI가 코드를 짜 주는 방식을 부르는 말은?', options: ['바이브코딩', '무드코딩', '토크코딩', '딸깍코딩'], note: '개발자가 아닌 사람들도 앱과 사이트를 만들기 시작했어요.', source: GOOGLE_BLOG },
  { id: 'l3', subject: 'life', text: '코딩 AI 도구 검색은 전년보다 얼마나 늘었을까?', options: ['90배 넘게', '2배쯤', '9배쯤', '900배 넘게'], note: '무려 90배 넘게 늘었어요.', source: GOOGLE_BLOG },
  { id: 'l4', subject: 'life', text: '취업준비생이 바이브코딩으로 만들어 사흘 만에 60만 명이 찾은 온라인 공간은?', options: ['절', '목욕탕', '노래방', '만화방'], note: "온라인 절 '산사'예요. 화면 속에서도 쉬고 싶은 마음이 통했나 봐요.", source: GOOGLE_BLOG },
  { id: 'l5', subject: 'life', text: '18년 만에 다시 공휴일로 돌아온 날은?', options: ['제헌절', '식목일', '한글날', '국군의 날'], note: '7월 17일 제헌절이에요. 6월에 검색이 크게 늘었어요.', source: GOOGLE_BLOG },
  { id: 'l6', subject: 'life', text: "투자자들의 단골 검색어 '삼전닉스'는 어떤 두 회사를 합친 말일까?", options: ['삼성전자 + SK하이닉스', '삼성전기 + SK하이닉스', '삼성전자 + 한미반도체', '삼성전기 + 한미반도체'], note: '종합 4위 삼성전자와 5위 SK하이닉스를 한 번에 부르는 말이에요.', source: GOOGLE },
  { id: 'l7', subject: 'life', text: "구글 '올해의 검색어' 순위를 정하는 기준은?", options: ['작년보다 검색이 크게 늘어난 정도', '한 해 동안 검색된 전체 횟수', '이용자 투표 결과', '뉴스에 나온 횟수'], note: '많이 검색된 순서가 아니라 관심이 급상승한 순서예요. 늘 검색하는 말은 순위에 잘 안 나와요.', source: GOOGLE },
  { id: 'l8', subject: 'life', text: '직장인 1,000명이 가장 좋다고 한 연말 모임은?', options: ['저녁 식사 위주로 1차만', '저녁 술자리 중심', '집에서 하는 홈파티'], note: '1차만 44.4%, 술자리 32.5%, 홈파티 28.8%였어요(중복 응답).', source: '엠브레인 트렌드모니터(12/8~11)' },
  { id: 'l9', subject: 'life', text: '직장인이 꼽은 연말 계획 1위는?', options: ['집에서 휴식', '가족 모임', '친구·지인과 송년회'], note: '집에서 휴식 46.3%, 가족 모임 37.5%, 친구·지인 송년회 35.5%(중복 응답). 집콕이 대세예요.', source: '엠브레인 트렌드모니터(12/8~11)' },
  { id: 'l10', subject: 'life', text: '곧 다가올 2027년 정미년은 무슨 해일까?', options: ['붉은 양의 해', '붉은 말의 해', '푸른 뱀의 해', '노란 원숭이의 해'], note: '2026년 붉은 말에 이어 2027년은 붉은 양이에요.', source: '십간십이지' },
];

export const GRADES = [
  { min: 100, title: '걸어 다니는 검색창', emoji: '🏆', color: '#d4a017', keyword: '만점 · 유행 저장소 · 모임의 해설위원', description: '2026년을 통째로 저장해 둔 분이군요! 남들이 "그게 뭐야?" 할 때 이미 유래까지 설명하고 있었을 거예요. 송년회에서 대화가 끊기면 모두가 당신을 쳐다봅니다.', tip: '아는 게 많을수록 "그건 벌써 지났어"라는 말이 나오기 쉬워요. 이제 막 알게 된 사람에게는 신나게 맞장구쳐 주세요. 유행은 같이 놀 때 제일 재밌거든요.' },
  { min: 70, title: '트렌드 조교', emoji: '🎓', color: '#8e44ad', keyword: '빠른 습득 · 눈치 백단 · 믿음직한 정보통', description: '웬만한 유행은 다 스쳐 지나간 분이에요. 모든 걸 챙겨 보진 않아도 중요한 건 놓치지 않는 감각이 있어요. 친구들이 "요즘 뭐가 유행이야?"를 물어보러 오는 사람, 바로 당신이에요.', tip: '오답노트에 나온 문제만 채우면 만점이에요. 다시 풀면 다른 문제가 섞여 나오니 바로 재시험에 도전해 보세요.' },
  { min: 40, title: '알고리즘 적정 섭취러', emoji: '📱', color: '#2980b9', keyword: '균형 감각 · 선택적 관심 · 딱 좋은 거리', description: '유행에 휩쓸리지도, 뒤처지지도 않는 딱 좋은 거리를 지키는 분이에요. 내가 좋아하는 분야는 빠삭하고 나머지는 "아, 그거 들어봤어!" 정도. 가장 편안하게 한 해를 보낸 유형일지도 몰라요.', tip: '과목별 점수를 보면 올해 내 관심이 어디에 있었는지 보여요. 점수가 낮은 과목에서 하나만 골라 연말 연휴에 즐겨 보세요.' },
  { min: 10, title: '마이웨이 탐험가', emoji: '🧭', color: '#27ae60', keyword: '나만의 취향 · 흔들리지 않음 · 조용한 자신감', description: '남들이 줄 설 때 내 갈 길을 간 분이에요. 유행 대신 내 취향으로 한 해를 채웠다면 그게 진짜 알찬 2026년이죠. 요즘 이야기를 모른다고 주눅 들 필요 없어요.', tip: '모임에서는 "그게 뭐야? 알려줘!"가 최고의 대화 시작이에요. 아는 척보다 궁금해하는 사람이 더 인기 있답니다.' },
  { min: 0, title: '디지털 디톡스 수석', emoji: '🧘', color: '#16a085', keyword: '0점 · 완벽한 단절 · 맑은 정신', description: '찍어도 하나는 맞는데 0점이라니, 이것도 재능이에요! 혹시 산사에서 한 해를 보내셨나요? 알고리즘이 끝내 당신을 찾지 못했어요. 가장 조용하고 맑은 2026년을 보낸 분입니다.', tip: '오답노트를 천천히 읽으면 1분 만에 2026년을 따라잡을 수 있어요. 그리고 다시 한번 도전!' },
];

export const gradeOf = (score) => GRADES.find((g) => score >= g.min);

export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 한 회분 시험지: 과목별 정해진 수만큼 뽑는다. avoid(직전 회차 문제 id)는 되도록 뒤로 미룬다
export function buildExam(avoid = [], rng = Math.random) {
  return Object.entries(SUBJECTS).flatMap(([key, { count }]) => {
    const pool = shuffle(QUESTION_BANK.filter((q) => q.subject === key), rng);
    const fresh = pool.filter((q) => !avoid.includes(q.id));
    const used = pool.filter((q) => avoid.includes(q.id));
    return [...fresh, ...used].slice(0, count)
      .map((q) => ({ ...q, answer: q.options[0], options: shuffle(q.options, rng) }));
  });
}
