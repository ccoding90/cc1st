// 글 본문(content) → 문단별 HTML. 화면(ArticleBlog.jsx)과 빌드가 같이 쓴다
// 쓰는 법: 빈 줄로 문단을 나눈다. '## 소제목', '- 목록'(줄마다 하나), '1. 순서 목록', '> 강조 상자', '| 표 | 칸 |'(첫 줄이 제목 줄)
// 그 밖의 문단은 그대로 <p>가 되고 <strong>, <a> 같은 태그를 쓸 수 있다
const list = (tag, lines, strip) => `<${tag}>${lines.map((l) => `<li>${l.replace(strip, '')}</li>`).join('')}</${tag}>`;

const table = (lines) => {
  const rows = lines.map((l) => l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
  const [head, ...body] = rows;
  return `<div class="article-table"><table><thead><tr>${head.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
};

export function articleParagraphs(post) {
  return post.content.split('\n\n').map((p) => {
    const t = p.trim();
    if (t.startsWith('<img')) return t;
    if (t.startsWith('## ')) return `<h2>${t.slice(3)}</h2>`;
    const lines = t.split('\n');
    if (lines.every((l) => l.startsWith('- '))) return list('ul', lines, /^- /);
    if (lines.every((l) => /^\d+\. /.test(l))) return list('ol', lines, /^\d+\. /);
    if (lines.every((l) => l.startsWith('|'))) return table(lines);
    if (t.startsWith('> ')) return `<blockquote>${t.slice(2)}</blockquote>`;
    return `<p>${t}</p>`;
  }).concat(post.refs?.length ? [`<section class="article-refs"><h2>참고한 자료</h2><ul>${post.refs.map((r) => `<li>${r}</li>`).join('')}</ul></section>`] : []);
}

// 읽는 시간: 태그를 뺀 글자 수로 계산 (1분에 약 500자)
export function readMinutes(post) {
  return Math.max(1, Math.round(post.content.replace(/<[^>]+>/g, '').length / 500));
}
