import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import AdSlot from './AdSlot';
import NotFound from './NotFound';
import { articleParagraphs } from '../data/articleHtml';
import { articleByPath, articlesIn } from '../data/articleIndex';
import { TEST_BY_PATH } from '../data/testCatalog';
import { GAME_BY_PATH } from '../data/gameCatalog';

// 블로그(/blog) · 인사이트(/insight) · 가이드(/guide)가 같이 쓰는 글 목록 · 글 본문 화면
// 글마다 주소(/insight/<id>)가 있어서 공유와 검색 노출이 된다

export const formatDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-');
  return `${y}년 ${parseInt(m)}월 ${parseInt(d)}일`;
};

const Html = ({ parts }) => (
  <div className="article-body" dangerouslySetInnerHTML={{ __html: parts.join('') }} />
);

// 글 카드 한 장 (홈 · 목록 · 관련 글 공용)
export function ArticleCard({ post, as: Title = 'h3' }) {
  return (
    <Link to={post.path} className="post-card">
      <img src={post.img} alt="" loading="lazy" width="800" height="420" />
      <span className="post-card-body">
        <span className="post-card-cat">{post.category}</span>
        <Title className="post-card-title">{post.title}</Title>
        <span className="post-card-sum">{post.summary}</span>
        <span className="post-card-date">{formatDate(post.date)} · {post.minutes}분</span>
      </span>
    </Link>
  );
}

export function ArticleDetail({ posts, basePath, listLabel }) {
  const { postId } = useParams();
  const post = posts.find(p => String(p.id) === postId);

  useEffect(() => { window.scrollTo(0, 0); }, [postId]);

  if (!post) return <NotFound />;

  // 태그가 겹치는 글을 먼저, 모자라면 최신 글로 채운다
  const shared = (p) => p.tags.filter((t) => post.tags.includes(t)).length;
  const related = articlesIn(basePath).filter(p => p.id !== post.id).map((p, i) => [p, shared(p) * 100 - i]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([p]) => p);
  const parts = articleParagraphs(post);
  const half = Math.ceil(parts.length / 2);
  const target = post.cta && (TEST_BY_PATH[post.cta] || GAME_BY_PATH[post.cta]);

  return (
    <div className="blog-detail animate-in" key={post.id}>
      <nav className="crumbs" aria-label="현재 위치">
        <Link to="/">홈</Link> › <Link to={basePath}>{listLabel}</Link>
      </nav>

      <article className="article">
        <img className="article-hero" src={post.img} alt="" width="800" height="420" />
        <div className="article-head">
          <span className="post-card-cat">{post.category}</span>
          <h1>{post.title}</h1>
          <p className="article-lead">{post.summary}</p>
          <p className="article-meta">
            {formatDate(post.date)}{post.updated && post.updated !== post.date ? ` · ${formatDate(post.updated)} 고침` : ''} · 읽는 시간 {articleByPath(`${basePath}/${post.id}`)?.minutes}분 · <Link to="/about#how">CCGG</Link>
          </p>
        </div>
        <div className="article-main">
          <Html parts={parts.slice(0, half)} />
          <AdSlot place="article" />
          <Html parts={parts.slice(half)} />
          {target && (
            <Link to={post.cta} className="article-cta">
              <span aria-hidden="true">{target.emoji}</span>
              <span><strong>{target.title}</strong><small>{target.short}</small></span>
              <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </article>

      <AdSlot place="article" />

      <section className="home-section">
        <h2 className="section-title">이어서 읽기</h2>
        <div className="post-grid">
          {related.map(p => <ArticleCard key={p.id} post={p} />)}
        </div>
      </section>
    </div>
  );
}

export function ArticleList({ basePath, heading, lead, intro }) {
  return (
    <div className="blog-list animate-in">
      <header className="page-head">
        <h1>{heading}</h1>
        <p>{lead}</p>
      </header>
      {intro && <p className="page-intro">{intro}</p>}
      <div className="post-grid">
        {articlesIn(basePath).map(post => <ArticleCard key={post.id} post={post} as="h2" />)}
      </div>
    </div>
  );
}
