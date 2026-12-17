// 📱 QR 진검승부 - 공용 스타일 (커피내기 게임과 같은 베이지·갈색 톤)
import { useEffect, useState } from 'react';

export const C = { bg: '#fdfbf7', brown: '#3e2723', mid: '#5d4037', soft: '#8d6e63', red: '#c62828', line: '#efe6df' };

export const containerStyle = {
  textAlign: 'center',
  padding: '20px 16px 40px',
  background: C.bg,
  minHeight: '100vh',
  fontFamily: '"Noto Sans KR", sans-serif',
  boxSizing: 'border-box',
  color: '#333',
};

export const topBar = {
  display: 'flex', alignItems: 'center', gap: 8, maxWidth: 720, margin: '0 auto 14px',
};
export const backLink = { flexShrink: 0, fontSize: 13, color: C.soft, textDecoration: 'none', fontWeight: 700 };
export const topTitle = { flex: 1, margin: 0, fontSize: 20, fontWeight: 900, color: C.brown, wordBreak: 'keep-all' };

export const heroCard = {
  maxWidth: 420, margin: '0 auto 16px', padding: '18px 16px', borderRadius: 16,
  background: 'linear-gradient(160deg, #FFF1D6 0%, #FBE3D6 100%)', boxShadow: '0 4px 14px rgba(0,0,0,0.08)', boxSizing: 'border-box',
};
export const cardStyle = {
  background: '#fff', borderRadius: 16, padding: 20, maxWidth: 420, margin: '0 auto 16px',
  boxShadow: '0 4px 14px rgba(0,0,0,0.08)', textAlign: 'left', boxSizing: 'border-box',
};
export const sectionTitle = { margin: '0 0 12px', fontSize: 16, color: C.brown };
export const chipRow = { display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', marginTop: 10 };
export const infoChip = {
  fontSize: 11, fontWeight: 700, color: C.mid, background: '#f6efe9', borderRadius: 999, padding: '3px 9px',
};
export const primaryBtn = {
  display: 'block', width: '100%', maxWidth: 420, margin: '0 auto', padding: 16, fontSize: 17, fontWeight: 800,
  color: '#fff', background: C.red, border: 'none', borderRadius: 12, cursor: 'pointer', boxSizing: 'border-box',
  touchAction: 'manipulation',
};
export const secondaryBtn = {
  ...primaryBtn, background: '#fff', color: C.mid, border: `2px solid #d7ccc8`, fontSize: 15, padding: 13,
};
export const pillBtn = {
  padding: '8px 12px', fontSize: 13, fontWeight: 700, background: '#fff', color: C.mid,
  borderWidth: 2, borderStyle: 'solid', borderColor: '#d7ccc8', borderRadius: 999, cursor: 'pointer', touchAction: 'manipulation',
};
export const pillActive = { background: C.red, color: '#fff', borderColor: C.red };
export const inputStyle = {
  width: '100%', padding: 12, borderRadius: 10, border: '2px solid #eee', fontSize: 16, boxSizing: 'border-box',
};
export const errorBox = {
  maxWidth: 420, margin: '0 auto 16px', padding: 14, borderRadius: 12, background: '#ffebee', color: '#b71c1c',
  fontSize: 14, fontWeight: 700, wordBreak: 'keep-all', boxSizing: 'border-box',
};

// 게임 중 폰 화면 전체를 덮는 레이어 (스크롤·확대 방지)
export const fullScreen = {
  position: 'fixed', inset: 0, zIndex: 2000, background: C.bg, display: 'flex', flexDirection: 'column',
  alignItems: 'center', justifyContent: 'center', padding: 16, boxSizing: 'border-box', overflow: 'hidden',
  touchAction: 'manipulation', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none',
  fontFamily: '"Noto Sans KR", sans-serif', color: C.brown,
};

export const keyframes = `
@keyframes qdPop { 0% { transform: scale(0.2); opacity: 0 } 70% { transform: scale(1.15); opacity: 1 } 100% { transform: scale(1) } }
@keyframes qdShake { 0%,100% { transform: translateX(0) } 20% { transform: translateX(-10px) } 40% { transform: translateX(10px) } 60% { transform: translateX(-7px) } 80% { transform: translateX(7px) } }
@keyframes qdPulse { 0%,100% { transform: scale(1) } 50% { transform: scale(1.06) } }
@keyframes qdSpot { 0% { box-shadow: 0 0 0 0 rgba(255,209,102,0.9) } 100% { box-shadow: 0 0 0 26px rgba(255,209,102,0) } }
@keyframes qdFade { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
@keyframes qdNudge { from { transform: scale(0.96) } to { transform: none } }
@keyframes qdBlink { 0%,100% { opacity: 1 } 50% { opacity: 0.35 } }
.qd-tap { touch-action: manipulation; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
`;

// 기준 시각(ms)부터 흐른 시간을 매 프레임 갱신
export function useElapsed(startMs, running = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return undefined;
    let raf;
    const loop = () => { setNow(Date.now()); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);
  return startMs == null ? 0 : Math.max(0, now - startMs);
}
