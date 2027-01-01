import React from 'react';
import { Link } from 'react-router-dom';
import { GAMES } from '../data/gameCatalog';
import { COFFEE_GAMES } from './coffee/games';
import { GameCard } from './GameGuide';

const GameHub = () => (
  <div className="animate-in">
    <header className="page-head">
      <h1>게임 센터</h1>
      <p>설치도 로그인도 없이, 누르면 바로 시작하는 게임</p>
    </header>
    <p className="page-intro">혼자 오래 즐기는 도트 게임부터 점심시간에 여럿이 30초 만에 끝내는 내기 게임까지 모두 CCGG가 만들었어요. 게임 화면에는 광고를 넣지 않아요.</p>
    <div className="game-grid">
      {GAMES.map((g) => <GameCard key={g.path} game={g} as="h2" />)}
    </div>

    <section className="home-section">
      <h2 className="section-title">커피내기 {Object.keys(COFFEE_GAMES).length}종 바로 가기</h2>
      <div className="mini-grid">
        {Object.entries(COFFEE_GAMES).map(([id, g]) => {
          const body = (
            <>
              <span className="mini-card-emoji" aria-hidden="true">{g.emoji}</span>
              <span><strong>{g.title}</strong><small>{g.desc}</small></span>
            </>
          );
          // href가 있는 게임은 단독 정적 페이지라 전체 페이지로 이동한다
          return g.href
            ? <a key={id} href={g.href} className="mini-card">{body}</a>
            : <Link key={id} to={g.route || `/coffee-bet/${id}`} className="mini-card">{body}</Link>;
        })}
      </div>
    </section>

    <section className="home-section">
      <h2 className="section-title">공략과 뒷이야기</h2>
      <p className="section-lead">조작이 헷갈리거나 확률이 궁금하다면 <Link to="/guide">게임·테스트 가이드</Link>를 읽어 보세요. 퀴즈를 좋아한다면 <Link to="/year-end-quiz-2026">2026 트렌드 연말고사</Link>도 있어요.</p>
    </section>
  </div>
);

export default GameHub;
