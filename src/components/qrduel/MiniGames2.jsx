// 📱 QR 진검승부 - 추가 미니게임 7종 (반응속도·암산·스트룹·1to25·짝맞추기·커피 따르기·청개구리 화살표)
import React, { useEffect, useRef, useState } from 'react';
import {
  PLAY_MS, REACT_ROUNDS, POUR_ROUNDS, reactDelays, pourRounds, mathQuestion, colorQuestion, arrowQuestion,
  orderBoard, pairsBoard, COLORS,
} from './logic';
import { C, fullScreen } from './ui';

export const vibrate = (p) => { try { navigator.vibrate?.(p); } catch (e) { /* 미지원 기기 */ } };

export function useFrameClock(active = true) {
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

// 일정 간격으로 바뀐 값만 호스트에 전송
export function useLiveReporter(onLive, value, ms = 1000) {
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

export function TimeBar({ left, total = PLAY_MS, right }) {
  const ratio = Math.max(0, Math.min(1, left / total));
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: '12px 16px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900, fontSize: 18 }}>
        <span>⏱ {Math.max(0, Math.ceil(left / 1000))}초</span>
        {right && <span>{right}</span>}
      </div>
      <div style={{ height: 10, background: '#efe6df', borderRadius: 99, marginTop: 6, overflow: 'hidden' }}>
        <div style={{ width: `${ratio * 100}%`, height: '100%', background: ratio < 0.2 ? C.red : '#ff8f00', transition: 'width 0.1s linear' }} />
      </div>
    </div>
  );
}

// 30초 타이머 공통: 경과 시간 e, 끝나면 record()로 한 번만 전송
function useTimed(onFinal, record) {
  const start = useRef(performance.now());
  const ended = useRef(false);
  const now = useFrameClock(true);
  const e = now - start.current;
  const rec = useRef(record);
  rec.current = record;
  useEffect(() => {
    if (!ended.current && e >= PLAY_MS) { ended.current = true; onFinal(rec.current()); }
  }, [e, onFinal]);
  return { e, now, ended };
}

const tapStyle = {
  border: 'none', borderRadius: 18, fontWeight: 900, color: C.brown, background: '#fff',
  boxShadow: '0 5px 0 rgba(0,0,0,0.15)', touchAction: 'manipulation',
};
const down = (fn) => (ev) => { ev.preventDefault(); fn(); };

// ── 퀴즈형 공통 (암산·스트룹·화살표): 정답 +1, 오답 -1 + 잠깐 멈춤
function useQuiz(onLive, onFinal, lockMs) {
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [miss, setMiss] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);
  const [flash, setFlash] = useState(null);
  const { e, now, ended } = useTimed(onFinal, () => ({ score, miss, live: score }));
  useLiveReporter(onLive, score);
  const locked = now < lockUntil;
  const answer = (ok) => {
    if (locked || ended.current) return;
    if (ok) { setScore((s) => s + 1); vibrate(12); setFlash('ok'); } else {
      setScore((s) => s - 1); setMiss((m) => m + 1); setLockUntil(performance.now() + lockMs); vibrate([60, 30, 60]); setFlash('no');
    }
    setI((x) => x + 1);
  };
  return { i, score, miss, locked, e, answer, flash };
}

function QuizFrame({ e, score, locked, flash, i, children, hint }) {
  return (
    <div style={{ ...fullScreen, background: locked ? '#ffcdd2' : C.bg, transition: 'background 0.15s' }}>
      <TimeBar left={PLAY_MS - e} right={`${score}점`} />
      <div key={i} style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', animation: locked ? 'qdShake 0.35s' : flash === 'ok' ? 'qdNudge 0.12s ease-out' : 'none' }}>
        {children}
      </div>
      <div style={{ marginTop: 16, fontSize: 14, fontWeight: 800, color: locked ? C.red : C.soft }}>{locked ? '❌ 땡! 잠깐 멈춤' : hint}</div>
    </div>
  );
}

// 🧮 사칙연산 암산 러시
export function MathGame({ seed, onLive, onFinal }) {
  const q = useQuiz(onLive, onFinal, 700);
  const m = mathQuestion(seed, q.i);
  return (
    <QuizFrame {...q} hint="정답 +1 · 오답 -1">
      <div style={{ fontSize: 'min(16vw, 72px)', fontWeight: 900, margin: '10px 0 26px', fontVariantNumeric: 'tabular-nums' }}>{m.text} = ?</div>
      <div style={{ display: 'grid', gap: 12, width: 'min(88vw, 360px)' }}>
        {m.choices.map((c) => (
          <button key={c} className="qd-tap" onPointerDown={down(() => q.answer(c === m.answer))} style={{ ...tapStyle, fontSize: 34, padding: '16px 0' }}>{c}</button>
        ))}
      </div>
    </QuizFrame>
  );
}

