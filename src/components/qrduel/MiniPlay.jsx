// 📱 QR 진검승부 - 참가자 폰에서 하는 30초 미니게임 3종
import React, { useEffect, useRef, useState } from 'react';
import {
  MINI_GAMES, INTRO_MS, COUNTDOWN_MS, PLAY_MS, STOP_TARGET, STOP_ROUNDS, STOP_VISIBLE, STOP_LIMIT,
  BOMB_LOCK_MS, BOMB_ITEMS, SHAKE_MOVES, SHAKE_MIN_GAP, bombSchedule,
} from './logic';
import { C, fullScreen } from './ui';

const vibrate = (p) => { try { navigator.vibrate?.(p); } catch (e) { /* 미지원 기기 */ } };

// 매 프레임 performance.now() 기준 경과 시간
function useFrameClock(active) {
  const [t, setT] = useState(() => performance.now());
  useEffect(() => {
    if (!active) return undefined;
    let raf;
    const loop = () => { setT(performance.now()); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);
  return t;
}

// 소개 → 3·2·1 → 게임 → 전송 완료
export default function MiniPlay({ game, seed, onStart, onLive, onFinal }) {
  const [phase, setPhase] = useState('intro');
  const t0 = useRef(performance.now());
  const now = useFrameClock(phase === 'intro' || phase === 'count');
  const e = now - t0.current;

  useEffect(() => {
    if (phase === 'intro' && e >= INTRO_MS) { setPhase('count'); onStart?.(); }
    if (phase === 'count' && e >= INTRO_MS + COUNTDOWN_MS) setPhase('play');
  }, [e, phase, onStart]);

  const g = MINI_GAMES[game];
  if (phase === 'intro') {
    return (
      <div style={fullScreen}>
        <div style={{ fontSize: 15, fontWeight: 700, color: C.soft }}>이번 게임은…</div>
        <div style={{ fontSize: 84, margin: '10px 0', animation: 'qdPop 0.6s ease-out' }}>{g.emoji}</div>
        <div style={{ fontSize: 26, fontWeight: 900, wordBreak: 'keep-all' }}>{g.title}</div>
        <ul style={{ textAlign: 'left', fontSize: 15, lineHeight: 1.8, color: C.mid, maxWidth: 340, marginTop: 18 }}>
          {g.rules.map((r) => <li key={r}>{r}</li>)}
        </ul>
      </div>
    );
  }
  if (phase === 'count') {
    const n = Math.max(1, Math.ceil((INTRO_MS + COUNTDOWN_MS - e) / 1000));
    return (
      <div style={fullScreen}>
        <div style={{ fontSize: 18, fontWeight: 800, color: C.soft }}>{g.emoji} {g.title}</div>
        <div key={n} style={{ fontSize: 150, fontWeight: 900, color: C.red, animation: 'qdPop 0.5s ease-out' }}>{n}</div>
      </div>
    );
  }
  if (phase === 'done') {
    return (
      <div style={fullScreen}>
        <div style={{ fontSize: 64 }}>📨</div>
        <div style={{ fontSize: 24, fontWeight: 900, marginTop: 8 }}>기록 전송 완료!</div>
        <div style={{ fontSize: 15, color: C.soft, marginTop: 8, animation: 'qdBlink 1.4s infinite' }}>다른 사람들을 기다리는 중… 결과는 큰 화면과 함께 공개돼요</div>
      </div>
    );
  }
  const finish = (record) => { setPhase('done'); onFinal(record); };
  if (game === 'stop') return <StopGame onLive={onLive} onFinal={finish} />;
  if (game === 'bomb') return <BombGame seed={seed} onLive={onLive} onFinal={finish} />;
  return <ShakeGame onLive={onLive} onFinal={finish} />;
}

// 일정 간격으로 바뀐 값만 호스트에 전송
function useLiveReporter(onLive, value, ms = 1000) {
  const ref = useRef(value);
  ref.current = value;
  useEffect(() => {
    let last = null;
    const id = setInterval(() => {
      const key = JSON.stringify(ref.current);
      if (key !== last) { last = key; onLive(ref.current); }
    }, ms);
    return () => clearInterval(id);
  }, [onLive, ms]);
}

function TimeBar({ left, total = PLAY_MS }) {
  const ratio = Math.max(0, Math.min(1, left / total));
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: '12px 16px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, fontSize: 18 }}>
        <span>⏱ {Math.ceil(left / 1000)}초</span>
      </div>
      <div style={{ height: 10, background: '#efe6df', borderRadius: 99, marginTop: 6, overflow: 'hidden' }}>
        <div style={{ width: `${ratio * 100}%`, height: '100%', background: ratio < 0.2 ? C.red : '#ff8f00', transition: 'width 0.1s linear' }} />
      </div>
    </div>
  );
}

// ⏱️ 초감각 10.00초 멈추기
function StopGame({ onLive, onFinal }) {
  const [round, setRound] = useState(0);
  const [state, setState] = useState('ready'); // ready | run | saved
  const [times, setTimes] = useState([]);
  const start = useRef(performance.now());
  const now = useFrameClock(true);
  const e = (now - start.current) / 1000;
  useLiveReporter(onLive, times.length);

  const record = (t) => {
    const next = [...times, Math.min(t, STOP_LIMIT)];
    setTimes(next);
    setState('saved');
    vibrate(40);
    start.current = performance.now();
    if (next.length >= STOP_ROUNDS) {
      const avg = next.reduce((s, x) => s + Math.abs(x - STOP_TARGET), 0) / next.length;
      setTimeout(() => onFinal({ score: Math.round(avg * 1000) / 1000, times: next, live: next.length }), 700);
    }
  };

  useEffect(() => {
    if (state === 'ready' && e >= 1.6) { setState('run'); start.current = performance.now(); }
    if (state === 'run' && e >= STOP_LIMIT) record(STOP_LIMIT);
    if (state === 'saved' && times.length < STOP_ROUNDS && e >= 1.2) {
      setRound((r) => r + 1); setState('ready'); start.current = performance.now();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e, state]);

  const shown = state !== 'run' ? '0.00' : e < STOP_VISIBLE ? e.toFixed(2) : '??.??';
  return (
    <div style={fullScreen}>
      <div style={{ fontSize: 16, fontWeight: 800, color: C.soft }}>⏱️ {round + 1} / {STOP_ROUNDS} 라운드 · 목표 10.00초</div>
      <div style={{ fontSize: 76, fontWeight: 900, fontVariantNumeric: 'tabular-nums', margin: '14px 0 22px', color: shown === '??.??' ? C.soft : C.brown }}>
        {shown}
      </div>
      <button
        className="qd-tap"
        disabled={state !== 'run'}
        onPointerDown={(ev) => { ev.preventDefault(); if (state === 'run') record((performance.now() - start.current) / 1000); }}
        style={{
          width: 'min(78vw, 320px)', height: 'min(78vw, 320px)', borderRadius: '50%', border: 'none',
          background: state === 'run' ? C.red : '#d7ccc8', color: '#fff', fontSize: 46, fontWeight: 900,
          boxShadow: state === 'run' ? '0 10px 0 #8e0000' : 'none',
        }}
      >
        {state === 'ready' ? '준비…' : state === 'saved' ? '저장!' : 'STOP!'}
      </button>
      <div style={{ marginTop: 18, fontSize: 14, color: C.soft }}>기록은 마지막에 한꺼번에 공개돼요 🤫</div>
    </div>
  );
}

// ☕ 폭탄 피하기 러시 (전원 같은 배치)
function BombGame({ seed, onLive, onFinal }) {
  const schedule = useRef(bombSchedule(seed));
  const start = useRef(performance.now());
  const tapped = useRef(new Set());
  const [score, setScore] = useState(0);
  const [bombs, setBombs] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);
  const [pops, setPops] = useState([]);
  const ended = useRef(false);
  const now = useFrameClock(true);
  const e = now - start.current;
  useLiveReporter(onLive, score);

  useEffect(() => {
    if (!ended.current && e >= PLAY_MS) {
      ended.current = true;
      onFinal({ score, bombs, live: score });
    }
  }, [e, score, bombs, onFinal]);

  const active = schedule.current.filter((it) => e >= it.at && e < it.at + it.life && !tapped.current.has(it.id));
  const byCell = {};
  active.forEach((it) => { byCell[it.cell] = it; }); // 같은 칸이면 나중 것
  const locked = now < lockUntil;

  const tap = (cell) => {
    if (locked || ended.current) return;
    const it = byCell[cell];
    if (!it) return;
    tapped.current.add(it.id);
    const pts = BOMB_ITEMS[it.type].score;
    setScore((s) => s + pts);
    setPops((p) => [...p.slice(-6), { id: it.id, cell, pts, at: performance.now() }]);
    if (it.type === 'bomb') {
      setBombs((b) => b + 1);
      setLockUntil(performance.now() + BOMB_LOCK_MS);
      vibrate([80, 40, 80]);
    } else vibrate(15);
  };

  return (
    <div style={{ ...fullScreen, background: locked ? '#ffcdd2' : C.bg, transition: 'background 0.15s' }}>
      <TimeBar left={PLAY_MS - e} />
      <div style={{ fontSize: 44, fontWeight: 900, marginBottom: 14, fontVariantNumeric: 'tabular-nums' }}>{score}점</div>
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, width: 'min(92vw, 380px)',
        animation: locked ? 'qdShake 0.4s' : 'none',
      }}>
        {Array.from({ length: 9 }, (_, cell) => {
          const it = byCell[cell];
          const pop = [...pops].reverse().find((p) => p.cell === cell && now - p.at < 450);
          return (
            <button
              key={cell}
              className="qd-tap"
              onPointerDown={(ev) => { ev.preventDefault(); tap(cell); }}
              style={{
                aspectRatio: '1', borderRadius: 18, border: 'none', fontSize: 'min(13vw, 54px)', position: 'relative',
                background: it ? (it.type === 'bomb' ? '#3e2723' : it.type === 'gold' ? '#ffe082' : '#fff') : '#efe6df',
                boxShadow: it ? '0 5px 0 rgba(0,0,0,0.18)' : 'inset 0 3px 6px rgba(0,0,0,0.08)',
                opacity: locked ? 0.5 : 1,
              }}
            >
              {it && <span key={it.id} style={{ display: 'inline-block', animation: 'qdPop 0.22s ease-out' }}>{BOMB_ITEMS[it.type].emoji}</span>}
              {pop && (
                <span key={`p${pop.id}`} style={{ position: 'absolute', top: 4, right: 8, fontSize: 16, fontWeight: 900, color: pop.pts < 0 ? C.red : '#2e7d32', animation: 'qdFade 0.3s' }}>
                  {pop.pts > 0 ? `+${pop.pts}` : pop.pts}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div style={{ marginTop: 14, fontSize: 14, color: locked ? C.red : C.soft, fontWeight: 800 }}>
        {locked ? '💥 펑! 1초간 터치 불가' : `☕ +10 · 🌟 +30 · 💣 -30 (누른 폭탄 ${bombs}개)`}
      </div>
    </div>
  );
}

// 🔥 폭풍 연타! 탕비실 쉐이크
const SHAKE_POS = [{ x: 0, y: 0 }, { x: -13, y: 9 }, { x: 13, y: 3 }]; // vw·vh 단위 이동

function ShakeGame({ onLive, onFinal }) {
  const start = useRef(performance.now());
  const count = useRef(0);
  const lastTap = useRef(0);
  const ended = useRef(false);
  const [shown, setShown] = useState(0);
  const [bump, setBump] = useState(0);
  const now = useFrameClock(true);
  const e = now - start.current;
  useLiveReporter(onLive, shown, 800);

  useEffect(() => {
    if (!ended.current && e >= PLAY_MS) {
      ended.current = true;
      onFinal({ score: count.current, live: count.current });
    }
  }, [e, onFinal]);

  const stage = SHAKE_MOVES.filter((m) => e >= m).length;
  const pos = SHAKE_POS[stage];
  const tap = (ev) => {
    ev.preventDefault();
    const t = performance.now();
    if (ended.current || t - lastTap.current < SHAKE_MIN_GAP) return;
    lastTap.current = t;
    count.current += 1;
    setShown(count.current);
    setBump((b) => b + 1);
  };

  return (
    <div style={fullScreen}>
      <TimeBar left={PLAY_MS - e} />
      <div style={{ fontSize: 64, fontWeight: 900, fontVariantNumeric: 'tabular-nums' }}>{shown}<span style={{ fontSize: 24 }}>회</span></div>
      <div style={{ fontSize: 14, color: C.soft, minHeight: 20 }}>
        {SHAKE_MOVES.some((m) => e >= m && e < m + 1500) ? '⚠️ 버튼이 이동했어요!' : '쉬지 말고 연타!!'}
      </div>
      <button
        className="qd-tap"
        onPointerDown={tap}
        style={{
          marginTop: 20, width: 'min(62vw, 280px)', height: 'min(62vw, 280px)', borderRadius: '50%', border: 'none',
          background: 'radial-gradient(circle at 35% 30%, #ff8a65, #d84315)', color: '#fff', fontSize: 40, fontWeight: 900,
          boxShadow: '0 10px 0 #8d2a0b', transform: `translate(${pos.x}vw, ${pos.y}vh) scale(${bump % 2 ? 0.96 : 1})`,
          transition: 'transform 0.25s ease-out',
        }}
      >
        🔥<br />쉐이크!
      </button>
    </div>
  );
}
