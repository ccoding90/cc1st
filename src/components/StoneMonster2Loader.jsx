import React, { Suspense, lazy } from 'react';

// 새 버전이 올라간 직후에는 옛 게임 파일 주소가 사라져 내려받기가 실패할 수 있다.
// 그대로 두면 화면 전체가 비므로, 한 번은 새로고침하고 그래도 안 되면 안내를 보여 준다.
const KEY = 'ccgg_stonemon2_reload';

const LoadFail = () => (
  <div style={{ textAlign: 'center', padding: 60 }}>
    <p style={{ marginBottom: 20 }}>게임을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.</p>
    <button type="button" onClick={() => window.location.reload()} style={{ padding: '12px 24px', fontSize: 16, fontWeight: 700, borderRadius: 8, border: '2px solid #140e1c', background: '#ffce3a', color: '#140e1c', cursor: 'pointer' }}>다시 불러오기</button>
  </div>
);

export async function loadGame(load, reload = () => window.location.reload()) {
  try {
    const mod = await load();
    try { sessionStorage.removeItem(KEY); } catch { /* 저장소를 못 쓰는 브라우저 */ }
    return mod;
  } catch (err) {
    let first = false;
    try {
      first = !sessionStorage.getItem(KEY);
      sessionStorage.setItem(KEY, '1');
    } catch { /* 저장소를 못 쓰면 새로고침이 반복될 수 있어 안내만 보여 준다 */ }
    // 브라우저가 잘못 저장해 둔 파일이면 새로 받아 덮어쓴다
    const url = String(err && err.message).match(/https?:\/\/\S+\.js/)?.[0];
    if (url && url.startsWith(window.location.origin)) await fetch(url, { cache: 'reload' }).catch(() => {});
    if (!first) return { default: LoadFail };
    reload();
    return new Promise(() => {});
  }
}

const Game = lazy(() => loadGame(() => import('./StoneMonster2Game')));

const StoneMonster2Loader = () => (
  <Suspense fallback={<p style={{ textAlign: 'center', padding: 60 }}>🥚 돌알을 깨우는 중…</p>}>
    <Game />
  </Suspense>
);

export default StoneMonster2Loader;
