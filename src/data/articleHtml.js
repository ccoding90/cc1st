// 글 본문(content) → 문단별 HTML. 화면(ArticleBlog.jsx)과 빌드(vite.config.js)가 같이 쓴다
export function articleParagraphs(post) {
  return post.content.split('\n\n').map((p) => {
    const t = p.trim();
    return t.startsWith('<img') ? t : `<p style="margin-bottom:1.3em">${t}</p>`;
  });
}
