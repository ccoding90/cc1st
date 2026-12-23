import React, { useEffect, useRef } from 'react';
import { AD_CLIENT, AD_SLOTS } from '../data/adConfig';

// 애드센스 광고 한 자리. 위치 이름(place)은 src/data/adConfig.js의 AD_SLOTS 키
// 화면을 이동해도 새로고침이 없는 사이트라, 자리가 새로 그려질 때마다 광고를 한 번 요청한다
export default function AdSlot({ place }) {
  const slot = AD_SLOTS[place];
  const insRef = useRef(null);

  useEffect(() => {
    const ins = insRef.current;
    if (!slot || !ins || ins.dataset.requested) return;
    ins.dataset.requested = '1'; // 같은 자리에 두 번 요청하면 애드센스가 오류를 낸다
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {
      console.warn('[AdSlot]', e);
    }
  }, [slot]);

  if (!slot) return null;

  return (
    <aside className="ad-slot" aria-label="광고">
      <span className="ad-slot-label">광고</span>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={AD_CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
