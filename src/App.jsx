import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, Navigate, Link, useLocation } from 'react-router-dom';
import { getPageMeta } from './data/seoMeta';
import MbtiTest from './components/MbtiTest';
import InquiryForm from './components/InquiryForm';
import Board from './components/Board';
import MbtiBlog from './components/MbtiBlog';
import InsightBlog from './components/InsightBlog';
import CelebrityTest from './components/CelebrityTest';
import TrendingTests from './components/TrendingTests';
import LoveLanguageTest from './components/LoveLanguageTest';
import ColorTest from './components/ColorTest';
import MentalAgeTest from './components/MentalAgeTest';
import KpopFanTest from './components/KpopFanTest';
import StressTypeTest from './components/StressTypeTest';
import InvestmentTypeTest from './components/InvestmentTypeTest';
import GatsaengTest from './components/GatsaengTest';
import DatingStyleTest from './components/DatingStyleTest';
import TravelStyleTest from './components/TravelStyleTest';
import FeelconomyTest from './components/FeelconomyTest';
import EmotionTypeTest from './components/EmotionTypeTest';
import GoalkeeperGame from './components/GoalkeeperGame';
import ThreeJoGame from './components/ThreeJoGame';
import StoneMonsterGame from './components/StoneMonsterGame';
import CoffeeBetGame from './components/CoffeeBetGame';
import CoffeeGamePage from './components/CoffeeGamePage';
import QrDuelGame from './components/QrDuelGame';
import GameHub from './components/GameHub';
import SoccerTypeTest from './components/SoccerTypeTest';
import Trend2027Test from './components/Trend2027Test';
import HalloweenTypeTest from './components/HalloweenTypeTest';
import BoredomTest from './components/BoredomTest';
import YearEndQuiz from './components/YearEndQuiz';
import NovelPage from './components/NovelPage';
import AboutPage from './components/AboutPage';
import PrivacyPolicy from './components/PrivacyPolicy';
import { ArticleDetail } from './components/ArticleBlog';
import NotFound from './components/NotFound';
import { INSIGHT_POSTS } from './data/insightPosts';
import { BLOG_POSTS } from './data/blogPosts';

// 게임 코드가 커서 들어갈 때만 내려받는다
const StoneMonster2Game = lazy(() => import('./components/StoneMonster2Game'));

// 화면 이동 시 제목 · description · canonical · OG를 현재 페이지 정보로 갱신 (src/data/seoMeta.js)
const setTag = (selector, attr, value) => {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
};

const SeoManager = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = getPageMeta(pathname);
    if (!meta) return;
    document.title = meta.title;
    setTag('meta[name="description"]', 'content', meta.description);
    setTag('link[rel="canonical"]', 'href', meta.url);
    setTag('meta[property="og:url"]', 'content', meta.url);
    setTag('meta[property="og:title"]', 'content', meta.title);
    setTag('meta[property="og:description"]', 'content', meta.description);
    setTag('meta[name="twitter:title"]', 'content', meta.title);
    setTag('meta[name="twitter:description"]', 'content', meta.description);
  }, [pathname]);
  return null;
};

