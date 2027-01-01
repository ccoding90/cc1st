import React from 'react';
import { Link } from 'react-router-dom';
import { MONTHLY_TESTS, getCurrentMonthKey, getMonthList } from '../data/monthlyTests';
import { TESTS, TEST_GROUPS, TEST_BY_PATH } from '../data/testCatalog';
import { GAMES, GAME_BY_PATH } from '../data/gameCatalog';
import { LATEST } from '../data/articleIndex';
import { ArticleCard } from './ArticleBlog';
import { GameCard } from './GameGuide';
import { TestCard } from './TestGuide';

// 홈(/) 화면. 이달의 테스트는 monthlyTests.js, 게임은 gameCatalog.js, 새 글은 글 데이터에서 자동으로 바뀐다
const FEATURED = {
  // 홈 맨 위에서 크게 소개할 것. 바꾸고 싶으면 여기만 고치면 된다
  game: '/stone-monster-2',
  test: '/mbti',
};

export default function HomePage() {
  const key = MONTHLY_TESTS[getCurrentMonthKey()] ? getCurrentMonthKey() : getMonthList()[0];
  const month = MONTHLY_TESTS[key];
  const monthName = `${parseInt(key.split('-')[1], 10)}월`;
  const picks = month.tests.filter((t) => t.isAvailable);
  const game = GAME_BY_PATH[FEATURED.game];
  const test = TEST_BY_PATH[FEATURED.test];

  return (
    <div className="home animate-in">
      <section className="home-hero">
        <div className="home-hero-text">
          <p className="home-eyebrow">{month.label} · {month.emoji}</p>
          <h1>오늘의 나를<br />가볍게 알아보는 곳</h1>
          <p>심리 테스트 {TESTS.length}가지와 직접 만든 웹게임을 로그인 없이 무료로 즐기세요. 점수 계산법과 게임 확률도 모두 공개해요.</p>
          <div className="home-hero-btns">
            <Link to={test.path} className="btn-hero">{test.emoji} MBTI 테스트 시작</Link>
            <Link to="/game-hub" className="btn-hero ghost">🎮 게임 하러 가기</Link>
          </div>
        </div>
        <Link to={game.path} className="home-hero-game">
          <img src={game.img} alt="스톤몬스터2 첫 화면. 눈 덮인 숲을 공룡 스톤몬들이 걸어가고 있다" width="960" height="537" />
          <span><b>{game.emoji} {game.title}</b> 방향키와 QWER로 싸우는 실시간 대결이 새로 나왔어요</span>
        </Link>
      </section>

      <section className="home-section">
        <div className="section-head">
          <h2 className="section-title">{monthName}에 해 보기 좋은 테스트</h2>
          <Link to="/trending">지난달까지 보기 →</Link>
        </div>
        <p className="section-lead">{month.description}</p>
        <div className="pick-row">
          {picks.map((t) => (
            <Link key={t.id} to={t.path} className="pick-card">
              <span className="pick-emoji" aria-hidden="true">{t.emoji}</span>
              <h3>{TEST_BY_PATH[t.path]?.title || t.title}</h3>
              <p>{t.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="section-head">
          <h2 className="section-title">새로 올라온 글</h2>
          <span className="section-links"><Link to="/guide">가이드</Link><Link to="/insight">인사이트</Link><Link to="/blog">MBTI</Link></span>
        </div>
        <div className="post-grid">
          {LATEST.slice(0, 6).map((a) => <ArticleCard key={a.path} post={a} />)}
        </div>
      </section>

      <section className="home-section">
        <div className="section-head">
          <h2 className="section-title">잠깐 놀다 갈까요</h2>
          <Link to="/game-hub">게임 모두 보기 →</Link>
        </div>
        <div className="game-grid">
          {GAMES.slice(0, 3).map((g) => <GameCard key={g.path} game={g} />)}
        </div>
      </section>

      <section className="home-section" id="all-tests">
        <h2 className="section-title">심리 테스트 모두 보기</h2>
        {TEST_GROUPS.map((g) => (
          <div key={g.id} className="test-group">
            <h3>{g.emoji} {g.label}</h3>
            <div className="mini-grid">
              {TESTS.filter((t) => t.group === g.id).map((t) => <TestCard key={t.path} test={t} />)}
            </div>
          </div>
        ))}
      </section>

      <section className="home-about">
        <h2>CCGG는 이렇게 만들어요</h2>
        <p>테스트와 게임은 모두 CCGG가 직접 만들어요. 테스트는 진단이 아니라 나를 설명하는 말을 찾는 놀이로 만들고, 글에는 참고한 연구와 자료를 적어요. 틀린 내용을 알려 주시면 확인해서 고쳐요.</p>
        <p><Link to="/about">CCGG 소개</Link><Link to="/guide/how-tests-score">테스트 채점 방식</Link><Link to="/inquiry">문의하기</Link></p>
      </section>
    </div>
  );
}
