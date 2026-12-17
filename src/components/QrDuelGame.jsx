// 📱 주작 불가! QR 진검승부 (/coffee-bet/qr)
// ?host=코드 → 호스트(PC·모니터) 화면, ?room=코드 → 참가자(폰) 화면, 없으면 방 만들기·코드 입력
import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Host from './qrduel/Host';
import Player from './qrduel/Player';
import { createRoom, normalizeCode } from './qrduel/net';
import { MINI_GAMES, MIN_PLAYERS, MAX_PLAYERS } from './qrduel/logic';
import {
  C, keyframes, containerStyle, topBar, backLink, topTitle, heroCard, cardStyle, sectionTitle, chipRow, infoChip,
  primaryBtn, pillBtn, pillActive, inputStyle, errorBox,
} from './qrduel/ui';

export default function QrDuelGame() {
  const [params, setParams] = useSearchParams();
  const host = normalizeCode(params.get('host'));
  const room = normalizeCode(params.get('room'));

  let body;
  if (host.length === 4) body = <Host key={host} code={host} onNotHost={() => setParams({ room: host }, { replace: true })} />;
  else if (room.length === 4) body = <Player key={room} code={room} />;
  else body = <Landing onHost={(code) => setParams({ host: code }, { replace: true })} onJoin={(code) => setParams({ room: code })} />;
  return <><style>{keyframes}</style>{body}</>;
}

function Landing({ onHost, onJoin }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const create = async () => {
    setBusy(true);
    setError('');
    try {
      // 커피내기 명단을 직접 저장해 둔 경우에만 '빠른 선택'으로 보여줌 (기본 예시 이름은 제외)
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem('coffeeBetPlayers')); } catch (err) { saved = null; }
      const names = Array.isArray(saved) ? saved.map((n) => String(n).trim()).filter(Boolean).slice(0, 10) : [];
      onHost(await createRoom(names));
    } catch (e) {
      setError(`방 만들기 실패: ${e.code || e.message}`);
      setBusy(false);
    }
  };

  return (
    <div style={containerStyle}>
      <header style={topBar}>
        <Link to="/coffee-bet" style={backLink}>← 게임 목록</Link>
        <h1 style={topTitle}>📱 주작 불가! QR 진검승부</h1>
      </header>
      <div style={heroCard}>
        <div style={{ fontSize: 44, lineHeight: 1 }} aria-hidden="true">📱☕</div>
        <p style={{ margin: '10px 0 6px', color: C.mid, fontWeight: 700, wordBreak: 'keep-all', lineHeight: 1.5 }}>
          QR코드로 각자 폰에서 접속! 10종 랜덤 미니게임으로 실력 승부, 꼴찌가 커피
        </p>
        <div style={chipRow}>
          <span style={infoChip}>👥 {MIN_PLAYERS}~{MAX_PLAYERS}명</span>
          <span style={infoChip}>⏱️ 30초 진검승부</span>
          <span style={infoChip}>📲 QR 모바일 연동</span>
        </div>
      </div>
      {error && <div style={errorBox}>⚠️ {error}</div>}

      <div style={cardStyle}>
        <h3 style={sectionTitle}>📺 방 만들기 (PC·공용 모니터)</h3>
        <p style={{ margin: '0 0 12px', fontSize: 14, color: '#555', lineHeight: 1.6, wordBreak: 'keep-all' }}>
          큰 화면에 QR코드를 띄우면 참가자들이 각자 폰으로 찍고 들어와요. 이 화면이 실시간 전광판이 됩니다.
        </p>
        <button onClick={create} disabled={busy} style={primaryBtn}>{busy ? '방 만드는 중…' : '📺 새 방 만들기'}</button>
      </div>

      <div style={cardStyle}>
        <h3 style={sectionTitle}>📲 접속 코드로 입장 (참가자)</h3>
        <form onSubmit={(e) => { e.preventDefault(); if (normalizeCode(code).length === 4) onJoin(normalizeCode(code)); }} style={{ display: 'flex', gap: 8 }}>
          <input value={code} onChange={(e) => setCode(normalizeCode(e.target.value))} placeholder="ABCD" maxLength={4}
            autoCapitalize="characters" style={{ ...inputStyle, letterSpacing: 6, fontWeight: 900, textAlign: 'center', fontSize: 22 }} />
          <button type="submit" disabled={normalizeCode(code).length !== 4} style={{ ...pillBtn, ...pillActive, flexShrink: 0, padding: '0 18px' }}>입장</button>
        </form>
      </div>

      <div style={cardStyle}>
        <h3 style={sectionTitle}>🎮 미니게임 {Object.keys(MINI_GAMES).length}종 (30초 내외)</h3>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: '#555', lineHeight: 1.7 }}>
          {Object.values(MINI_GAMES).map((g) => <li key={g.title}><b>{g.emoji} {g.title}</b> · {g.rules[g.rules.length - 1]}</li>)}
        </ul>
      </div>
    </div>
  );
}
