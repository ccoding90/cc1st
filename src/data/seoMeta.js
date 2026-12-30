// 페이지별 SEO 정보 (title · description)
// - 빌드할 때 vite.config.js가 이 목록으로 주소별 HTML(dist/<경로>.html)을 만들어
//   canonical · OG 태그를 넣는다 → 카카오톡·검색엔진이 페이지마다 다른 미리보기를 본다
// - 화면 이동 시에는 SeoManager(App.jsx)가 같은 값으로 제목·메타를 갱신한다
// 새 페이지(테스트)를 추가하면 여기에도 한 줄 추가할 것
import { COFFEE_GAMES } from '../components/coffee/games.js';
import { INSIGHT_POSTS } from './insightPosts.js';
import { BLOG_POSTS } from './blogPosts.js';

export const SITE_URL = 'https://cc1st.pages.dev';

const TESTS = {
  '/trending': ['이달의 인기 테스트 - 매월 업데이트 | CCGG', 'MBTI, 러브 랭귀지, 색깔 심리, K-POP 팬 유형 등 다양한 무료 심리 테스트를 즐겨보세요. 매월 새로운 인기 테스트가 업데이트됩니다.'],
  '/year-end-quiz-2026': ['2026 트렌드 연말고사 - 올해의 검색어, 나는 몇 점? | CCGG', '두쫀쿠, 늑구, 제미나이까지! 구글 2026 올해의 검색어로 만든 10문제 연말 퀴즈. 과목별 성적과 오답노트로 올 한 해를 돌아보세요.'],
  '/mbti': ['MBTI 성격 유형 테스트 - 20문항 무료 검사 (2026 연말판) | CCGG', '20문항 무료 MBTI 테스트로 16가지 성격 유형을 알아보세요. 송년회 속 내 모습, AI 쓰는 습관, 2027년 한 줄 처방까지 담은 2026 연말판입니다.'],
  '/celebrity': ['연예인 이상형 테스트 - 나와 찰떡인 이상형은? | CCGG', '나와 찰떡인 연예인 이상형은 누구일까요? 10문항으로 알아보는 이상형 테스트.'],
  '/love-language': ['러브 랭귀지 테스트 - 내가 사랑받는 방식은? | CCGG', '나는 어떤 방식으로 사랑을 주고받을까? 5가지 사랑의 언어를 알아보세요.'],
  '/color-test': ['색깔 심리 테스트 - 내 성격을 색깔로? | CCGG', '내 성격을 색깔로 표현하면? 6가지 색깔 중 나는 어떤 색일까요?'],
  '/mental-age': ['심리 나이 테스트 - 당신의 마음의 나이는? | CCGG', '내 마음의 나이는 몇 살일까요? 10대부터 50대까지 확인해보세요.'],
  '/kpop-fan': ['K-POP 팬 유형 테스트 - 나는 어떤 팬일까? | CCGG', '충성 팬덤파? 음악 감상파? 나는 어떤 스타일의 팬일까요?'],
  '/stress-type': ['스트레스 대처 유형 테스트 - 나는 어떻게 스트레스를 풀까? | CCGG', '폭발형? 잠수형? 먹방형? 나는 스트레스를 어떻게 풀까요?'],
  '/investment-type': ['주식 투자 유형 테스트 - 나의 투자 성향은? | CCGG', '나의 투자 성향은? 성장주·가치투자·ETF·트렌드형 중 어떤 유형인지 알아보세요.'],
  '/gatsaeng-test': ['갓생 레벨 테스트 - 나는 얼마나 갓생살고 있을까? | CCGG', '2026 MZ세대 최고 트렌드 갓생! 나의 갓생 지수를 체크해보세요.'],
  '/dating-style': ['연애 리얼리티 유형 테스트 - 나의 연애 스타일은? | CCGG', '하트시그널 속 나는 어떤 유형? 로맨티스트·전략가·직진형·관찰형 중 나는?'],
  '/travel-style': ['황금연휴 여행 유형 테스트 - 나의 여행 스타일은? | CCGG', '탐험형·힐링형·문화형·미식형 중 나에게 맞는 여행 스타일은?'],
  '/feelconomy-type': ['필코노미 소비 유형 테스트 - 감정이 지갑을 여는 나의 소비 스타일 | CCGG', '기분이 지갑을 연다? 2026 최신 트렌드 필코노미로 나의 감정 소비 유형을 알아보세요.'],
  '/emotion-type': ['감정 루틴 유형 테스트 - 나의 감정 처리 방식은? | CCGG', '나는 감정을 어떻게 처리할까? 메타센싱 트렌드로 나의 감정 관리 패턴을 진단해보세요.'],
  '/soccer-type': ['나는 어떤 축구 포지션 유형? 2026 월드컵 테스트 | CCGG', '손흥민형 공격수? 김민재형 수비수? 2026 월드컵 기념, 나의 포지션 유형을 10문항으로 알아보세요.'],
  '/trend-2027': ['트렌드 코리아 2027 유형 테스트 - 나는 어떤 2027 트렌드형 인간? | CCGG', '라이프 ROI·해봄경제·안목자본·휴먼엣지 중 나는 어떤 트렌드형 인간? 트렌드 코리아 2027 유형 테스트.'],
  '/halloween-type': ['할로윈 캐릭터 유형 테스트 - 나는 어떤 K-오컬트 캐릭터? | CCGG', '구미호·저승사자·도깨비·데몬 헌터 중 나와 닮은 K-오컬트 캐릭터와 코스튬 추천까지.'],
  '/boredom-test': ['가을 권태 지수 테스트 - 나의 권태 레벨은? | CCGG', '볼 건 많은데 다 지루하다면? 권태사회 키워드로 알아보는 나의 권태 레벨 0~20점 진단.'],
};

