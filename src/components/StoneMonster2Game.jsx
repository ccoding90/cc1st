import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ShareButtons from './ShareButtons';
import { mountGame } from './stonemon2/mount.js';
import { NAMES } from './stonemon2/config.js';

// 🦕 스톤몬스터2 — 도트 횡스크롤 액션 어드벤처. 게임 본체는 stonemon2/ (캔버스 하나로 그림), 여기는 페이지 틀만 담당한다
const URL = 'https://cc1st.pages.dev/stone-monster-2';

const StoneMonster2Game = () => {
  const host = useRef(null);
  const [tall, setTall] = useState(() => window.innerHeight > window.innerWidth);

  useEffect(() => {
    const onShare = (text) => { navigator.clipboard?.writeText(`${text}\n나도 해보기 👉 ${URL}`).catch(() => {}); };
    const m = mountGame(host.current, { onShare });
    const fit = () => setTall(window.innerHeight > window.innerWidth);
    window.addEventListener('resize', fit);
    return () => { window.removeEventListener('resize', fit); m.destroy(); };
  }, []);

  return (
    <div style={{ fontFamily: FONT }}>
      <div ref={host} style={tall ? tallBox : wideBox} />
      <div style={{ maxWidth: 420, margin: '18px auto 0' }}>
        <ShareButtons shareText="🦕 스톤몬스터2: 스톤몬을 타고 화염맵 · 숲지대맵 · 겨울맵을 돌파하라!" shareUrl={URL} testTitle="스톤몬스터2 - 스톤몬 타고 떠나는 도트 액션 모험" />
      </div>
      <section style={info}>
        <h1 style={{ fontSize: 20, margin: '0 0 8px' }}>🦕 스톤몬스터2</h1>
        <p style={{ margin: '0 0 10px' }}>{NAMES.hero}가 되어 {NAMES.village}에서 출발해 화염맵, 숲지대맵, 겨울맵을 지나는 도트 액션 모험이에요. 길에서 만난 스톤몬을 타고 고유 스킬로 바위와 용암, 가시 굴을 돌파하세요.</p>
        <p style={{ margin: '0 0 10px' }}>숲이 얼어붙고, 돌알로 돌아간 스톤몬들이 깨어나지 않아요. 숨은 기억 조각 6개를 모아 얼음왕의 사연을 밝히고, 마지막 선택으로 두 가지 결말을 만나 보세요.</p>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li><strong>휴대폰:</strong> 화면 아래 버튼으로 이동, 점프, 스킬, 탑승, 교체</li>
          <li><strong>PC:</strong> 이동 A D 또는 ◀ ▶, 점프 Space, 탑승 E, 스킬 K 또는 Shift, 교체 Q, 전체화면 F</li>
          <li><strong>대결:</strong> 조련사를 이기면 상대 스톤몬을 잡아먹고 강해져요. 지면 {NAMES.village}부터 다시 시작!</li>
          <li><strong>저장:</strong> 깃발에 닿을 때마다 이 기기에 저장되고, 하트가 다 닳으면 마지막 깃발에서 다시 해요</li>
        </ul>
        <p style={{ margin: '12px 0 0' }}><Link to="/stone-monster" style={{ color: '#c62828', fontWeight: 700 }}>🦖 1편 스톤몬스터 하러 가기</Link></p>
      </section>
    </div>
  );
};

const FONT = "'Noto Sans KR', sans-serif";
// 본문 폭(600px)보다 넓게: 화면 가운데를 기준으로 좌우로 펼친다
const half = 'min(50vw - 10px, 590px, (100dvh - 150px) * 8 / 9)';
const frame = { background: '#1e1426', border: '4px solid #1e1426', borderRadius: 6, overflow: 'hidden', boxSizing: 'border-box' };
const wideBox = { ...frame, width: `calc(2 * ${half})`, marginLeft: `calc(50% - ${half})`, aspectRatio: '16 / 9', minHeight: 240 };
const tallBox = { ...frame, width: '100%', height: 'min(72dvh, 660px)' };
const info = { maxWidth: 760, margin: '20px auto 0', padding: 16, background: '#fbf7ee', border: '2px solid #2a1e2e', fontSize: 14, lineHeight: 1.7 };

export default StoneMonster2Game;
