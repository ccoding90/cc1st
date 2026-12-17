// 📱 QR 진검승부 - 참가자(폰) 화면: 입장 → 대기실 → 미니게임 → 개인 결과
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import MiniPlay from './MiniPlay';
import { MINI_GAMES, MAX_PLAYERS, formatScore, detailScore } from './logic';
import { watchRoom, watchPlayers, watchPlayer, joinRoom, renamePlayer, reportLive, reportFinal, myPlayerId, NAME_MAX, loadNick, saveNick } from './net';
import {
  C, containerStyle, topBar, backLink, topTitle, heroCard, cardStyle, sectionTitle, primaryBtn, pillBtn, pillActive,
  inputStyle, errorBox, fullScreen,
} from './ui';

const startedKey = (code, round) => `qrduelStarted_${code}_${round}`;
const wasStarted = (code, round) => { try { return localStorage.getItem(startedKey(code, round)) === '1'; } catch (e) { return false; } };
const markStarted = (code, round) => { try { localStorage.setItem(startedKey(code, round), '1'); } catch (e) { /* ignore */ } };

export default function Player({ code }) {
  const me = myPlayerId(code);
  const [room, setRoom] = useState(undefined); // undefined: 불러오는 중, null: 없는 방
  const [players, setPlayers] = useState([]);
  const [error, setError] = useState('');
  const [name, setName] = useState(loadNick);
  const [renaming, setRenaming] = useState(false);
  const [joining, setJoining] = useState(false);

  useEffect(() => watchRoom(code, setRoom, (e) => setError(`실시간 연결 실패: ${e.code || e.message}`)), [code]);
  // 참가자 목록은 대기실·결과 화면에서만 구독 (게임 중엔 읽기 비용 절약)
  const needList = !room || room.status !== 'playing';
  useEffect(() => {
    if (!needList) return undefined;
    return watchPlayers(code, setPlayers, (e) => setError(`실시간 연결 실패: ${e.code || e.message}`));
  }, [code, needList]);

  // 내 참가자 문서 (호스트가 내보내면 null → 입장 화면으로)
  const [mine, setMine] = useState(undefined);
  useEffect(() => watchPlayer(code, me, setMine, () => setMine(null)), [code, me]);
  const joined = !!mine;

  const onLive = useCallback((live) => { reportLive(code, me, room?.round ?? 0, live).catch(() => {}); }, [code, me, room?.round]);
  const onFinal = useCallback((rec) => {
    reportFinal(code, me, room?.round ?? 0, rec).catch((e) => setError(`기록 전송 실패: ${e.code || e.message}`));
  }, [code, me, room?.round]);
  // 이 화면에서 시작한 판 (새로고침 전 기록과 구분)
  const startedHere = useRef(new Set());
  const onStart = useCallback(() => {
    startedHere.current.add(room?.round);
    markStarted(code, room?.round);
  }, [code, room?.round]);

  const join = async (n) => {
    const nm = n.trim().slice(0, NAME_MAX);
    if (!nm) return setError('이름을 입력해 주세요.');
    if (players.some((p) => p.id !== me && p.name === nm)) return setError(`'${nm}' 님은 이미 입장했어요. 다른 이름을 써 주세요.`);
    if (players.filter((p) => p.id !== me).length >= MAX_PLAYERS) return setError(`방이 꽉 찼어요 (최대 ${MAX_PLAYERS}명).`);
    setJoining(true);
    setError('');
    try {
      if (mine) await renamePlayer(code, me, nm);
      else await joinRoom(code, me, nm);
      saveNick(nm);
      setName(nm);
      setRenaming(false);
    } catch (e) {
      setError(`입장 실패: ${e.code || e.message}`);
    }
    setJoining(false);
  };

  const shell = (children) => (
    <div style={containerStyle}>
      <header style={topBar}>
        <Link to="/coffee-bet" style={backLink}>← 커피내기</Link>
        <h1 style={topTitle}>📱 QR 진검승부</h1>
        <span style={{ ...pillBtn, cursor: 'default' }}>🔑 {code}</span>
      </header>
      {error && <div style={errorBox}>⚠️ {error}</div>}
      {children}
    </div>
  );

  if (room === undefined || mine === undefined) return shell(<p style={{ color: C.soft }}>방에 연결하는 중… 📡</p>);
  if (room === null) {
    return shell(
      <div style={cardStyle}>
        <h3 style={sectionTitle}>😢 방을 찾을 수 없어요</h3>
        <p style={{ fontSize: 14, color: '#666', lineHeight: 1.6 }}>접속 코드 <b>{code}</b>를 다시 확인하거나 큰 화면의 QR코드를 다시 찍어 주세요.</p>
        <Link to="/coffee-bet/qr" style={{ ...primaryBtn, textDecoration: 'none', textAlign: 'center' }}>코드 다시 입력</Link>
      </div>,
    );
  }

  // 입장 전
  if (!joined) {
    const taken = new Set(players.filter((p) => p.id !== me).map((p) => p.name));
    const roster = (room.roster || []).filter((n) => n && !taken.has(n));
    return shell(
      <>
        <div style={heroCard}>
          <div style={{ fontSize: 44 }}>📲☕</div>
          <p style={{ margin: '8px 0 0', fontWeight: 800, color: C.mid }}>내 이름을 고르고 입장하세요!</p>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: C.soft }}>현재 {players.length}명 입장 · 앱 설치·로그인 필요 없어요</p>
        </div>
        <div style={cardStyle}>
          <h3 style={sectionTitle}>✏️ 내 닉네임</h3>
          <form onSubmit={(e) => { e.preventDefault(); join(name); }} style={{ display: 'flex', gap: 8 }}>
            <input value={name} maxLength={NAME_MAX} placeholder={`원하는 닉네임 (${NAME_MAX}자까지)`} autoFocus enterKeyHint="go"
              onChange={(e) => setName(e.target.value)} style={inputStyle} />
            <button type="submit" disabled={joining} className="qd-tap" style={{ ...pillBtn, ...pillActive, flexShrink: 0, padding: '0 18px' }}>입장</button>
          </form>
          <p style={{ margin: '8px 0 0', fontSize: 12, color: '#999' }}>큰 화면과 결과에 이 이름으로 나와요. 입장 후에도 바꿀 수 있어요.</p>
        </div>
        {roster.length > 0 && (
          <div style={cardStyle}>
            <h3 style={sectionTitle}>👥 또는 방장 명단에서 고르기</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {roster.map((n) => (
                <button key={n} className="qd-tap" disabled={joining} onClick={() => join(n)} style={{ ...pillBtn, fontSize: 15, padding: '10px 16px' }}>{n}</button>
              ))}
            </div>
          </div>
        )}
      </>,
    );
  }

  const myName = mine?.name || '나';
  const participant = (room.participants || []).some((p) => p.id === me);

  if (room.status === 'playing') {
    if (!participant) {
      return (
        <div style={fullScreen}>
          <div style={{ fontSize: 56 }}>⏳</div>
          <div style={{ fontSize: 22, fontWeight: 900, marginTop: 8 }}>이번 판이 진행 중이에요</div>
          <div style={{ fontSize: 15, color: C.soft, marginTop: 8 }}>다음 판부터 자동으로 참가해요</div>
        </div>
      );
    }
    // 시작 후 새로고침·재접속하면 다시 할 수 없음 (주작 방지)
    if (wasStarted(code, room.round) && !startedHere.current.has(room.round) && !(mine && mine.round === room.round && mine.done)) {
      return <MiniPlayForfeit />;
    }
    if (mine && mine.round === room.round && mine.done) return <MiniPlayWaiting />;
    return <MiniPlay key={room.round} game={room.game} seed={room.seed} onStart={onStart} onLive={onLive} onFinal={onFinal} />;
  }

  if (room.status === 'result' && room.result) {
    const { ranking, game } = room.result;
    const idx = ranking.findIndex((p) => p.id === me);
    const loser = ranking[ranking.length - 1];
    const amLoser = loser?.id === me;
    const mineRec = ranking[idx];
    return shell(
      <>
        {idx >= 0 ? (
          <div style={{ ...heroCard, background: amLoser ? 'linear-gradient(160deg, #ffcdd2, #ef9a9a)' : 'linear-gradient(160deg, #e8f5e9, #c8e6c9)', animation: 'qdPop 0.5s ease-out' }}>
            <div style={{ fontSize: 64 }}>{amLoser ? '☕' : '😎'}</div>
            <div style={{ fontSize: 24, fontWeight: 900, color: C.brown, wordBreak: 'keep-all' }}>
              {amLoser ? '축하합니다! 오늘의 커피 당첨!' : '생존 성공! 잘 마시겠습니다'}
            </div>
            <div style={{ marginTop: 8, fontWeight: 700, color: C.mid }}>
              {myName} · {idx + 1}위 / {ranking.length}명 · {formatScore(game, mineRec)}
            </div>
            {detailScore(game, mineRec) && <div style={{ fontSize: 13, color: C.soft, marginTop: 4 }}>{detailScore(game, mineRec)}</div>}
          </div>
        ) : (
          <div style={heroCard}><b>이번 판은 관전했어요 👀</b></div>
        )}
        <RankingList ranking={ranking} game={game} me={me} />
        <p style={{ color: C.soft, fontSize: 13 }}>호스트가 다시 시작하면 이 화면에서 바로 이어져요 🔁</p>
      </>,
    );
  }

  // 대기실
  return shell(
    <>
      <div style={{ ...heroCard, animation: 'qdFade 0.4s' }}>
        <div style={{ fontSize: 44, animation: 'qdPulse 1.6s infinite' }}>✅</div>
        <div style={{ fontSize: 20, fontWeight: 900, color: C.brown }}>{myName} 님 입장 완료!</div>
        <p style={{ margin: '6px 0 0', fontSize: 14, color: C.soft }}>큰 화면에서 시작하면 자동으로 게임이 시작돼요.<br />폰 화면을 켜 두세요 📱</p>
        {renaming ? (
          <form onSubmit={(e) => { e.preventDefault(); join(name); }} style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <input value={name} maxLength={NAME_MAX} autoFocus onChange={(e) => setName(e.target.value)} style={{ ...inputStyle, fontSize: 15, padding: 10 }} />
            <button type="submit" disabled={joining} style={{ ...pillBtn, ...pillActive, flexShrink: 0 }}>변경</button>
          </form>
        ) : (
          <button onClick={() => { setName(myName); setRenaming(true); }} style={{ ...pillBtn, marginTop: 12 }}>✏️ 닉네임 바꾸기</button>
        )}
      </div>
      <div style={cardStyle}>
        <h3 style={sectionTitle}>👥 대기실 ({players.length}명)</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {players.map((p) => (
            <span key={p.id} style={{ ...pillBtn, cursor: 'default', ...(p.id === me ? pillActive : {}) }}>{p.name}</span>
          ))}
        </div>
      </div>
      <div style={cardStyle}>
        <h3 style={sectionTitle}>🎮 이번 게임 후보</h3>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, color: '#555', lineHeight: 1.8 }}>
          {(room.choice === 'random' ? Object.keys(MINI_GAMES) : [room.choice]).map((id) => (
            <li key={id}>{MINI_GAMES[id].emoji} {MINI_GAMES[id].title}</li>
          ))}
        </ul>
        <p style={{ fontSize: 12, color: '#999', margin: '8px 0 0' }}>게임 도중 나가거나 새로고침하면 기록 없음(꼴찌) 처리돼요.</p>
      </div>
    </>,
  );
}

