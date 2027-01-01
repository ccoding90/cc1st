import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function AboutPage() {
  useEffect(() => {
    document.title = 'CCGG 소개 - 무료 심리 테스트 & 성격 유형 검사';
  }, []);

  return (
    <div className="about-wrapper animate-in">
      <div className="about-hero">
        <div className="about-logo">CCGG</div>
        <h1 className="about-title">심리 테스트로 나를 더 잘 알아보세요</h1>
        <p className="about-subtitle">
          CCGG는 누구나 무료로 즐길 수 있는 다양한 심리 테스트와 성격 유형 검사를 제공하는 플랫폼입니다.
        </p>
      </div>

      <div className="about-section">
        <h2>🎯 CCGG가 하는 일</h2>
        <p>
          저희는 심리학 기반의 테스트를 쉽고 재미있게 제공합니다. MBTI, 러브 랭귀지, 색깔 심리 테스트 등
          다양한 유형의 테스트를 통해 자신과 주변 사람들을 더 깊이 이해할 수 있도록 돕습니다.
        </p>
        <p>
          매월 1일, 최신 트렌드를 반영한 새로운 인기 테스트를 업데이트하여 항상 신선한 콘텐츠를 제공합니다.
        </p>
      </div>

      <div className="about-features">
        <div className="feature-card">
          <div className="feature-icon">🔮</div>
          <h3>다양한 테스트</h3>
          <p>MBTI부터 러브 랭귀지, 색깔 심리까지 다양한 성격 & 심리 테스트</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">📅</div>
          <h3>매월 업데이트</h3>
          <p>매월 1일 최신 트렌드 기반의 새로운 테스트가 추가됩니다</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">🆓</div>
          <h3>완전 무료</h3>
          <p>모든 테스트는 회원가입 없이 완전 무료로 이용 가능합니다</p>
        </div>
        <div className="feature-card">
          <div className="feature-icon">📱</div>
          <h3>모바일 최적화</h3>
          <p>PC와 스마트폰 모두 편리하게 이용할 수 있는 반응형 디자인</p>
        </div>
      </div>

      <div className="about-section">
        <h2>🧠 심리 테스트</h2>
        <ul className="about-test-list">
          <li><Link to="/mbti">MBTI 성격 유형 테스트</Link> — 20문항으로 16가지 성격 유형과 2027년 한 줄 처방까지</li>
          <li><Link to="/love-language">러브 랭귀지 테스트</Link> — 5가지 사랑의 언어로 내가 사랑받는 방식 알아보기</li>
          <li><Link to="/color-test">색깔 심리 테스트</Link> — 내 성격을 색깔로 표현한다면?</li>
          <li><Link to="/mental-age">심리 나이 테스트</Link> — 당신의 마음 나이는 몇 살일까요?</li>
          <li><Link to="/kpop-fan">K-POP 팬 유형 테스트</Link> — 나는 어떤 스타일의 팬일까요?</li>
          <li><Link to="/stress-type">스트레스 대처 유형 테스트</Link> — 폭발형? 잠수형? 먹방형?</li>
          <li><Link to="/trend-2027">트렌드 코리아 2027 유형 테스트</Link> — 라이프 ROI·해봄경제·안목자본·휴먼엣지 유형</li>
          <li><Link to="/boredom-test">가을 권태 지수 테스트</Link> — 나의 권태 레벨 0~20점 진단</li>
          <li><Link to="/dating-style">연애 리얼리티 유형 테스트</Link> — 로맨티스트·전략가·직진형·관찰형</li>
          <li><Link to="/celebrity">연예인 이상형 테스트</Link> — 나와 찰떡인 연예인 이상형</li>
          <li><Link to="/travel-style">여행 유형 테스트</Link> — 탐험형·힐링형·문화형·미식형</li>
          <li><Link to="/emotion-type">감정 루틴 유형 테스트</Link> — 나의 감정 관리 패턴 진단</li>
          <li><Link to="/investment-type">주식 투자 유형 테스트</Link> — 성장주·가치투자·ETF·트렌드형</li>
          <li><Link to="/gatsaeng-test">갓생 레벨 테스트</Link> — MZ 최고 트렌드 갓생 지수 체크</li>
        </ul>
      </div>

      <div className="about-section">
        <h2>🎮 미니게임</h2>
        <ul className="about-test-list">
          <li><Link to="/coffee-bet">점심 커피내기 게임</Link> — 사다리·시한폭탄·낚시왕·QR 진검승부 등 8종</li>
          <li><Link to="/stone-monster-2">스톤몬스터2</Link> — 150종 도트 몬스터와 함께하는 도트 액션 모험</li>
          <li><Link to="/game-hub">게임 센터</Link> — 쓰리조 챌린지·골키퍼 챌린지 등 전체 게임 목록</li>
        </ul>
      </div>

      <div className="about-section">
        <h2>✍️ 블로그 & 인사이트</h2>
        <ul className="about-test-list">
          <li><Link to="/blog">MBTI 블로그</Link> — MBTI 유형별 연애·직장·명절 생존법 등 실용 아티클</li>
          <li><Link to="/insight">심리 인사이트</Link> — 러브 랭귀지·새해 결심 심리학·트렌드 심층 분석</li>
        </ul>
      </div>

      <div className="about-section">
        <h2>📞 문의 & 제휴</h2>
        <p>
          광고 제휴나 콘텐츠 관련 문의는{' '}
          <Link to="/inquiry">제휴 문의 페이지</Link>를 통해 연락해 주세요.
          담당자가 영업일 기준 24시간 내에 답변드립니다.
        </p>
      </div>

      <div className="about-section about-legal">
        <p>
          본 사이트의 테스트 결과는 참고용이며, 전문적인 심리 진단을 대체하지 않습니다.
          개인정보 처리에 관한 사항은{' '}
          <Link to="/privacy">개인정보처리방침</Link>을 확인해 주세요.
        </p>
      </div>
    </div>
  );
}
