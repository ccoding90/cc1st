import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="not-found animate-in">
      <div aria-hidden="true">🔍</div>
      <h1>페이지를 찾을 수 없어요</h1>
      <p>주소가 바뀌었거나 삭제된 페이지예요.</p>
      <Link to="/" className="btn-secondary">홈으로 가기 →</Link>
    </div>
  );
}
