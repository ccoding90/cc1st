// 매월 1일 자동 업데이트되는 월별 인기 테스트 데이터
// 업데이트 기준: 전월 기준 구글 검색 상위권 (10대~40대 대상)

export const MONTHLY_TESTS = {
  '2027-01': {
    label: '2027년 1월',
    description: '2027 새해 첫 달! MBTI 새해판·트렌드 코리아·러브랭귀지로 새해 나를 알아봐요 🎊✨',
    emoji: '🎊',
    basis: "새해엔 MBTI와 트렌드 코리아 2027이 검색 상위권에 오르는 흐름을 참고했어요. TOP 번호는 추천 순서예요.",
    tests: [
      {
        id: 'mbti',
        title: '🔮 MBTI 성격 유형 테스트',
        description: '2027 새해엔 나를 제대로 알자! 20문항으로 내 MBTI 유형과 올해 한 줄 처방, AI 활용 스타일까지 확인해보세요.',
        emoji: '🔮',
        tags: ['MBTI', '새해', '성격'],
        path: '/mbti',
        isAvailable: true,
        isNew: false,
        searchRank: 1
      },
      {
        id: 'trend-2027',
        title: '📘 트렌드 코리아 2027 유형 테스트',
        description: '새해엔 내 유형부터! 라이프 ROI·해봄경제·안목자본·휴먼엣지 중 나는 어떤 2027 트렌드형 인간일까요?',
        emoji: '📘',
        tags: ['트렌드코리아2027', '새해', '자기분석'],
        path: '/trend-2027',
        isAvailable: true,
        isNew: false,
        searchRank: 2
      },
      {
        id: 'love-language',
        title: '💕 러브 랭귀지 테스트',
        description: '새해 첫 설렘! 선물·말·시간·스킨십·봉사 중 내가 사랑을 주고받는 방식은? 2027년 새 인연에 앞서 알아보세요.',
        emoji: '💕',
        tags: ['연애', '러브랭귀지', '새해'],
        path: '/love-language',
        isAvailable: true,
        isNew: true,
        searchRank: 3
      },
      {
        id: 'mental-age',
        title: '🧠 심리 나이 테스트',
        description: '2027년, 내 마음의 나이는 몇 살일까요? 10대부터 50대까지 친구들과 비교해보세요!',
        emoji: '🧠',
        tags: ['심리나이', '새해', '성격'],
        path: '/mental-age',
        isAvailable: true,
        isNew: true,
        searchRank: 4
      },
      {
        id: 'color-test',
        title: '🎨 색깔 심리 테스트',
        description: '2027년 나를 대표하는 색은? 6가지 색깔로 알아보는 내 성격과 새해 에너지!',
        emoji: '🎨',
        tags: ['색깔심리', '새해', '성격'],
        path: '/color-test',
        isAvailable: true,
        isNew: true,
        searchRank: 5
      }
    ]
  },
  '2026-12': {
    label: '2026년 12월',
    description: '올해의 마지막 테스트! 2026 트렌드 연말고사 · 20문항으로 새로워진 MBTI · 유형별 연말 모드 🎄📝',
    emoji: '🎄',
    basis: "구글 '2026 올해의 검색어'(12월 9일 발표)와 12월 연말 설문 보도를 참고해 골랐어요. TOP 번호는 추천 순서예요.",
    tests: [
      {
        id: 'year-end-quiz-2026',
        title: '📝 2026 트렌드 연말고사',
        description: '두쫀쿠, 늑구, 제미나이까지! 구글 올해의 검색어로 만든 10문제. 올해를 알차게 보낸 나의 점수는 몇 점?',
        emoji: '📝',
        tags: ['올해의검색어', '연말결산', '퀴즈게임'],
        path: '/year-end-quiz-2026',
        isAvailable: true,
        isNew: true,
        searchRank: 1
      },
      {
        id: 'mbti',
        title: '🎄 MBTI 테스트 2026 연말판',
        description: '20문항으로 새로워졌어요! 내 성격 유형과 송년회 속 내 모습, AI 쓰는 습관, 2027년 한 줄 처방까지.',
        emoji: '🔮',
        tags: ['MBTI', '송년회', '2027'],
        path: '/mbti',
        isAvailable: true,
        isNew: true,
        searchRank: 2
      },
      {
        id: 'trend-2027',
        title: '📘 트렌드 코리아 2027 유형 테스트',
        description: '이제 곧 2027년! 라이프 ROI·해봄경제·안목자본·휴먼엣지 중 나는 어떤 트렌드형 인간일까요?',
        emoji: '🐑',
        tags: ['트렌드코리아2027', '새해', '자기분석'],
        path: '/trend-2027',
        isAvailable: true,
        isNew: false,
        searchRank: 3
      },
      {
        id: 'coffee-bet',
        title: '☕ 점심 커피내기 게임',
        description: '송년회 2차 대신 커피 한 잔! 사다리·결재받기·낚시왕·계단 퇴근 레이스로 오늘의 커피 당첨자를 정해요.',
        emoji: '☕',
        tags: ['게임', '송년회', '직장인'],
        path: '/coffee-bet',
        isAvailable: true,
        isNew: false,
        searchRank: 4
      },
      {
        id: 'gatsaeng-test',
        title: '갓생 레벨 테스트',
        description: '올해 나는 얼마나 갓생을 살았을까? 새해 계획을 세우기 전에 확인하는 2026년 갓생 지수.',
        emoji: '🔥',
        tags: ['갓생', '연말결산', '새해계획'],
        path: '/gatsaeng-test',
        isAvailable: true,
        isNew: false,
        searchRank: 5
      },
      {
        id: 'love-language',
        title: '러브 랭귀지 테스트',
        description: '크리스마스 선물 고민 중이라면? 선물, 말, 시간, 스킨십, 봉사 중 내가 사랑을 느끼는 언어를 알아보세요.',
        emoji: '💝',
        tags: ['크리스마스', '연애', '선물'],
        path: '/love-language',
        isAvailable: true,
        isNew: false,
        searchRank: 6
      }
    ]
  },
  '2026-10': {
    label: '2026년 10월',
    description: '트렌드 코리아 2027 출간 · 할로윈 · 가을 권태 시즌! 2027 트렌드 유형·할로윈 캐릭터·권태 지수 🎃🍂',
    emoji: '🎃',
    tests: [
      {
        id: 'trend-2027',
        title: '📘 트렌드 코리아 2027 유형 테스트',
        description: '베스트셀러 1위 트렌드 코리아 2027 출간! 라이프 ROI·해봄경제·안목자본·휴먼엣지 중 나는 어떤 트렌드형 인간?',
        emoji: '📘',
        tags: ['트렌드코리아2027', '자기분석', 'AI시대'],
        path: '/trend-2027',
        isAvailable: true,
        isNew: true,
        searchRank: 1
      },
      {
        id: 'halloween-type',
        title: '🎃 할로윈 캐릭터 유형 테스트',
        description: '10월 31일 할로윈! 구미호·저승사자·도깨비·데몬 헌터 중 나와 닮은 K-오컬트 캐릭터와 코스튬 추천까지.',
        emoji: '🎃',
        tags: ['할로윈', '코스튬', 'K-오컬트'],
        path: '/halloween-type',
        isAvailable: true,
        isNew: true,
        searchRank: 2
      },
      {
        id: 'boredom-test',
        title: '🍂 가을 권태 지수 테스트',
        description: '볼 건 많은데 다 지루하다면? 2027 키워드 권태사회로 알아보는 나의 권태 레벨 0~20점 진단.',
        emoji: '🍂',
        tags: ['권태사회', '가을', '무기력'],
        path: '/boredom-test',
        isAvailable: true,
        isNew: true,
        searchRank: 3
      },
      {
        id: 'coffee-bet',
        title: '☕ 점심 커피내기 게임',
        description: '시한폭탄 패스·사다리·외나무다리·등산·결재받기! 오늘 커피는 누가 살까? 사무실 필수 내기 게임.',
        emoji: '☕',
        tags: ['게임', '커피내기', '직장인'],
        path: '/coffee-bet',
        isAvailable: true,
        isNew: true,
        searchRank: 4
      },
      {
        id: 'travel-style',
        title: '가을 여행 유형 테스트',
        description: '단풍 시즌 개막! 탐험형·힐링형·문화형·미식형 중 이번 가을 나에게 맞는 여행 스타일은?',
        emoji: '🍁',
        tags: ['단풍', '가을여행', '여행'],
        path: '/travel-style',
        isAvailable: true,
        isNew: false,
        searchRank: 5
      },
      {
        id: 'stress-type',
        title: '스트레스 대처 유형 테스트',
        description: '하반기 업무 스퍼트 시즌! 폭발형? 잠수형? 먹방형? 나는 스트레스를 어떻게 풀까요?',
        emoji: '😤',
        tags: ['스트레스', '번아웃', '힐링'],
        path: '/stress-type',
        isAvailable: true,
        isNew: false,
        searchRank: 6
      },
      {
        id: 'mbti',
        title: 'MBTI 성격 유형 테스트',
        description: '16가지 성격 유형으로 나를 알아보세요. 가장 정확한 MBTI 테스트!',
        emoji: '🔮',
        tags: ['MBTI', '성격', '심리'],
        path: '/mbti',
        isAvailable: true,
        isNew: false,
        searchRank: 7
      }
    ]
  },
  '2026-06': {
    label: '2026년 6월',
    description: '2026 FIFA 월드컵 개막! 포지션 테스트·골키퍼 게임·AI 트렌드 ⚽🌍',
    emoji: '⚽',
    tests: [
      {
        id: 'goalkeeper-game',
        title: '⚽ 월드컵 골키퍼 챌린지',
        description: '슈팅 방향을 읽고 막아라! 2026 FIFA 월드컵 기념 골키퍼 반응 게임. 로그인 없이 선방왕 랭킹 등록 가능!',
        emoji: '🧤',
        tags: ['게임', '월드컵', '골키퍼'],
        path: '/goalkeeper-game',
        isAvailable: true,
        isNew: true,
        searchRank: 1
      },
      {
        id: 'soccer-type',
        title: '나는 어떤 축구 포지션 유형?',
        description: '손흥민형 공격수? 김민재형 수비수? 2026 월드컵 기념, 나의 포지션 유형을 10문항으로 알아보세요.',
        emoji: '⚽',
        tags: ['월드컵', '포지션', '성격'],
        path: '/soccer-type',
        isAvailable: true,
        isNew: true,
        searchRank: 2
      },
      {
        id: 'travel-style',
        title: '여름 여행 유형 테스트',
        description: '이번 여름, 나의 여행 스타일은? 탐험형·힐링형·문화형·미식형 중 어떤 여행자인지 알아보세요.',
        emoji: '🌏',
        tags: ['여름휴가', '여행', '바캉스'],
        path: '/travel-style',
        isAvailable: true,
        isNew: false,
        searchRank: 3
      },
      {
        id: 'gatsaeng-test',
        title: '갓생 레벨 테스트',
        description: '상반기를 얼마나 갓생살았나? 6월 중간점검! 2026 MZ세대 최고 트렌드 갓생 지수 체크.',
        emoji: '🔥',
        tags: ['갓생', '자기계발', '상반기'],
        path: '/gatsaeng-test',
        isAvailable: true,
        isNew: false,
        searchRank: 4
      },
      {
        id: 'emotion-type',
        title: '감정 루틴 유형 테스트',
        description: '나는 감정을 어떻게 처리할까? 메타센싱 트렌드로 나의 감정 관리 패턴을 진단해보세요.',
        emoji: '💆',
        tags: ['감정관리', '심리', '번아웃'],
        path: '/emotion-type',
        isAvailable: true,
        isNew: false,
        searchRank: 5
      },
      {
        id: 'stress-type',
        title: '스트레스 대처 유형 테스트',
        description: '여름 번아웃 시즌! 폭발형? 잠수형? 먹방형? 나는 스트레스를 어떻게 풀까요?',
        emoji: '😤',
        tags: ['스트레스', '번아웃', '힐링'],
        path: '/stress-type',
        isAvailable: true,
        isNew: false,
        searchRank: 6
      },
      {
        id: 'mbti',
        title: 'MBTI 성격 유형 테스트',
        description: '16가지 성격 유형으로 나를 알아보세요. 가장 정확한 MBTI 테스트!',
        emoji: '🔮',
        tags: ['MBTI', '성격', '심리'],
        path: '/mbti',
        isAvailable: true,
        isNew: false,
        searchRank: 7
      }
    ]
  },
  '2026-05': {
    label: '2026년 5월',
    description: '5월 황금연휴 기념! 필코노미·메타센싱·여행 스타일 업데이트 🌿',
    emoji: '🌿',
    tests: [
      {
        id: 'travel-style',
        title: '황금연휴 여행 유형 테스트',
        description: '5월 황금연휴, 나의 여행 스타일은? 탐험형·힐링형·문화형·미식형 중 어떤 여행자인지 알아보세요.',
        emoji: '🌏',
        tags: ['황금연휴', '여행', '5월'],
        path: '/travel-style',
        isAvailable: true,
        isNew: true,
        searchRank: 1
      },
      {
        id: 'feelconomy-type',
        title: '필코노미 소비 유형 테스트',
        description: '기분이 지갑을 연다? 2026 최신 트렌드 필코노미로 나의 감정 소비 유형을 알아보세요.',
        emoji: '🛍️',
        tags: ['필코노미', '소비', '트렌드'],
        path: '/feelconomy-type',
        isAvailable: true,
        isNew: true,
        searchRank: 3
      },
      {
        id: 'emotion-type',
        title: '감정 루틴 유형 테스트',
        description: '나는 감정을 어떻게 처리할까? 2026 메타센싱 트렌드로 나의 감정 관리 패턴을 진단해보세요.',
        emoji: '💆',
        tags: ['감정관리', '메타센싱', '심리'],
        path: '/emotion-type',
        isAvailable: true,
        isNew: true,
        searchRank: 4
      },
      {
        id: 'investment-type',
        title: '주식 투자 유형 테스트',
        description: '나의 투자 성향은? 성장주·가치투자·ETF·트렌드형 중 어떤 유형인지 알아보세요.',
        emoji: '📈',
        tags: ['주식', '투자', '재테크'],
        path: '/investment-type',
        isAvailable: true,
        isNew: false,
        searchRank: 5
      },
      {
        id: 'gatsaeng-test',
        title: '갓생 레벨 테스트',
        description: '나는 얼마나 갓생살고 있을까? 2026 MZ세대 최고 트렌드 갓생 지수 체크!',
        emoji: '🔥',
        tags: ['갓생', '자기계발', 'MZ'],
        path: '/gatsaeng-test',
        isAvailable: true,
        isNew: false,
        searchRank: 6
      },
      {
        id: 'mbti',
        title: 'MBTI 성격 유형 테스트',
        description: '16가지 성격 유형으로 나를 알아보세요. 가장 정확한 MBTI 테스트!',
        emoji: '🔮',
        tags: ['MBTI', '성격', '심리'],
        path: '/mbti',
        isAvailable: true,
        isNew: false,
        searchRank: 7
      }
    ]
  },
  '2026-04': {
    label: '2026년 4월',
    description: '4월 최신 트렌드 테스트 3종 업데이트! 주식·갓생·연애 🌸',
    emoji: '🌸',
    tests: [
      {
        id: 'investment-type',
        title: '주식 투자 유형 테스트',
        description: '나의 투자 성향은? 성장주·가치투자·ETF·트렌드형 중 어떤 유형인지 알아보세요.',
        emoji: '📈',
        tags: ['주식', '투자', '재테크'],
        path: '/investment-type',
        isAvailable: true,
        isNew: true,
        searchRank: 1
      },
      {
        id: 'gatsaeng-test',
        title: '갓생 레벨 테스트',
        description: '나는 얼마나 갓생살고 있을까? 2026 MZ세대 최고 트렌드 갓생 지수 체크!',
        emoji: '🔥',
        tags: ['갓생', '자기계발', 'MZ'],
        path: '/gatsaeng-test',
        isAvailable: true,
        isNew: true,
        searchRank: 2
      },
      {
        id: 'dating-style',
        title: '연애 리얼리티 유형 테스트',
        description: '하트시그널 속 나는 어떤 유형? 로맨티스트·전략가·직진형·관찰형 중 나는?',
        emoji: '💘',
        tags: ['연애', '하트시그널', '심리'],
        path: '/dating-style',
        isAvailable: true,
        isNew: true,
        searchRank: 3
      },
      {
        id: 'love-language',
        title: '러브 랭귀지 테스트',
        description: '나는 어떤 방식으로 사랑을 주고받을까? 5가지 사랑의 언어를 알아보세요.',
        emoji: '💕',
        tags: ['연애', '심리', '관계'],
        path: '/love-language',
        isAvailable: true,
        isNew: false,
        searchRank: 4
      },
      {
        id: 'mental-age',
        title: '심리 나이 테스트',
        description: '내 마음의 나이는 몇 살일까요? 10대부터 50대까지 확인해보세요.',
        emoji: '🧠',
        tags: ['심리', '성격', '유머'],
        path: '/mental-age',
        isAvailable: true,
        isNew: false,
        searchRank: 5
      },
      {
        id: 'kpop-fan',
        title: 'K-POP 팬 유형 테스트',
        description: '충성 팬덤파? 음악 감상파? 나는 어떤 스타일의 팬일까요?',
        emoji: '🎤',
        tags: ['K-POP', '음악', '팬덤'],
        path: '/kpop-fan',
        isAvailable: true,
        isNew: false,
        searchRank: 6
      },
      {
        id: 'mbti',
        title: 'MBTI 성격 유형 테스트',
        description: '16가지 성격 유형으로 나를 알아보세요. 가장 정확한 MBTI 테스트!',
        emoji: '🔮',
        tags: ['MBTI', '성격', '심리'],
        path: '/mbti',
        isAvailable: true,
        isNew: false,
        searchRank: 7
      }
    ]
  },
  '2026-03': {
    label: '2026년 3월',
    description: '봄을 맞이하는 3월의 인기 테스트 🌱',
    emoji: '🌱',
    tests: [
      {
        id: 'color-test',
        title: '색깔 심리 테스트',
        description: '내 성격을 색깔로 표현하면? 6가지 색깔 중 나는 어떤 색일까요?',
        emoji: '🎨',
        tags: ['심리', '성격', '색깔'],
        path: '/color-test',
        isAvailable: true,
        isNew: false,
        searchRank: 1
      },
      {
        id: 'stress-type',
        title: '스트레스 대처 유형 테스트',
        description: '폭발형? 잠수형? 먹방형? 나는 스트레스를 어떻게 풀까요?',
        emoji: '😤',
        tags: ['심리', '스트레스', '힐링'],
        path: '/stress-type',
        isAvailable: true,
        isNew: false,
        searchRank: 2
      },
      {
        id: 'mbti',
        title: 'MBTI 성격 유형 테스트',
        description: '16가지 성격 유형으로 나를 알아보세요. 가장 정확한 MBTI 테스트!',
        emoji: '🔮',
        tags: ['MBTI', '성격', '심리'],
        path: '/mbti',
        isAvailable: true,
        isNew: false,
        searchRank: 3
      },
      {
        id: 'celebrity',
        title: '연예인 이상형 테스트',
        description: '나와 찰떡인 연예인 이상형은 누구일까요?',
        emoji: '💘',
        tags: ['연애', '이상형', '연예인'],
        path: '/celebrity',
        isAvailable: true,
        isNew: false,
        searchRank: 4
      },
      {
        id: 'love-language',
        title: '러브 랭귀지 테스트',
        description: '나는 어떤 방식으로 사랑을 주고받을까요?',
        emoji: '💕',
        tags: ['연애', '심리', '관계'],
        path: '/love-language',
        isAvailable: true,
        isNew: false,
        searchRank: 5
      }
    ]
  }
};

// 현재 달 키 (YYYY-MM 형식)
export function getCurrentMonthKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

// 월 목록 (최신순 정렬)
export function getMonthList() {
  return Object.keys(MONTHLY_TESTS).sort((a, b) => b.localeCompare(a));
}
