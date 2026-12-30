import React from 'react';
import { Link } from 'react-router-dom';
import { COFFEE_GAMES } from './coffee/games';

const GameHub = () => {
  return (
    <div style={{ padding: '40px 20px', textAlign: 'center', background: '#f5f5f5', minHeight: '80vh' }}>
      <h1 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '30px' }}>게임 센터</h1>
      <div style={{ display: 'grid', gap: '20px', maxWidth: '400px', margin: '0 auto' }}>
        <Link to="/stone-monster" style={{ ...gameButtonStyle, background: '#2a1e2e', color: '#ffd166' }}>
          🦖 스톤몬스터 <span style={{ fontSize: 12, color: '#ff8a8a' }}>포식 진화 RPG</span>
        </Link>
        <Link to="/stone-monster-2" style={{ ...gameButtonStyle, background: '#1f5a50', color: '#ffe8b0' }}>
          🦕 스톤몬스터2 <span style={{ fontSize: 12, color: '#8af0d0' }}>NEW · 6탄 + 배틀로얄</span>
        </Link>
        <Link to="/year-end-quiz-2026" style={gameButtonStyle}>
          📝 2026 트렌드 연말고사 <span style={{ fontSize: 12, color: '#c0392b' }}>NEW · 10문제 퀴즈</span>
        </Link>
        <Link to="/goalkeeper-game" style={gameButtonStyle}>
          🧤 월드컵 골키퍼 챌린지
        </Link>
        <Link to="/three-jo-game" style={gameButtonStyle}>
          🏹 쓰리조 (Three Jo) 챌린지
        </Link>
        <Link to="/coffee-bet" style={gameButtonStyle}>
          ☕ 점심 커피내기 랜덤 게임 {Object.keys(COFFEE_GAMES).length}종
        </Link>
      </div>
    </div>
  );
};

const gameButtonStyle = {
  display: 'block',
  padding: '20px',
  fontSize: '18px',
  fontWeight: 700,
  textDecoration: 'none',
  background: '#fff',
  borderRadius: '12px',
  color: '#333',
  boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
};

export default GameHub;