function MiniPlayWaiting() {
  return (
    <div style={fullScreen}>
      <div style={{ fontSize: 64 }}>📨</div>
      <div style={{ fontSize: 24, fontWeight: 900, marginTop: 8 }}>기록 전송 완료!</div>
      <div style={{ fontSize: 15, color: C.soft, marginTop: 8, animation: 'qdBlink 1.4s infinite' }}>결과 발표를 기다리는 중…</div>
    </div>
  );
}

function MiniPlayForfeit() {
  return (
    <div style={fullScreen}>
      <div style={{ fontSize: 64 }}>🚫</div>
      <div style={{ fontSize: 22, fontWeight: 900, marginTop: 8 }}>게임 도중 화면을 나갔어요</div>
      <div style={{ fontSize: 15, color: C.soft, marginTop: 8, wordBreak: 'keep-all' }}>주작 방지를 위해 이번 판은 기록 없음으로 처리돼요. 다음 판을 기다려 주세요!</div>
    </div>
  );
}

export function RankingList({ ranking, game, me, reveal = ranking.length }) {
  const n = ranking.length;
  const allShown = reveal >= n;
  return (
    <div style={cardStyle}>
      <h3 style={sectionTitle}>🏆 전체 순위</h3>
      <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 6 }}>
        {ranking.map((p, i) => {
          const hidden = i >= reveal;
          const last = i === n - 1 && allShown;
          return (
            <li key={p.id} style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 10,
              background: last && !hidden ? '#ffebee' : p.id === me ? '#fff8e1' : '#faf7f5',
              border: last && !hidden ? `2px solid ${C.red}` : `1px solid ${C.line}`, animation: hidden ? 'none' : 'qdFade 0.4s',
            }}>
              <b style={{ width: 28, color: C.soft }}>{i + 1}</b>
              <span style={{ flex: 1, fontWeight: 800, color: C.brown, textAlign: 'left' }}>{hidden ? '❓❓❓' : p.name}{last && !hidden ? ' ☕' : ''}</span>
              <span style={{ fontSize: 13, color: '#555', fontVariantNumeric: 'tabular-nums' }}>{hidden ? '❓' : formatScore(game, p)}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
