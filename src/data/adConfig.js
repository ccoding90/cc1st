// Google AdSense 광고 자리 설정
// - 게시자 ID는 index.html의 AdSense 스크립트, public/ads.txt와 반드시 같아야 한다
// - slot: 애드센스 [광고] > [광고 단위 기준] > 디스플레이 광고를 만들면 나오는 data-ad-slot 숫자
//   비어 있으면 광고 자리가 아예 그려지지 않는다
// - 게임 화면, 테스트 문항 화면, 게시판·웹소설, 소개·개인정보처리방침에는 넣지 않는다
//   (실수 클릭 유발·콘텐츠 없는 화면·검수 안 된 글은 애드센스 정책 위반이 될 수 있음)
export const AD_CLIENT = 'ca-pub-7810612421017960';

export const AD_SLOTS = {
  article: '5779734733',  // 블로그·인사이트 글 본문 중간과 끝
  result: '9141917755',   // 심리테스트 결과 카드 아래
};