const App = () => {
  return (
    <Router>
      <SeoManager />
      <div className="app-container">
        <nav className="navbar">
          <Link to="/" className="nav-brand" style={{ textDecoration: 'none' }}>CCGG</Link>
          <div className="nav-links">
            <NavLink to="/trending" className={({ isActive }) => isActive ? "nav-item active nav-highlight" : "nav-item nav-highlight"}>🔥 이달의 테스트</NavLink>
            <NavLink to="/mbti" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>MBTI</NavLink>
            <NavLink to="/celebrity" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>이상형</NavLink>
            <NavLink to="/blog" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>블로그</NavLink>
            <NavLink to="/insight" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>인사이트</NavLink>
            <NavLink to="/novel" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>웹소설</NavLink>
            <NavLink to="/game-hub" className={({ isActive }) => isActive ? "nav-item active nav-highlight" : "nav-item nav-highlight"}>⚽ 게임</NavLink>
            <NavLink to="/board" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>게시판</NavLink>
            <NavLink to="/inquiry" className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}>제휴 문의</NavLink>
          </div>
        </nav>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<Navigate to="/trending" replace />} />
            {/* 이달의 테스트 허브 */}
            <Route path="/trending" element={<div className="trending-page-wrapper"><TrendingTests /></div>} />
            {/* 기존 테스트 */}
            <Route path="/mbti" element={<div className="mbti-wrapper"><MbtiTest /></div>} />
            <Route path="/celebrity" element={<div className="celeb-wrapper"><CelebrityTest /></div>} />
            {/* 신규 테스트 */}
            <Route path="/love-language" element={<div className="mbti-wrapper"><LoveLanguageTest /></div>} />
            <Route path="/color-test" element={<div className="mbti-wrapper"><ColorTest /></div>} />
            <Route path="/mental-age" element={<div className="mbti-wrapper"><MentalAgeTest /></div>} />
            <Route path="/kpop-fan" element={<div className="mbti-wrapper"><KpopFanTest /></div>} />
            <Route path="/stress-type" element={<div className="mbti-wrapper"><StressTypeTest /></div>} />
            {/* 4월 신규 테스트 */}
            <Route path="/investment-type" element={<div className="mbti-wrapper"><InvestmentTypeTest /></div>} />
            <Route path="/gatsaeng-test" element={<div className="mbti-wrapper"><GatsaengTest /></div>} />
            <Route path="/dating-style" element={<div className="mbti-wrapper"><DatingStyleTest /></div>} />
            {/* 6월 신규 - 게임 허브 */}
            <Route path="/game-hub" element={<GameHub />} />
            <Route path="/goalkeeper-game" element={<GoalkeeperGame />} />
            <Route path="/three-jo-game" element={<ThreeJoGame />} />
            <Route path="/stone-monster" element={<StoneMonsterGame />} />
            <Route path="/stone-monster-2" element={<Suspense fallback={<p style={{ textAlign: 'center', padding: 60 }}>🥚 돌알을 깨우는 중…</p>}><StoneMonster2Game /></Suspense>} />
            <Route path="/coffee-bet" element={<CoffeeBetGame />} />
            <Route path="/coffee-bet/qr" element={<QrDuelGame />} />
            <Route path="/coffee-bet/:gameId" element={<CoffeeGamePage />} />
            <Route path="/dodge-game" element={<Navigate to="/game-hub" replace />} />
            <Route path="/soccer-type" element={<div className="mbti-wrapper"><SoccerTypeTest /></div>} />
            {/* 5월 신규 테스트 */}
            <Route path="/travel-style" element={<div className="mbti-wrapper"><TravelStyleTest /></div>} />
            <Route path="/feelconomy-type" element={<div className="mbti-wrapper"><FeelconomyTest /></div>} />
            <Route path="/emotion-type" element={<div className="mbti-wrapper"><EmotionTypeTest /></div>} />
            {/* 10월 신규 테스트 */}
            <Route path="/trend-2027" element={<div className="mbti-wrapper"><Trend2027Test /></div>} />
            <Route path="/halloween-type" element={<div className="mbti-wrapper"><HalloweenTypeTest /></div>} />
            <Route path="/boredom-test" element={<div className="mbti-wrapper"><BoredomTest /></div>} />
            {/* 12월 신규 - 연말 퀴즈 */}
            <Route path="/year-end-quiz-2026" element={<div className="mbti-wrapper"><YearEndQuiz /></div>} />
            {/* 블로그 & 커뮤니티 */}
            <Route path="/blog" element={<div className="blog-wrapper"><MbtiBlog /></div>} />
            <Route path="/blog/:postId" element={<div className="blog-wrapper"><ArticleDetail posts={BLOG_POSTS} basePath="/blog" /></div>} />
            <Route path="/insight" element={<div className="blog-wrapper"><InsightBlog /></div>} />
            <Route path="/insight/:postId" element={<div className="blog-wrapper"><ArticleDetail posts={INSIGHT_POSTS} basePath="/insight" /></div>} />
            <Route path="/novel" element={<div className="feed-wrapper"><NovelPage /></div>} />
            <Route path="/board" element={<div className="feed-wrapper"><Board /></div>} />
            <Route path="/inquiry" element={<div className="contact-wrapper"><InquiryForm /></div>} />
            {/* 정보 페이지 */}
            <Route path="/about" element={<div className="info-wrapper"><AboutPage /></div>} />
            <Route path="/privacy" element={<div className="info-wrapper"><PrivacyPolicy /></div>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        <footer className="app-footer">
          <div className="footer-links">
            <Link to="/about">소개</Link>
            <Link to="/privacy">개인정보처리방침</Link>
            <Link to="/inquiry">문의하기</Link>
            <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">광고 설정</a>
          </div>
          <p>© 2026 CCGG • All rights reserved</p>
          <p className="footer-disclaimer">본 사이트의 테스트 결과는 참고용이며 전문적인 심리 진단을 대체하지 않습니다.</p>
        </footer>
      </div>
    </Router>
  );
};

export default App;
