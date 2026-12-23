import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="animate-in" style={{ textAlign: 'center', padding: '60px 20px' }}>
      <div style={{ fontSize: '3rem', marginBottom: '12px' }}>🔍</div>
      <h1 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '8px' }}>페이지를 찾을 수 없어요</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '24px' }}>주소가 바뀌었거나 삭제된 페이지예요.</p>
      <Link to="/trending" className="btn-secondary" style={{ display: 'inline-block', textDecoration: 'none' }}>이달의 테스트 보러 가기 →</Link>
    </div>
  );
}