const GAMES = {
  '/game-hub': ['게임 센터 - 스톤몬스터2·골키퍼·커피내기 | CCGG', '도트 액션 스톤몬스터2, 스톤몬스터 RPG, 월드컵 골키퍼 챌린지, 쓰리조 챌린지, 점심 커피내기까지! 로그인 없이 바로 즐기는 무료 웹게임.'],
  '/goalkeeper-game': ['월드컵 골키퍼 챌린지 - 선방왕 랭킹 | CCGG', '슈팅 방향을 읽고 막아라! 2026 FIFA 월드컵 기념 골키퍼 반응 게임. 로그인 없이 선방왕 랭킹 등록 가능!'],
  '/three-jo-game': ['쓰리조 챌린지 - 탑뷰 런앤건 보스전 | CCGG', '몰려오는 적과 보스를 뚫어라! 로그인 없이 바로 하는 탑뷰 런앤건 게임, 최고 점수 랭킹에 도전하세요.'],
  '/stone-monster': ['스톤몬스터 - 포식 진화 도트 RPG | CCGG', '몬스터를 잡아먹고 진화하라! 100종 도트 도감, 레벨업 진화, 유전자 시너지까지 즐기는 무료 웹 RPG.'],
  '/stone-monster-2': ['스톤몬스터2 - 스톤몬 타고 떠나는 도트 액션 모험 | CCGG', '공룡 스톤몬을 타고 화염맵부터 사막·기계도시·별하늘까지 6탄을 돌파하라! 실시간 배틀로얄 대결, 달리기 대결, 150종 도감까지. 로그인 없이 휴대폰과 PC에서 바로 하는 무료 도트 게임.'],
  '/coffee-bet': [`점심 커피내기 게임 ${Object.keys(COFFEE_GAMES).length}종 - 오늘 커피는 누가? | CCGG`, '시한폭탄 패스·사다리·외나무다리·산악 레이스·결재받기·낚시왕·계단 퇴근 레이스·QR 진검승부! 2~10명이 함께하는 사무실 필수 커피내기 게임.'],
};

// 커피내기 개별 게임 (단독 HTML 페이지(href)는 자체 메타가 있으므로 제외)
const COFFEE = Object.fromEntries(
  Object.entries(COFFEE_GAMES)
    .filter(([, g]) => !g.href)
    .map(([id, g]) => [g.route || `/coffee-bet/${id}`, [`${g.title} - 커피내기 게임 | CCGG`, `${g.emoji} ${g.desc}. 2~10명 참가, 오늘 커피 당첨자를 정하는 사무실 내기 게임.`]])
);

const CONTENT = {
  '/blog': ['MBTI 블로그 - 유형별 성격 이야기 | CCGG', 'MBTI 16가지 유형별 성격과 심리 이야기를 쉽고 재미있게 정리한 CCGG 블로그.'],
  '/insight': ['심리 인사이트 - 러브 랭귀지·투자 심리·색채 심리학 | CCGG', '러브 랭귀지, 투자 심리, 색채 심리학 등 테스트 뒤에 숨은 심리학 이야기를 소개합니다.'],
  '/novel': ['웹소설 | CCGG', '누구나 쓰고 읽을 수 있는 CCGG 웹소설. 연재 중인 작품을 만나보세요.'],
  '/board': ['커뮤니티 게시판 | CCGG', '테스트 결과를 나누고 이야기하는 CCGG 커뮤니티 게시판.'],
  '/inquiry': ['제휴 문의 | CCGG', 'CCGG 광고·콘텐츠 제휴 및 문의 접수.'],
  '/about': ['CCGG 소개 - 무료 심리 테스트 & 성격 유형 검사', 'CCGG는 MBTI, 연애, 성격 유형 등 무료 심리 테스트와 미니게임을 제공하는 사이트입니다.'],
  '/privacy': ['CCGG 개인정보처리방침', 'CCGG 개인정보처리방침 및 쿠키·광고(Google AdSense) 안내.'],
};

// 블로그·인사이트 글: 글 목록 데이터에서 자동으로 만든다
export const ARTICLES = [
  ...INSIGHT_POSTS.map((post) => ({ path: `/insight/${post.id}`, post })),
  ...BLOG_POSTS.map((post) => ({ path: `/blog/${post.id}`, post })),
];
const ARTICLE_META = Object.fromEntries(
  ARTICLES.map(({ path, post }) => [path, [`${post.title} | CCGG`, post.summary]])
);

export const PAGE_META = Object.fromEntries(
  Object.entries({ ...TESTS, ...GAMES, ...COFFEE, ...CONTENT, ...ARTICLE_META })
    .map(([path, [title, description]]) => [path, { title, description }])
);

// '/'는 '/trending'으로 이동하므로 같은 정보를 쓴다
export function getPageMeta(pathname) {
  const path = pathname === '/' ? '/trending' : pathname.replace(/\/+$/, '') || '/';
  const meta = PAGE_META[path];
  return meta ? { ...meta, path, url: SITE_URL + path } : null;
}
