// 화면 파일을 나눠 내려받을 때 쓰는 도우미.
// 새 버전이 올라간 직후에는 옛 파일 주소가 사라져 내려받기가 실패할 수 있다 → 한 번만 새로고침해 새 버전을 받는다
const KEY = 'ccgg_page_reload';

export async function loadPage(load) {
  try {
    const mod = await load();
    try { sessionStorage.removeItem(KEY); } catch { /* 저장소를 못 쓰는 브라우저 */ }
    return mod;
  } catch (err) {
    let first = false;
    try { first = !sessionStorage.getItem(KEY); sessionStorage.setItem(KEY, '1'); } catch { /* 저장소를 못 쓰면 새로고침하지 않는다 */ }
    if (!first) throw err;
    window.location.reload();
    return new Promise(() => {});
  }
}
