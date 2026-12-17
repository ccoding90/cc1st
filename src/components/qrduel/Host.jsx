// 📱 QR 진검승부 - 호스트(PC·공용 모니터) 화면: QR 대기실 → 룰렛 → 실시간 중계 → 결과 발표
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  MINI_GAMES, MINI_IDS, MIN_PLAYERS, MAX_PLAYERS, INTRO_MS, COUNTDOWN_MS, PLAY_MS, HOST_DEADLINE_MS,
  newSeed, pickMini, rankPlayers, formatScore, detailScore,
} from './logic';
import { isRoomHost, watchRoom, watchPlayers, updateRoom, removePlayer, joinRoom, reportLive, reportFinal, myPlayerId, NAME_MAX, loadNick, saveNick } from './net';
import MiniPlay from './MiniPlay';
import { RankingList } from './Player';
import {
  C, containerStyle, topBar, backLink, topTitle, heroCard, cardStyle, sectionTitle, chipRow, infoChip, primaryBtn,
  secondaryBtn, pillBtn, pillActive, errorBox, inputStyle, useElapsed,
} from './ui';

const CHOICES = [
  { value: 'random', label: '🎲 완전 랜덤 (추천)' },
  ...MINI_IDS.map((id) => ({ value: id, label: `${MINI_GAMES[id].emoji} ${MINI_GAMES[id].title}` })),
];
const RUNNERS = ['🏃', '🏃‍♀️', '🧑‍🦽', '🐢', '🐇', '🦖', '🐕', '🐈', '🚴', '🛼'];
const PLAY_END = INTRO_MS + COUNTDOWN_MS + PLAY_MS;

