// 게임 붙이기 + 전체화면 (React 화면과 단독 HTML 이 함께 쓴다)
//  지원 브라우저는 Fullscreen API, 아이폰 사파리 등은 화면을 꽉 채우는 가상 전체화면
import { createGame } from './game.js';

const FONT_CSS = 'https://cdn.jsdelivr.net/npm/galmuri@2.40.3/dist/galmuri.css'; // 1편과 같은 도트 글꼴 (SIL OFL)
export function mountGame(host, { onShare, instant, unlock } = {}) {
  if (!document.querySelector(`link[href="${FONT_CSS}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONT_CSS; l.onload = () => { for (const w of [400, 700]) document.fonts?.load(`${w} 12px Galmuri11`, '가').catch(() => {}); }; document.head.appendChild(l); }
  const box = document.createElement('div'); const base = { position: 'relative', width: '100%', height: '100%', inset: 'auto', zIndex: 'auto', background: '#1e1426', overflow: 'hidden' };
  Object.assign(box.style, base); host.appendChild(box);
  let full = false, native = false, game = null, oldOverflow = '';
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  function setFull(v) {
    if (v === full) return; full = v;
    if (v) {
      oldOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
      Object.assign(box.style, { position: 'fixed', width: '100%', height: '100dvh', inset: '0', zIndex: '9000' });
      const req = box.requestFullscreen || box.webkitRequestFullscreen;
      if (req) { try { const p = req.call(box); native = true; if (p && p.catch) p.catch(() => { native = false; }); } catch (e) { native = false; } }
    } else {
      document.body.style.overflow = oldOverflow; Object.assign(box.style, base);
      if (fsEl()) { const p = (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); if (p && p.catch) p.catch(() => {}); } native = false;
    }
    game.setFull(v);
  }
  const sync = () => { if (native && full && !fsEl()) { native = false; setFull(false); } };
  document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync);
  game = createGame(box, { onFull: setFull, onShare, instant, unlock });
  return { game, destroy() { setFull(false); document.removeEventListener('fullscreenchange', sync); document.removeEventListener('webkitfullscreenchange', sync); game.destroy(); box.remove(); } };
}
