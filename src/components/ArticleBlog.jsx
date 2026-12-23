import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import AdSlot from './AdSlot';
import NotFound from './NotFound';
import { articleParagraphs } from '../data/articleHtml';

// 블로그(/blog)와 인사이트(/insight)가 같이 쓰는 글 목록 · 글 본문 화면
// 글마다 주소(/insight/<id>)가 있어서 공유와 검색 노출이 된다

const linkReset = { textDecoration: 'none', color: 'inherit', display: 'block' };

const formatDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-');
  return `${y}년 ${parseInt(m)}월 ${parseInt(d)}일`;
};

const Html = ({ parts }) => (
  <div
    style={{ fontSize: '1rem', lineHeight: '1.95', color: '#333' }}
    dangerouslySetInnerHTML={{ __html: parts.join('') }}
  />
);

export function ArticleDetail({ posts, basePath }) {
  const { postId } = useParams();
  const post = posts.find(p => String(p.id) === postId);

  useEffect(() => { window.scrollTo(0, 0); }, [postId]);

  if (!post) return <NotFound />;

  const related = posts.filter(p => p.id !== post.id).slice(0, 3);
  const parts = articleParagraphs(post);
  const half = Math.ceil(parts.length / 2);

  return (
    <div className="blog-detail animate-in" key={post.id}>
      <Link to={basePath} className="btn-secondary" style={{ display: 'inline-block', textDecoration: 'none', marginBottom: '20px', fontSize: '0.85rem' }}>
        ← 목록으로
      </Link>

      <article className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <img
          src={post.img}
          alt={post.title}
          style={{ width: '100%', height: '280px', objectFit: 'cover' }}
        />
        <div style={{ padding: '24px 24px 0' }}>
          <span style={{
            background: '#f0f4ff',
            color: 'var(--accent-color)',
            fontSize: '0.78rem',
            fontWeight: 700,
            padding: '4px 10px',
            borderRadius: '20px',
            display: 'inline-block',
            marginBottom: '12px',
          }}>
            {post.category}
          </span>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '14px', lineHeight: 1.35, color: 'var(--text-main)' }}>
            {post.title}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', paddingBottom: '16px', borderBottom: '1px solid #eee', marginBottom: '20px' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>📅 {formatDate(post.date)}</span>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>⏱ 읽는 시간 {post.readTime}</span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {post.tags.map(tag => (
                <span key={tag} style={{ fontSize: '0.72rem', background: '#f5f5f5', color: '#666', padding: '2px 8px', borderRadius: '10px' }}>#{tag}</span>
              ))}
            </div>
          </div>
        </div>

        <div style={{ padding: '0 24px 24px' }}>
          <Html parts={parts.slice(0, half)} />
          <AdSlot place="article" />
          <Html parts={parts.slice(half)} />
        </div>
      </article>

      <AdSlot place="article" />

      <div style={{ marginTop: '36px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '16px', color: 'var(--text-main)' }}>관련 아티클</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
          {related.map(p => (
            <Link key={p.id} to={`${basePath}/${p.id}`} className="card" style={{ ...linkReset, padding: 0, overflow: 'hidden' }}>
              <img src={p.img} alt={p.title} style={{ width: '100%', height: '120px', objectFit: 'cover' }} />
              <div style={{ padding: '12px' }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--accent-color)', fontWeight: 700 }}>{p.category}</span>
                <p style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '4px', lineHeight: 1.4 }}>{p.title}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ArticleList({ posts, basePath, heading, lead }) {
  const [featured, ...rest] = posts;

  return (
    <div className="blog-list animate-in">
      <h1 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '4px', textAlign: 'center' }}>
        {heading}
      </h1>
      <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '28px' }}>
        {lead}
      </p>

      {/* 대표 글 */}
      <Link to={`${basePath}/${featured.id}`} className="card" style={{ ...linkReset, padding: 0, overflow: 'hidden', marginBottom: '20px' }}>
        <img src={featured.img} alt={featured.title} style={{ width: '100%', height: '220px', objectFit: 'cover' }} />
        <div style={{ padding: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ background: '#f0f4ff', color: 'var(--accent-color)', fontSize: '0.75rem', fontWeight: 700, padding: '3px 9px', borderRadius: '20px' }}>{featured.category}</span>
            <span style={{ fontSize: '0.75rem', color: '#aaa' }}>{featured.readTime} 읽기</span>
          </div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 900, color: 'var(--text-main)', marginBottom: '8px', lineHeight: 1.35 }}>{featured.title}</h2>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>{featured.summary}</p>
          <p style={{ fontSize: '0.78rem', color: '#bbb', marginTop: '10px' }}>{formatDate(featured.date)}</p>
        </div>
      </Link>

      {/* 나머지 글 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
        {rest.map(post => (
          <Link key={post.id} to={`${basePath}/${post.id}`} className="card" style={{ ...linkReset, padding: 0, overflow: 'hidden' }}>
            <img src={post.img} alt={post.title} style={{ width: '100%', height: '160px', objectFit: 'cover' }} />
            <div style={{ padding: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span style={{ background: '#f0f4ff', color: 'var(--accent-color)', fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: '20px' }}>{post.category}</span>
                <span style={{ fontSize: '0.72rem', color: '#aaa' }}>{post.readTime}</span>
              </div>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px', lineHeight: 1.4 }}>{post.title}</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.5, margin: '0 0 8px' }}>{post.summary}</p>
              <p style={{ fontSize: '0.75rem', color: '#ccc', margin: 0 }}>{formatDate(post.date)}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
