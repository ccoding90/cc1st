import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ShareButtons from './ShareButtons';
import { mountGame } from './stonemon2/mount.js';
import { NAMES } from './stonemon2/config.js';
import { newRun, newMon } from './stonemon2/sim.js';

// 🦕 스톤몬스터2 — 도트 횡스크롤 액션 어드벤처. 게임 본체는 stonemon2/ (캔버스 하나로 그림), 여기는 페이지 틀만 담당한다
const URL = 'https://cc1st.pages.dev/stone-monster-2';

const StoneMonster2Game = () => {
  const host = useRef(null);
  const [tall, setTall] = useState(() => window.innerHeight > window.innerWidth);

  useEffect(() => {
    const onShare = (text) => { navigator.clipboard?.writeText(`${text}\n나도 해보기 👉 ${URL}`).catch(() => {}); };
    const m = mountGame(host.current, { onShare });
    const q = /^#f(\d+)$/.exec(window.location.hash); // 시험 전용: 대결 바로 열기
    if (q) { const lv = +q[1], T = m.game.test; T.enter({ ...newRun(7), stage: [0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 6, 6][lv], wins: lv, team: [1, 4, 3].map(newMon) }); const w = setInterval(() => { if (T.mode === 'play') { clearInterval(w); T.fight(T.g.ents.find((e) => e.kind === 'trainer' && e.lv === lv)); T.cv.focus(); } }, 100); }
    const fit = () => setTall(window.innerHeight > window.innerWidth);
    window.addEventListener('resize', fit);
    return () => { window.removeEventListener('resize', fit); m.destroy(); };
  }, []);

  return (
    <div style={{ fontFamily: FONT }}>
      <div ref={host} style={tall ? tallBox : wideBox} />
      <div style={{ maxWidth: 420, margin: '18px auto 0' }}>
        <ShareButtons shareText="🦕 스톤몬스터2: 배틀로얄에서 마지막까지 살아남아 별하늘까지!" shareUrl={URL} testTitle="스톤몬스터2 - 스톤몬 타고 떠나는 도트 액션 모험" />
      </div>
      <section style={info}>
        <h1 style={{ fontSize: 20, margin: '0 0 8px' }}>🦕 스톤몬스터2</h1>
        <p style={{ margin: '0 0 10px' }}>{NAMES.hero}가 되어 {NAMES.village}에서 출발해 화염맵, 숲지대맵, 겨울맵, 사막맵, 기계도시맵, 별하늘맵까지 6탄을 지나는 도트 액션 모험이에요. 길에서 만난 스톤몬을 타고 고유 스킬로 바위와 용암, 모래폭풍과 레이저를 돌파하세요.</p>
        <p style={{ margin: '0 0 10px' }}>숲이 얼어붙고, 돌알로 돌아간 스톤몬들이 깨어나지 않아요. 숨은 기억 조각 12개를 모아 얼음왕과 스톤몬왕의 사연을 밝히고, 두 번의 선택으로 네 가지 결말을 만나 보세요.</p>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          <li><strong>휴대폰:</strong> 화면 아래 버튼으로 이동, 점프, 스킬, 탑승, 교체. 대결에서는 왼손으로 움직이고 오른손으로 공격</li>
          <li><strong>PC:</strong> 이동 A D 또는 ◀ ▶, 점프 Space, 탑승 E, 스킬 K 또는 Shift, 교체 Q, 전체화면 F. 대결에서는 방향키로 움직이고 공격 Space, 기술 K, 구르기 E</li>
          <li><strong>대결:</strong> 자유롭게 뛰어다니며 싸우는 배틀로얄과 일대일, 그리고 달리기와 장애물 피하기까지 15번. 이기면 상대 스톤몬을 잡아먹고 강해져요. 싸움에서 지면 {NAMES.village}부터, 달리기와 피하기는 하트 하나만 잃고 다시 도전!</li>
          <li><strong>맵 고르기:</strong> 한 번 가 본 맵은 처음 화면에서 바로 시작할 수 있어요</li>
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
