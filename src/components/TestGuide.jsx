import React from 'react';
import { Link } from 'react-router-dom';
import { TEST_BY_PATH, nextTests } from '../data/testCatalog';
import { articleByPath } from '../data/articleIndex';

export const TestCard = ({ test }) => (
  <Link to={test.path} className="mini-card">
    <span className="mini-card-emoji" aria-hidden="true">{test.emoji}</span>
    <span><strong>{test.title}</strong><small>{test.short}</small></span>
  </Link>
);

export const ReadList = ({ paths }) => (
  <ul className="read-list">
    {paths.map((p) => [p, articleByPath(p)]).filter(([, a]) => a).map(([p, a]) => (
      <li key={p}><Link to={p}>{a.title}</Link><span>{a.summary}</span></li>
    ))}
  </ul>
);

// 테스트 화면 아래에 늘 붙는 안내: 결과 읽는 법 · 자주 묻는 질문 · 이어 읽을 글 · 다른 테스트
export default function TestGuide({ path }) {
  const t = TEST_BY_PATH[path];
  if (!t) return null;
  const quiz = t.kind === 'quiz';
  return (
    <aside className="page-guide">
      <section>
        <h2>{quiz ? '이 퀴즈는요' : '결과를 읽는 법'}</h2>
        {t.about.map((p) => <p key={p}>{p}</p>)}
        {!quiz && <p>문항 {t.count}개, 약 {t.count > 10 ? 3 : 2}분이면 끝나요. 답과 결과는 이 브라우저 안에서만 계산되고 CCGG에 저장되지 않아요.</p>}
      </section>
      <section>
        <h2>자주 묻는 질문</h2>
        {t.faq.map(([q, a]) => (
          <div key={q} className="faq"><h3>{q}</h3><p>{a}</p></div>
        ))}
      </section>
      <section>
        <h2>같이 읽으면 좋은 글</h2>
        <ReadList paths={t.read} />
      </section>
      <section>
        <h2>다음에 해 볼 테스트</h2>
        <div className="mini-grid">{nextTests(path).map((n) => <TestCard key={n.path} test={n} />)}</div>
      </section>
    </aside>
  );
}