export default function Host({ code, onNotHost }) {
  const [room, setRoom] = useState(undefined);
  const [players, setPlayers] = useState([]);
  const [error, setError] = useState('');
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const finalized = useRef(-1);
  // 방장도 같은 기기에서 참가할 수 있음 (참가자와 같은 방식으로 자기 기록만 전송)
  const me = myPlayerId(code);
  const [hostName, setHostName] = useState(loadNick);
  const [myDoneRound, setMyDoneRound] = useState(-1);
  const joinUrl = `${window.location.origin}/coffee-bet/qr?room=${code}`;

  useEffect(() => watchRoom(code, setRoom, (e) => setError(`실시간 연결 실패: ${e.code || e.message}`)), [code]);
  useEffect(() => watchPlayers(code, setPlayers, (e) => setError(`실시간 연결 실패: ${e.code || e.message}`)), [code]);
  useEffect(() => {
    QRCode.toDataURL(joinUrl, { width: 640, margin: 1, color: { dark: '#3e2723', light: '#ffffff' } }).then(setQr).catch(() => setQr(''));
  }, [joinUrl]);

  const playing = room?.status === 'playing';
  const e = useElapsed(playing ? room.startedAtMs : null, playing);

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try { await fn(); } catch (err) { setError(`저장 실패: ${err.code || err.message}`); }
    setBusy(false);
  };

  const start = (choice) => run(() => {
    const list = players.slice(0, MAX_PLAYERS);
    return updateRoom(code, {
      status: 'playing',
      game: pickMini(choice, room.game),
      round: (room.round || 0) + 1,
      seed: newSeed(),
      participants: list.map((p) => ({ id: p.id, name: p.name })),
      result: null,
      startedAtMs: Date.now(),
    });
  });

  // 전원 기록 도착 또는 제한 시간 초과 → 결과 확정 (호스트가 한 번만 계산해서 저장)
  const records = playing ? room.participants.map((pt) => {
    const doc = players.find((p) => p.id === pt.id);
    const fresh = doc && doc.round === room.round;
    return {
      id: pt.id,
      name: pt.name,
      done: !!(fresh && doc.done),
      live: fresh ? doc.live || 0 : 0,
      score: fresh && doc.done ? doc.score : 0,
      miss: fresh ? doc.miss || 0 : 0,
      times: fresh ? doc.times || [] : [],
      left: !doc,
    };
  }) : [];
  const allDone = playing && records.length > 0 && records.every((r) => r.done);

  const finalize = () => {
    if (!playing || finalized.current === room.round || !isRoomHost(code, room)) return;
    finalized.current = room.round;
    const ranking = rankPlayers(room.game, records, room.seed).map(({ id, name, done, score, miss, times }) => ({
      id, name, done, score, miss, times,
    }));
    run(() => updateRoom(code, { status: 'result', result: { game: room.game, round: room.round, ranking } }));
  };

  useEffect(() => {
    if (playing && (allDone || e >= HOST_DEADLINE_MS)) finalize();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, allDone, e >= HOST_DEADLINE_MS]);

  const joinAsHost = () => {
    const nm = hostName.trim().slice(0, NAME_MAX);
    if (!nm) return setError('방장 닉네임을 입력해 주세요.');
    if (players.some((p) => p.name === nm)) return setError(`'${nm}' 님은 이미 입장했어요. 다른 이름을 써 주세요.`);
    if (players.length >= MAX_PLAYERS) return setError(`방이 꽉 찼어요 (최대 ${MAX_PLAYERS}명).`);
    saveNick(nm);
    return run(() => joinRoom(code, me, nm));
  };

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(joinUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch (err) { /* ignore */ }
  };

  const header = (
    <header style={topBar}>
      <Link to="/coffee-bet" style={backLink}>← 게임 목록</Link>
      <h1 style={topTitle}>📱 주작 불가! QR 진검승부</h1>
      <span style={{ ...pillBtn, cursor: 'default' }}>🔑 {code}</span>
    </header>
  );

  if (room === undefined) return <div style={containerStyle}>{header}<p style={{ color: C.soft }}>방을 여는 중… 📡</p>{error && <div style={errorBox}>⚠️ {error}</div>}</div>;
  // 방장 기기가 아니면(방장 주소를 공유받은 경우 등) 참가자 화면으로 전환
  if (room && !isRoomHost(code, room)) {
    setTimeout(() => onNotHost?.(), 0);
    return <div style={containerStyle}>{header}<p style={{ color: C.soft }}>참가자 화면으로 이동하는 중… 📲</p></div>;
  }
  if (room === null) {
    return (
      <div style={containerStyle}>
        {header}
        <div style={cardStyle}>
          <h3 style={sectionTitle}>😢 방이 없어요</h3>
          <Link to="/coffee-bet/qr" style={{ ...primaryBtn, textDecoration: 'none', textAlign: 'center' }}>새 방 만들기</Link>
        </div>
      </div>
    );
  }

  const waiting = playing ? players.filter((p) => !room.participants.some((pt) => pt.id === p.id)) : [];

  // ── 진행 중: 룰렛 → 카운트다운 → 실시간 중계
  const iPlay = playing && room.participants.some((pt) => pt.id === me) && myDoneRound !== room.round && players.some((p) => p.id === me);
  if (iPlay) {
    return (
      <MiniPlay key={room.round} game={room.game} seed={room.seed}
        onLive={(live) => reportLive(code, me, room.round, live).catch(() => {})}
        onFinal={(rec) => reportFinal(code, me, room.round, rec).catch((err) => setError(`기록 전송 실패: ${err.code || err.message}`))}
        onDone={() => setTimeout(() => setMyDoneRound(room.round), 1200)} />
    );
  }
  if (playing) {
    const g = MINI_GAMES[room.game];
    return (
      <div style={containerStyle}>
        {header}
        {error && <div style={errorBox}>⚠️ {error}</div>}
        {e < INTRO_MS ? (
          <Roulette game={room.game} e={e} />
        ) : e < INTRO_MS + COUNTDOWN_MS ? (
          <div style={{ ...heroCard, maxWidth: 720 }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: C.brown }}>{g.emoji} {g.title}</div>
            <div key={Math.ceil((INTRO_MS + COUNTDOWN_MS - e) / 1000)} style={{ fontSize: 160, fontWeight: 900, color: C.red, animation: 'qdPop 0.5s ease-out' }}>
              {Math.ceil((INTRO_MS + COUNTDOWN_MS - e) / 1000)}
            </div>
            <div style={{ color: C.soft, fontWeight: 700 }}>폰을 보세요! 📱</div>
          </div>
        ) : (
          <>
            <div style={{ ...heroCard, maxWidth: 720, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <b style={{ fontSize: 18, color: C.brown, textAlign: 'left' }}>{g.emoji} {g.title} <span style={{ fontSize: 13, color: C.soft }}>· {g.tag}</span></b>
              <b style={{ fontSize: 26, color: e < PLAY_END - 5000 ? C.brown : C.red, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                {e < PLAY_END ? `⏱ ${Math.ceil((PLAY_END - e) / 1000)}초` : '⌛ 집계 중'}
              </b>
            </div>
            <LiveBoard game={room.game} records={records} />
            <p style={{ color: C.soft, fontSize: 13 }}>
              기록 도착 {records.filter((r) => r.done).length} / {records.length}명
              {e > PLAY_END + 2000 && !allDone && ' · 아직 안 끝난 폰을 기다리는 중'}
            </p>
            {e > PLAY_END + 2000 && !allDone && (
              <button onClick={finalize} disabled={busy} style={{ ...secondaryBtn, maxWidth: 320 }}>⏭ 지금 결과 확정 (미도착은 기록 없음)</button>
            )}
          </>
        )}
        {waiting.length > 0 && <p style={{ color: '#999', fontSize: 12 }}>⏳ 다음 판 대기: {waiting.map((p) => p.name).join(', ')}</p>}
      </div>
    );
  }

  // ── 결과 발표
  if (room.status === 'result' && room.result) {
    return <ResultView key={room.result.round} header={header} error={error} result={room.result} busy={busy}
      onRematch={() => start('random')} onSame={() => start(room.result.game)}
      onLobby={() => run(() => updateRoom(code, { status: 'lobby', result: null }))} />;
  }

  // ── 대기실
  const canStart = players.length >= MIN_PLAYERS && !busy;
  return (
    <div style={containerStyle}>
      <style>{wideCss}</style>
      {header}
      {error && <div style={errorBox}>⚠️ {error}</div>}
      <div style={{ ...heroCard, maxWidth: 880 }}>
        <p style={{ margin: 0, color: C.mid, fontWeight: 700, wordBreak: 'keep-all', lineHeight: 1.5 }}>
          QR코드로 각자 폰에서 접속! 10종 랜덤 미니게임으로 실력 승부, 꼴찌가 커피
        </p>
        <div style={chipRow}>
          <span style={infoChip}>👥 {MIN_PLAYERS}~{MAX_PLAYERS}명</span>
          <span style={infoChip}>⏱️ 30초 진검승부</span>
          <span style={infoChip}>📲 QR 모바일 연동</span>
        </div>
      </div>

      <div className="qd-host-grid">
        <div style={{ ...cardStyle, textAlign: 'center', margin: 0, maxWidth: 'none' }}>
          <h3 style={sectionTitle}>📲 폰 카메라로 QR을 찍어 입장하세요</h3>
          {qr ? <img src={qr} alt={`접속 QR코드 (코드 ${code})`} style={{ width: '100%', maxWidth: 320, aspectRatio: '1', imageRendering: 'pixelated' }} /> : <div style={{ height: 280 }} />}
          <div style={{ fontSize: 15, color: C.soft, fontWeight: 700, marginTop: 6 }}>접속 코드</div>
          <div style={{ fontSize: 46, fontWeight: 900, letterSpacing: 10, color: C.brown }}>{code}</div>
          <div style={{ fontSize: 12, color: '#999', wordBreak: 'break-all', margin: '4px 0 10px' }}>{joinUrl}</div>
          <button onClick={copyLink} style={{ ...pillBtn, ...(copied ? pillActive : {}) }}>{copied ? '✅ 복사됨' : '🔗 링크 복사'}</button>
        </div>

        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <div style={{ ...cardStyle, margin: 0, maxWidth: 'none' }}>
            <h3 style={sectionTitle}>👥 입장한 참가자 ({players.length}/{MAX_PLAYERS})</h3>
            {players.length === 0 ? (
              <p style={{ margin: 0, color: '#999', fontSize: 14, animation: 'qdBlink 1.6s infinite' }}>QR을 찍으면 여기에 이름이 쏙쏙 들어와요…</p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {players.map((p, i) => (
                  <span key={p.id} style={{ ...badge, animation: 'qdPop 0.45s ease-out' }}>
                    {RUNNERS[i % RUNNERS.length]} {p.name}{p.id === me ? ' 👑' : ''}
                    <button onClick={() => removePlayer(code, p.id)} style={kickBtn} aria-label={`${p.name} 내보내기`}>✕</button>
                  </span>
                ))}
              </div>
            )}
            {!players.some((p) => p.id === me) && (
              <form onSubmit={(ev) => { ev.preventDefault(); joinAsHost(); }} style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <input value={hostName} maxLength={NAME_MAX} placeholder="방장 닉네임" onChange={(ev) => setHostName(ev.target.value)} style={{ ...inputStyle, fontSize: 14, padding: 10 }} />
                <button type="submit" style={{ ...pillBtn, ...pillActive, flexShrink: 0 }}>🙋 나도 참가</button>
              </form>
            )}
            {players.length > MAX_PLAYERS && <p style={{ color: C.red, fontSize: 12 }}>최대 {MAX_PLAYERS}명까지만 참가해요. 먼저 들어온 순서로 참가합니다.</p>}
          </div>

        </div>
      </div>
      <div style={{ ...cardStyle, maxWidth: 880, margin: '16px auto 0' }}>
            <h3 style={sectionTitle}>🎮 게임 주제</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 6 }}>
              {CHOICES.map((c) => (
                <button key={c.value} onClick={() => updateRoom(code, { choice: c.value }).catch(() => {})}
                  aria-pressed={room.choice === c.value}
                  style={{ ...pillBtn, textAlign: 'left', borderRadius: 12, fontSize: 12, padding: '8px 10px', ...(c.value === 'random' ? { gridColumn: '1 / -1', fontSize: 14 } : {}), ...(room.choice === c.value ? pillActive : {}) }}>
                  {c.label}
                </button>
              ))}
            </div>
            {room.choice !== 'random' && (
              <ul style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, color: '#555', lineHeight: 1.7 }}>
                {MINI_GAMES[room.choice].rules.map((r) => <li key={r}>{r}</li>)}
              </ul>
            )}
          </div>
      <button onClick={() => start(room.choice)} disabled={!canStart} style={{ ...primaryBtn, marginTop: 16, opacity: canStart ? 1 : 0.45, cursor: canStart ? 'pointer' : 'not-allowed' }}>
        {players.length >= MIN_PLAYERS ? '🔥 전원 입장 완료! 대결 시작' : `🔥 ${MIN_PLAYERS}명 이상 입장하면 시작할 수 있어요`}
      </button>
      <p style={{ color: '#999', fontSize: 12, wordBreak: 'keep-all' }}>모든 판정은 각자 폰의 실제 기록으로만! 폭탄 배치도 전원 동일해서 주작이 불가능해요 😎</p>
    </div>
  );
}

