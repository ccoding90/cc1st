import React, { useEffect } from 'react';

export default function PrivacyPolicy() {
  useEffect(() => {
    document.title = 'CCGG 개인정보처리방침';
  }, []);

  return (
    <div className="privacy-wrapper animate-in">
      <h1 className="privacy-title">개인정보처리방침</h1>
      <p className="privacy-date">최종 업데이트: 2026년 12월 24일</p>

      <div className="privacy-section">
        <h2>1. 수집하는 정보와 목적</h2>
        <p>CCGG(이하 "사이트")는 회원가입 없이 이용할 수 있으며, 아래 기능을 쓸 때 직접 입력한 정보만 저장합니다.</p>
        <ul>
          <li><strong>제휴 문의:</strong> 이메일 주소, 문의 내용 — 문의 응대 및 답변 (처리 완료 후 6개월 보관)</li>
          <li><strong>게시판·웹소설:</strong> 작성자명(선택), 작성한 글 — 게시물 표시</li>
          <li><strong>게임 랭킹:</strong> 닉네임, 점수 — 순위표 표시</li>
          <li><strong>스톤몬스터:</strong> 게임 내 이름, 진행 기록 — 이어하기 코드와 다른 이용자와의 대전</li>
          <li><strong>QR 진검승부:</strong> 닉네임, 게임 결과 — 실시간 대전 진행</li>
        </ul>
        <p>심리 테스트의 답변과 결과는 이용자의 브라우저에서만 처리되며 서버에 저장되지 않습니다.</p>
        <p>닉네임과 게시물에는 실명·연락처 등 개인을 알아볼 수 있는 정보를 적지 말아 주세요.</p>
      </div>

      <div className="privacy-section">
        <h2>2. 쿠키 및 브라우저 저장소</h2>
        <ul>
          <li><strong>광고 쿠키:</strong> Google과 광고 파트너가 광고를 게재하기 위해 사용합니다. 자세한 내용은 아래 3번을 확인해 주세요.</li>
          <li><strong>브라우저 저장소(localStorage):</strong> 게임 저장 데이터, 참가자 이름, 음소거 설정, 좋아요 표시를 이용자의 기기에 저장합니다. 브라우저의 사이트 데이터를 지우면 삭제됩니다.</li>
        </ul>
      </div>

      <div className="privacy-section">
        <h2>3. 광고 (Google AdSense)</h2>
        <p>본 사이트는 Google AdSense를 통해 광고를 게재합니다.</p>
        <ul>
          <li>Google을 포함한 제3자 광고 사업자는 쿠키를 사용하여 이용자가 본 사이트나 다른 웹사이트를 방문한 기록을 바탕으로 광고를 게재합니다.</li>
          <li>Google은 광고 쿠키를 사용하여 Google과 파트너가 본 사이트 및 인터넷의 다른 사이트 방문 기록을 바탕으로 이용자에게 광고를 게재할 수 있습니다.</li>
          <li>
            이용자는 <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google 광고 설정</a>에서 맞춤형 광고를 끌 수 있습니다.
            다른 광고 사업자의 맞춤형 광고 쿠키는 <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">www.aboutads.info/choices</a>에서 거부할 수 있습니다.
          </li>
        </ul>
        <p>
          Google이 정보를 사용하는 방식은{' '}
          <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">Google 파트너 사이트 정책</a>과{' '}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google 개인정보처리방침</a>에서 확인할 수 있습니다.
        </p>
      </div>

      <div className="privacy-section">
        <h2>4. 이용하는 외부 서비스</h2>
        <p>사이트 운영을 위해 다음 서비스를 이용하며, 이 과정에서 접속 정보(IP 주소, 브라우저 종류 등)가 각 서비스에 전달될 수 있습니다.</p>
        <ul>
          <li><strong>Cloudflare:</strong> 사이트 호스팅</li>
          <li><strong>Google Firebase:</strong> 게시판·웹소설·게임 데이터 저장</li>
          <li><strong>Formspree:</strong> 제휴 문의 접수</li>
          <li><strong>Kakao:</strong> 카카오톡 공유</li>
          <li><strong>Google Fonts, Unsplash:</strong> 글꼴과 이미지 표시</li>
        </ul>
      </div>

      <div className="privacy-section">
        <h2>5. 외부 링크</h2>
        <p>
          본 사이트는 외부 웹사이트로 연결되는 링크를 포함할 수 있습니다.
          외부 사이트의 개인정보 처리방침에 대해서는 책임지지 않습니다.
        </p>
      </div>

      <div className="privacy-section">
        <h2>6. 게시판 이용</h2>
        <p>
          게시물 삭제를 원하시면 제휴 문의 페이지로 요청해 주세요. 관리자가 확인 후 삭제합니다.
          타인의 명예를 훼손하거나 개인정보를 포함하는 게시물은 사전 통보 없이 삭제될 수 있습니다.
        </p>
      </div>

      <div className="privacy-section">
        <h2>7. 개인정보 문의</h2>
        <p>
          개인정보와 관련한 문의사항은 제휴 문의 페이지를 통해 연락 주시기 바랍니다.
        </p>
      </div>

      <div className="privacy-section">
        <h2>8. 방침 변경</h2>
        <p>
          본 개인정보처리방침은 법령 및 서비스 변경에 따라 업데이트될 수 있습니다.
          변경 사항은 본 페이지에 공지됩니다.
        </p>
      </div>
    </div>
  );
}
