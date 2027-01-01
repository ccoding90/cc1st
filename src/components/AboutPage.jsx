import React from 'react';
import { Link } from 'react-router-dom';
import { TESTS, TEST_GROUPS } from '../data/testCatalog';
import { GAMES } from '../data/gameCatalog';

export default function AboutPage() {
  return (
    <div className="about-wrapper animate-in">
      <div className="about-hero">
        <div className="about-logo">CCGG</div>
        <h1 className="about-title">가볍게 놀고, 나를 조금 더 알아가는 곳</h1>
        <p className="about-subtitle">CCGG는 심리 테스트와 웹게임, 읽을거리를 직접 만들어 무료로 나누는 개인 운영 사이트예요.</p>
      </div>

      <div className="about-section">
        <h2>무엇을 할 수 있나요</h2>
        <p>심리 테스트 {TESTS.length}가지와 게임 {GAMES.length}가지를 설치와 로그인 없이 바로 즐길 수 있어요. 테스트를 마치면 관련된 심리학 이야기를 이어서 읽을 수 있고, 게임에는 공략과 확률을 설명한 글이 있어요.</p>
        <p>매달 계절에 어울리는 테스트를 골라 <Link to="/trending">이달의 테스트</Link>에서 소개해요.</p>
      </div>

      <div className="about-section" id="how">
        <h2>콘텐츠를 만드는 기준</h2>
        <h3>테스트</h3>
        <p>문항과 결과 글은 CCGG가 만들어요. 병원이나 상담실에서 쓰는 검사가 아니고, 많은 사람을 대상으로 정확도를 검증한 적도 없어요. 대신 나올 수 없는 결과가 없는지 모든 답 조합을 넣어 확인하고, <Link to="/guide/how-tests-score">점수를 매기는 방법</Link>을 공개해요.</p>
        <h3>글</h3>
        <p>연구나 통계를 인용하면 글 끝에 출처를 적어요. 한 가지 연구만으로 단정하지 않고, 다른 결과가 있으면 함께 소개하려고 해요. 내용을 고친 글에는 고친 날짜를 표시해요.</p>
        <h3>게임</h3>
        <p>게임은 CCGG가 만든 프로그램이에요. 내기에 쓰는 게임은 <Link to="/guide/coffee-bet-fairness">자리마다 확률이 고른지</Link> 여러 번 돌려 확인해요.</p>
        <h3>AI 도구 사용</h3>
        <p>글의 초안을 쓰고 프로그램을 만들고 그림을 그릴 때 AI 도구의 도움을 받아요. 틀린 내용이 남아 있을 수 있으니, 발견하면 꼭 알려 주세요.</p>
        <h3>틀린 내용을 찾았다면</h3>
        <p><Link to="/inquiry">문의하기</Link>로 글 제목과 틀린 부분을 알려 주세요. 확인해서 맞으면 글을 고치고 날짜를 남겨요.</p>
      </div>

      <div className="about-section">
        <h2>광고에 대하여</h2>
        <p>CCGG는 무료로 운영하기 위해 글과 테스트 결과 화면에만 구글 광고를 넣으려고 해요. 문제를 푸는 동안이나 게임 화면에는 광고를 넣지 않아요. 광고는 테스트 결과나 글의 내용에 영향을 주지 않아요.</p>
      </div>

      <div className="about-section">
        <h2>바로 가기</h2>
        {TEST_GROUPS.map((g) => (
          <React.Fragment key={g.id}>
            <h3>{g.emoji} {g.label}</h3>
            <ul className="about-test-list">
              {TESTS.filter((t) => t.group === g.id).map((t) => <li key={t.path}><Link to={t.path}>{t.title}</Link>: {t.short}</li>)}
            </ul>
          </React.Fragment>
        ))}
        <h3>🎮 게임</h3>
        <ul className="about-test-list">
          {GAMES.map((g) => <li key={g.path}><Link to={g.path}>{g.title}</Link>: {g.short}</li>)}
        </ul>
        <h3>📖 읽을거리</h3>
        <ul className="about-test-list">
          <li><Link to="/guide">게임·테스트 가이드</Link>: 공략, 확률, 채점 방식</li>
          <li><Link to="/insight">심리 인사이트</Link>: 연구로 풀어 보는 일상 심리</li>
          <li><Link to="/blog">MBTI 이야기</Link>: 네 글자로 나누는 대화와 생활</li>
        </ul>
      </div>

      <div className="about-section about-legal">
        <p>테스트 결과는 참고용이며 전문적인 심리 진단을 대신하지 않아요. 개인정보를 어떻게 다루는지는 <Link to="/privacy">개인정보처리방침</Link>에 적혀 있어요.</p>
      </div>
    </div>
  );
}