// 🎨 색깔 함정 스트룹
export function ColorGame({ seed, onLive, onFinal }) {
  const q = useQuiz(onLive, onFinal, 700);
  const c = colorQuestion(seed, q.i);
  return (
    <QuizFrame {...q} hint="글자 뜻 말고 글자 색깔!">
      <div style={{ fontSize: 15, fontWeight: 800, color: C.soft }}>이 글자의 색깔은?</div>
      <div style={{ fontSize: 'min(24vw, 110px)', fontWeight: 900, color: c.ink, margin: '4px 0 24px' }}>{c.word}</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, width: 'min(88vw, 360px)' }}>
        {c.choices.map((k) => (
          <button key={k} className="qd-tap" onPointerDown={down(() => q.answer(k === c.answer))}
            style={{ ...tapStyle, fontSize: 26, padding: '22px 0', borderBottom: `8px solid ${COLORS[k].hex}` }}>
            {COLORS[k].name}
          </button>
        ))}
      </div>
    </QuizFrame>
  );
}

// 🧭 화살표 청개구리
const ARROWS = ['⬆', '➡', '⬇', '⬅'];
export function ArrowGame({ seed, onLive, onFinal }) {
  const q = useQuiz(onLive, onFinal, 600);
  const a = arrowQuestion(seed, q.i);
  const btn = (d) => (
    <button className="qd-tap" onPointerDown={down(() => q.answer(d === a.answer))} style={{ ...tapStyle, fontSize: 40, width: '100%', height: '100%' }}>
      {ARROWS[d]}
    </button>
  );
  return (
    <QuizFrame {...q} hint="🔵 같은 방향 · 🔴 반대 방향">
      <div style={{
        width: 130, height: 130, borderRadius: 28, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 90, color: '#fff', background: a.reverse ? '#e53935' : '#1e88e5', marginBottom: 6,
      }}>{ARROWS[a.dir]}</div>
      <div style={{ fontWeight: 900, color: a.reverse ? '#e53935' : '#1e88e5', marginBottom: 16 }}>{a.reverse ? '반대로!' : '같은 방향!'}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gridTemplateRows: 'repeat(3, 1fr)', gap: 8, width: 'min(80vw, 300px)', height: 'min(80vw, 300px)' }}>
        <span />{btn(0)}<span />
        {btn(3)}<span />{btn(1)}
        <span />{btn(2)}<span />
      </div>
    </QuizFrame>
  );
}