// 🎲 룰렛: 점점 느려지다 이번 게임에 멈춤
function Roulette({ game, e }) {
  const land = INTRO_MS * 0.72;
  let idx;
  if (e >= land) idx = MINI_IDS.indexOf(game);
  else {
    // 감속: 누적 칸 수가 점점 천천히 늘어남
    const p = e / land;
    const steps = Math.floor(22 * (1 - (1 - p) ** 2.4));
    const target = MINI_IDS.indexOf(game);
    idx = (target - (22 - steps) + MINI_IDS.length * 10) % MINI_IDS.length;
  }
  const g = MINI_GAMES[MINI_IDS[idx]];
  const done = e >= land;
  return (
    <div style={{ ...heroCard, maxWidth: 720 }}>
      <div style={{ fontSize: 18, fontWeight: 800, color: C.soft }}>🎲 오늘의 대결 종목은…</div>
      <div style={{ fontSize: 120, margin: '8px 0', animation: done ? 'qdPop 0.5s ease-out' : 'none' }}>{g.emoji}</div>
      <div style={{ fontSize: 30, fontWeight: 900, color: done ? C.red : C.brown }}>{g.title}</div>
      {done && <div style={{ marginTop: 8, color: C.mid, fontWeight: 700, animation: 'qdFade 0.4s' }}>{g.tag} · {g.rules[0]}</div>}
    </div>
  );
}

