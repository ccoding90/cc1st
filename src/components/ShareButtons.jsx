import React, { useState } from 'react';

const KAKAO_KEY = import.meta.env.VITE_KAKAO_JS_KEY;

function initKakao() {
  if (!window.Kakao) return false;
  if (!KAKAO_KEY) return false;
  if (!window.Kakao.isInitialized()) {
    window.Kakao.init(KAKAO_KEY);
  }
  return true;
}

export default function ShareButtons({ shareText, shareUrl, testTitle }) {
  const [copied, setCopied] = useState(false);

  const url = shareUrl || window.location.href;

  const handleKakao = () => {
    if (!initKakao()) {
      handleCopy();
      return;
    }
    window.Kakao.Share.sendDefault({
      objectType: 'feed',
      content: {
        title: testTitle || 'CCGG 심리 테스트',
        description: shareText || '나의 심리 테스트 결과를 확인해보세요!',
        imageUrl: 'https://cc1st.pages.dev/og-image.png',
        link: { mobileWebUrl: url, webUrl: url },
      },
      buttons: [
        { title: '나도 해보기 →', link: { mobileWebUrl: url, webUrl: url } },
      ],
    });
  };

  const handleCopy = async () => {
    const text = shareText ? `${shareText}\n테스트 하러 가기 👉 ${url}` : url;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt('아래 링크를 복사해서 친구에게 공유해보세요!', text);
    }
  };

  const handleTwitter = () => {
    const tweetText = shareText ? `${shareText} #CCGG #심리테스트` : `${testTitle || '심리테스트'} 결과 #CCGG #심리테스트`;
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(url)}`;
    window.open(twitterUrl, '_blank', 'noopener,noreferrer,width=550,height=450');
  };

  return (
    <div className="share-row">
      <button className="share-btn-kakao" onClick={handleKakao}>
        <span className="share-icon">
          <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M9 1.5C4.858 1.5 1.5 4.26 1.5 7.65c0 2.187 1.393 4.112 3.497 5.27l-.668 2.48 2.893-1.916A9.2 9.2 0 0 0 9 13.8c4.142 0 7.5-2.76 7.5-6.15S13.142 1.5 9 1.5Z" fill="#3C1E1E"/>
          </svg>
        </span>
        카카오톡 공유
      </button>
      <button className="share-btn-twitter" onClick={handleTwitter} title="X(트위터)에 공유">
        <span className="share-icon">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
          </svg>
        </span>
        X 공유
      </button>
      <button className={`share-btn-copy ${copied ? 'copied' : ''}`} onClick={handleCopy}>
        {copied ? '✅ 복사됨!' : '🔗 링크 복사'}
      </button>
    </div>
  );
}