// 🔢 1→25 순서대로 터치
export function OrderGame({ seed, onLive, onFinal }) {
  const [board, setBoard] = useState(0);
  const [next, setNext] = useState(1);
  const [score, setScore] = useState(0);
  const [miss, setMiss] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);
  const { e, now, ended } = useTimed(onFinal, () => ({ score, miss, live: score }));
  useLiveReporter(onLive, score);
  const nums = orderBoard(seed, board);
  const locked = now < lockUntil;
  const tap = (n) => {
    if (locked || ended.current || n < next) return;
    if (n !== next) { setMiss((m) => m + 1); setLockUntil(performance.now() + 500); vibrate(60); return; }
    vibrate(8);
    setScore((s) => s + 1);
    if (n === 25) { setBoard((b) => b + 1); setNext(1); } else setNext(n + 1);
  };
  return (
    <div style={{ ...fullScreen, background: locked ? '#ffcdd2' : C.bg }}>
      <TimeBar left={PLAY_MS - e} right={`${score}개`} />
      <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 12 }}>다음 숫자: <span style={{ color: C.red, fontSize: 34 }}>{next}</span>{board > 0 && <span style={{ fontSize: 13, color: C.soft }}> · {board + 1}판째</span>}</div>
      <div key={board} style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6, width: 'min(94vw, 400px)', animation: locked ? 'qdShake 0.3s' : 'qdFade 0.3s' }}>
        {nums.map((n) => {
          const done = n < next;
          return (
            <button key={n} className="qd-tap" onPointerDown={down(() => tap(n))}
              style={{ ...tapStyle, aspectRatio: '1', fontSize: 'min(7vw, 30px)', borderRadius: 12, background: done ? '#efe6df' : '#fff', color: done ? '#d7ccc8' : C.brown, boxShadow: done ? 'none' : tapStyle.boxShadow }}>
              {n}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// 🃏 같은 그림 짝 맞추기
export function PairsGame({ seed, onLive, onFinal }) {
  const [board, setBoard] = useState(0);
  const [open, setOpen] = useState([]); // 지금 뒤집은 카드 index
  const [found, setFound] = useState([]); // 이번 판에서 맞춘 카드 index
  const [score, setScore] = useState(0);
  const [miss, setMiss] = useState(0);
  const busy = useRef(false);
  const { e, ended } = useTimed(onFinal, () => ({ score, miss, live: score }));
  useLiveReporter(onLive, score);
  const cards = pairsBoard(seed, board);
  const flip = (i) => {
    if (busy.current || ended.current || open.includes(i) || found.includes(i)) return;
    vibrate(8);
    const o = [...open, i];
    setOpen(o);
    if (o.length < 2) return;
    if (cards[o[0]] === cards[o[1]]) {
      const f = [...found, ...o];
      setScore((s) => s + 1);
      setOpen([]);
      if (f.length === cards.length) {
        busy.current = true;
        setFound(f);
        setTimeout(() => { setBoard((b) => b + 1); setFound([]); busy.current = false; }, 350);
      } else setFound(f);
    } else {
      busy.current = true;
      setMiss((m) => m + 1);
      setTimeout(() => { setOpen([]); busy.current = false; }, 550);
    }
  };
  return (
    <div style={fullScreen}>
      <TimeBar left={PLAY_MS - e} right={`${score}쌍`} />
      <div style={{ fontSize: 16, fontWeight: 800, color: C.soft, marginBottom: 12 }}>같은 그림 2장을 찾으세요{board > 0 ? ` · ${board + 1}판째` : ''}</div>
      <div key={board} style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, width: 'min(92vw, 380px)', animation: 'qdFade 0.3s' }}>
        {cards.map((emo, i) => {
          const up = open.includes(i) || found.includes(i);
          return (
            <button key={i} className="qd-tap" onPointerDown={down(() => flip(i))}
              style={{ ...tapStyle, aspectRatio: '1', fontSize: 'min(10vw, 42px)', background: found.includes(i) ? '#e8f5e9' : up ? '#fff' : '#8d6e63', color: '#333' }}>
              {up ? emo : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// 🚦 신호등 반응속도 (라운드형)
export function ReactGame({ seed, onLive, onFinal }) {
  const delays = useRef(reactDelays(seed));
  const [round, setRound] = useState(0);
  const [state, setState] = useState('wait'); // wait | go | shown
  const [times, setTimes] = useState([]);
  const [last, setLast] = useState(null);
  const t0 = useRef(performance.now());
  const now = useFrameClock(true);
  const e = now - t0.current;
  const doneRef = useRef(false);
  useLiveReporter(onLive, times.length);

  const save = (ms, label) => {
    const next = [...times, ms];
    setTimes(next);
    setLast(label || `${ms}ms`);
    setState('shown');
    t0.current = performance.now();
    if (next.length >= REACT_ROUNDS && !doneRef.current) {
      doneRef.current = true;
      const avg = next.reduce((s, x) => s + x, 0) / next.length;
      setTimeout(() => onFinal({ score: Math.round(avg), times: next, live: next.length }), 900);
    }
  };
  useEffect(() => {
    if (state === 'wait' && e >= delays.current[round]) { setState('go'); t0.current = performance.now(); }
    if (state === 'go' && e >= 1500) save(1500, '너무 늦어요'); // 1.5초 안에 못 누르면 1500ms
    if (state === 'shown' && times.length < REACT_ROUNDS && e >= 900) { setRound((r) => r + 1); setState('wait'); t0.current = performance.now(); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e, state]);

  const tap = () => {
    if (state === 'go') { vibrate(15); save(Math.round(performance.now() - t0.current)); } else if (state === 'wait') { vibrate([100, 40, 100]); save(1000, '부정출발!'); } // 부정출발
  };
  const bg = state === 'go' ? '#43a047' : state === 'wait' ? '#e53935' : '#fdfbf7';
  return (
    <div className="qd-tap" onPointerDown={down(tap)} style={{ ...fullScreen, background: bg, color: state === 'shown' ? C.brown : '#fff', cursor: 'pointer' }}>
      <div style={{ fontSize: 16, fontWeight: 800, opacity: 0.85 }}>🚦 {Math.min(round + 1, REACT_ROUNDS)} / {REACT_ROUNDS} 라운드</div>
      <div style={{ fontSize: 'min(16vw, 72px)', fontWeight: 900, margin: '16px 0' }}>
        {state === 'wait' ? '기다려…' : state === 'go' ? '지금!!' : last}
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, opacity: 0.85 }}>
        {state === 'wait' ? '초록으로 바뀌면 화면 아무 데나 터치' : state === 'go' ? '터치!' : '다음 라운드 준비…'}
      </div>
    </div>
  );
}

// ☕ 커피 정량 따르기 (라운드형): 꾹 누르면 차오르고, 떼도 조금 더 차오름
export function PourGame({ seed, onLive, onFinal }) {
  const rounds = useRef(pourRounds(seed));
  const [round, setRound] = useState(0);
  const [state, setState] = useState('ready'); // ready | pour | settle | shown
  const [level, setLevel] = useState(0);
  const [errs, setErrs] = useState([]);
  const holdStart = useRef(0);
  const base = useRef(0);
  const settleFrom = useRef({ t: 0, lv: 0 });
  const t0 = useRef(performance.now());
  const now = useFrameClock(true);
  const doneRef = useRef(false);
  useLiveReporter(onLive, errs.length);
  const R = rounds.current[round];

  const finishCup = (lv) => {
    const err = lv > 100 ? 50 : Math.abs(lv - R.target);
    const next = [...errs, Math.round(err * 10) / 10];
    setErrs(next);
    setState('shown');
    t0.current = performance.now();
    if (next.length >= POUR_ROUNDS && !doneRef.current) {
      doneRef.current = true;
      const avg = next.reduce((s, x) => s + x, 0) / next.length;
      setTimeout(() => onFinal({ score: Math.round(avg * 10) / 10, times: next, live: next.length }), 1200);
    }
  };

  useEffect(() => {
    const e = now - t0.current;
    if (state === 'ready' && e >= 8000) finishCup(0); // 8초 동안 안 따르면 빈 잔
    if (state === 'pour') {
      const s = (now - holdStart.current) / 1000;
      const lv = base.current + R.speed * s + R.speed * 0.6 * s * s; // 점점 빨라짐
      setLevel(lv);
      if (lv > 108) { setState('settle'); settleFrom.current = { t: now, lv }; }
    }
    if (state === 'settle') {
      const p = Math.min(1, (now - settleFrom.current.t) / 600);
      const lv = settleFrom.current.lv + R.drip * (1 - (1 - p) ** 2);
      setLevel(lv);
      if (p >= 1) finishCup(lv);
    }
    if (state === 'shown' && errs.length < POUR_ROUNDS && e >= 1400) {
      setRound((r) => r + 1); setLevel(0); setState('ready'); t0.current = performance.now();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now]);

  const press = (ev) => {
    ev.preventDefault();
    if (state !== 'ready') return;
    try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch (err) { /* ignore */ }
    holdStart.current = performance.now();
    base.current = 0;
    setState('pour');
    vibrate(10);
  };
  const release = () => {
    if (state !== 'pour') return;
    setState('settle');
    settleFrom.current = { t: performance.now(), lv: level };
  };

  const shownLv = Math.min(level, 112);
  const last = errs[errs.length - 1];
  return (
    <div style={fullScreen}>
      <div style={{ fontSize: 16, fontWeight: 800, color: C.soft }}>☕ {Math.min(round + 1, POUR_ROUNDS)} / {POUR_ROUNDS} 잔 · 목표선 {R.target}%</div>
      <div style={{ position: 'relative', width: 150, height: 220, margin: '18px 0', border: '6px solid #5d4037', borderTop: 'none', borderRadius: '0 0 28px 28px', background: '#fff', overflow: 'visible' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: `${Math.min(shownLv, 100)}%`, background: 'linear-gradient(#a1887f, #6d4c41)', borderRadius: '0 0 22px 22px' }} />
        {shownLv > 100 && <div style={{ position: 'absolute', left: -14, right: -14, top: -10, height: 14, background: '#a1887f', borderRadius: 8 }} />}
        <div style={{ position: 'absolute', left: -18, right: -18, bottom: `${R.target}%`, borderTop: '3px dashed #c62828' }}>
          <span style={{ position: 'absolute', right: -40, top: -12, fontSize: 12, fontWeight: 900, color: C.red }}>목표</span>
        </div>
        <div style={{ position: 'absolute', right: -64, top: 70, width: 46, height: 80, border: '6px solid #5d4037', borderLeft: 'none', borderRadius: '0 30px 30px 0' }} />
      </div>
      <div style={{ minHeight: 26, fontWeight: 900, fontSize: 18, color: last >= 50 ? C.red : C.brown }}>
        {state === 'shown' ? (last >= 50 ? (level > 100 ? '넘쳤어요! 💦 오차 50%' : '빈 잔… 오차 50%') : `오차 ${last.toFixed(1)}%`) : state === 'settle' ? '찰랑찰랑…' : ''}
      </div>
      <button className="qd-tap" onPointerDown={press} onPointerUp={release} onPointerCancel={release} onContextMenu={(ev) => ev.preventDefault()}
        style={{ ...tapStyle, marginTop: 12, width: 'min(70vw, 280px)', padding: '22px 0', fontSize: 24, color: '#fff', background: state === 'ready' || state === 'pour' ? C.red : '#d7ccc8', boxShadow: '0 8px 0 #8e0000' }}>
        {state === 'pour' ? '🫗 따르는 중…' : state === 'ready' ? '꾹 눌러서 따르기' : '…'}
      </button>
    </div>
  );
}