// 실시간 중계
function LiveBoard({ game, records }) {
  const g = MINI_GAMES[game];
  if (g.kind === 'hidden') {
    return (
      <div style={{ ...cardStyle, maxWidth: 720 }}>
        <h3 style={sectionTitle}>🤫 기록은 전원 완료 후 공개!</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>
          {records.map((r) => (
            <div key={r.id} style={{ ...liveCell, background: r.done ? '#e8f5e9' : '#faf7f5' }}>
              <b style={{ color: C.brown }}>{r.name}</b>
              <div style={{ fontSize: 13, color: '#555', marginTop: 4 }}>
                {r.left ? '🚪 나감' : r.done ? '✅ 완료' : `${g.emoji} ${Math.min(r.live, g.rounds)} / ${g.rounds}`}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (g.kind === 'bars') {
    const max = Math.max(game === 'bomb' ? 60 : 10, ...records.map((r) => Math.abs(r.done ? r.score : r.live)));
    return (
      <div style={{ ...cardStyle, maxWidth: 720 }}>
        <h3 style={sectionTitle}>📊 실시간 점수</h3>
        <div style={{ display: 'grid', gap: 8 }}>
          {records.map((r) => {
            const v = r.done ? r.score : r.live;
            return (
              <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <b style={{ width: 80, flexShrink: 0, color: C.brown, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</b>
                <div style={{ flex: 1, height: 24, background: '#f6efe9', borderRadius: 8, overflow: 'hidden' }}>
                  <div style={{ width: `${(Math.abs(v) / max) * 100}%`, height: '100%', background: v < 0 ? '#e53935' : '#ff8f00', transition: 'width 0.6s ease-out' }} />
                </div>
                <b style={{ width: 70, textAlign: 'right', color: v < 0 ? C.red : C.brown, fontVariantNumeric: 'tabular-nums' }}>{r.left ? '나감' : g.fmt({ score: v, miss: 0 })}</b>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  const max = Math.max(80, ...records.map((r) => (r.done ? r.score : r.live)));
  return (
    <div style={{ ...cardStyle, maxWidth: 720 }}>
      <h3 style={sectionTitle}>🏁 탕비실 쉐이크 레이스</h3>
      <div style={{ display: 'grid', gap: 6 }}>
        {records.map((r, i) => {
          const v = r.done ? r.score : r.live;
          return (
            <div key={r.id} style={{ position: 'relative', height: 40, background: i % 2 ? '#faf7f5' : '#f6efe9', borderRadius: 8, borderRight: '4px dashed #3e2723' }}>
              <span style={{ position: 'absolute', left: 8, top: 2, fontSize: 11, color: C.soft, fontWeight: 700 }}>{r.name} · {v}회</span>
              <span style={{ position: 'absolute', bottom: 0, left: `calc(${(v / max) * 88}% )`, fontSize: 26, transition: 'left 0.7s ease-out', transform: 'scaleX(-1)' }}>
                {RUNNERS[i % RUNNERS.length]}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 결과 발표: 1등부터 한 명씩 공개 → 마지막에 커피 당첨자 스포트라이트
function ResultView({ header, error, result, busy, onRematch, onSame, onLobby }) {
  const { ranking, game } = result;
  const [reveal, setReveal] = useState(0);
  useEffect(() => {
    if (reveal >= ranking.length) return undefined;
    const id = setTimeout(() => setReveal((r) => r + 1), reveal === ranking.length - 1 ? 1600 : 800);
    return () => clearTimeout(id);
  }, [reveal, ranking.length]);
  const loser = ranking[ranking.length - 1];
  const shown = reveal >= ranking.length;
  const g = MINI_GAMES[game];
  return (
    <div style={containerStyle}>
      {header}
      {error && <div style={errorBox}>⚠️ {error}</div>}
      <div style={{
        ...heroCard, maxWidth: 560, background: shown ? 'radial-gradient(circle at 50% 30%, #fff8e1, #ffcc80)' : heroCard.background,
        animation: shown ? 'qdSpot 1.2s ease-out infinite' : 'none',
      }}>
        <div style={{ fontSize: 15, color: C.soft, fontWeight: 700 }}>{g.emoji} {g.title} 결과</div>
        {shown ? (
          <div style={{ animation: 'qdPop 0.6s ease-out' }}>
            <div style={{ fontSize: 80 }}>☕</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: C.mid }}>오늘의 커피 당첨자는…</div>
            <div style={{ fontSize: 44, fontWeight: 900, color: C.red }}>{loser.name}</div>
            <div style={{ fontWeight: 700, color: C.mid }}>{formatScore(game, loser)}{detailScore(game, loser) ? ` (${detailScore(game, loser)})` : ''}</div>
          </div>
        ) : (
          <div style={{ fontSize: 26, fontWeight: 900, color: C.brown, padding: '30px 0', animation: 'qdBlink 0.8s infinite' }}>두구두구두구… 🥁</div>
        )}
      </div>
      <RankingList ranking={ranking} game={game} reveal={reveal} />
      {shown && (
        <div style={{ display: 'grid', gap: 10, maxWidth: 420, margin: '0 auto' }}>
          <button onClick={onRematch} disabled={busy} style={primaryBtn}>🔁 같은 방에서 다시 하기 (다른 게임 뽑기)</button>
          <button onClick={onSame} disabled={busy} style={secondaryBtn}>{g.emoji} 같은 게임 한 판 더</button>
          <button onClick={onLobby} disabled={busy} style={secondaryBtn}>👥 대기실로 (참가자 추가·게임 선택)</button>
        </div>
      )}
    </div>
  );
}

const wideCss = `
.qd-host-grid { display: grid; gap: 16px; max-width: 880px; margin: 0 auto; grid-template-columns: 1fr; }
@media (min-width: 760px) { .qd-host-grid { grid-template-columns: 1fr 1fr; } }
`;

const badge = {
  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 8px 8px 12px', borderRadius: 999,
  background: '#fff3e0', border: '2px solid #ffcc80', fontWeight: 800, color: C.brown, fontSize: 15,
};
const kickBtn = {
  border: 'none', background: 'transparent', color: '#bcaaa4', cursor: 'pointer', fontSize: 12, padding: '0 4px',
};
const liveCell = { padding: 10, borderRadius: 10, border: `1px solid ${C.line}`, textAlign: 'center' };
