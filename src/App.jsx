import React, { useEffect, Suspense, lazy } from 'react';
import { Routes, Route, NavLink, Navigate, Link, useLocation } from 'react-router-dom';
import { getPageMeta } from './data/seoMeta';
import { ARTICLE_META } from './data/articleIndex';
import HomePage from './components/HomePage';
import TrendingTests from './components/TrendingTests';
import GameHub from './components/GameHub';
import NotFound from './components/NotFound';
import TestGuide from './components/TestGuide';
import GameGuide, { CoffeeNote } from './components/GameGuide';
import { loadPage } from './loadPage';

// 홈·목록만 처음에 내려받고, 나머지 화면은 열 때 내려받는다 (첫 화면 속도)
const page = (load) => lazy(() => loadPage(load));
const MbtiTest = page(() => import('./components/MbtiTest'));
const CelebrityTest = page(() => import('./components/CelebrityTest'));
const LoveLanguageTest = page(() => import('./components/LoveLanguageTest'));
const ColorTest = page(() => import('./components/ColorTest'));
const MentalAgeTest = page(() => import('./components/MentalAgeTest'));
const KpopFanTest = page(() => import('./components/KpopFanTest'));
const StressTypeTest = page(() => import('./components/StressTypeTest'));
const InvestmentTypeTest = page(() => import('./components/InvestmentTypeTest'));
const GatsaengTest = page(() => import('./components/GatsaengTest'));
const DatingStyleTest = page(() => import('./components/DatingStyleTest'));
const TravelStyleTest = page(() => import('./components/TravelStyleTest'));
const FeelconomyTest = page(() => import('./components/FeelconomyTest'));
const EmotionTypeTest = page(() => import('./components/EmotionTypeTest'));
const SoccerTypeTest = page(() => import('./components/SoccerTypeTest'));
const Trend2027Test = page(() => import('./components/Trend2027Test'));
const HalloweenTypeTest = page(() => import('./components/HalloweenTypeTest'));
const BoredomTest = page(() => import('./components/BoredomTest'));
const YearEndQuiz = page(() => import('./components/YearEndQuiz'));
const GoalkeeperGame = page(() => import('./components/GoalkeeperGame'));
const ThreeJoGame = page(() => import('./components/ThreeJoGame'));
const StoneMonsterGame = page(() => import('./components/StoneMonsterGame'));
const StoneMonster2Loader = page(() => import('./components/StoneMonster2Loader'));
const CoffeeBetGame = page(() => import('./components/CoffeeBetGame'));
const CoffeeGamePage = page(() => import('./components/CoffeeGamePage'));
const QrDuelGame = page(() => import('./components/QrDuelGame'));
const MbtiBlog = page(() => import('./components/MbtiBlog'));
const InsightBlog = page(() => import('./components/InsightBlog'));
const GuideList = page(() => import('./components/GuideList'));
const BlogDetail = page(() => import('./components/BlogDetail'));
const InsightDetail = page(() => import('./components/InsightDetail'));
const GuideDetail = page(() => import('./components/GuideDetail'));
const NovelPage = page(() => import('./components/NovelPage'));
const Board = page(() => import('./components/Board'));
const InquiryForm = page(() => import('./components/InquiryForm'));
const AboutPage = page(() => import('./components/AboutPage'));
const PrivacyPolicy = page(() => import('./components/PrivacyPolicy'));

// 심리테스트: 주소 · 화면 · 바깥 틀
const TEST_ROUTES = [
  ['/mbti', MbtiTest], ['/celebrity', CelebrityTest, 'celeb-wrapper'], ['/love-language', LoveLanguageTest], ['/color-test', ColorTest],
  ['/mental-age', MentalAgeTest], ['/kpop-fan', KpopFanTest], ['/stress-type', StressTypeTest], ['/investment-type', InvestmentTypeTest],
  ['/gatsaeng-test', GatsaengTest], ['/dating-style', DatingStyleTest], ['/travel-style', TravelStyleTest], ['/feelconomy-type', FeelconomyTest],
  ['/emotion-type', EmotionTypeTest], ['/soccer-type', SoccerTypeTest], ['/trend-2027', Trend2027Test], ['/halloween-type', HalloweenTypeTest],
  ['/boredom-test', BoredomTest], ['/year-end-quiz-2026', YearEndQuiz],
];

// 게임: 화면 아래에 게임 안내(GameGuide)가 붙는다
const GAME_ROUTES = [
  ['/goalkeeper-game', GoalkeeperGame], ['/three-jo-game', ThreeJoGame], ['/stone-monster', StoneMonsterGame],
  ['/stone-monster-2', StoneMonster2Loader], ['/coffee-bet', CoffeeBetGame],
];

// 넓게 쓰는 화면 (나머지는 600px)
const WIDE = /^\/($|trending|game-hub|(blog|insight|guide)$)/;

// 화면 이동 시 제목 · description · canonical · OG를 현재 페이지 정보로 갱신 (src/data/seoMeta.js)
const setTag = (selector, attr, value) => {
  const el = document.head.querySelector(selector);
  if (el) el.setAttribute(attr, value);
};

const SeoManager = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = getPageMeta(pathname, ARTICLE_META);
    if (!meta) { document.title = '페이지를 찾을 수 없어요 | CCGG'; return; }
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

// 다른 화면으로 옮겨 가면 맨 위부터 보여 준다 (#주소가 있으면 그 자리로)
const ScrollManager = () => {
  const { pathname, hash } = useLocation();
  const first = React.useRef(true);
  useEffect(() => {
    if (hash) { document.getElementById(hash.slice(1))?.scrollIntoView(); return; }
    if (first.current) { first.current = false; return; }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
};

const NAV = [
  ['/trending', '테스트'], ['/game-hub', '게임'], ['/blog', 'MBTI'], ['/insight', '인사이트'], ['/guide', '가이드'], ['/about', '소개'],
];

const Wrap = ({ as, children }) => <div className={as}>{children}</div>;
const Loading = () => <p className="page-loading" role="status">불러오는 중이에요…</p>;

// 라우터는 main.jsx(브라우저)와 prerender.jsx(빌드)에서 감싼다
const App = () => {
  const { pathname } = useLocation();
  return (
    <>
      <SeoManager />
      <ScrollManager />
      <div className="app-container">
        <a href="#main" className="skip-link">본문으로 건너뛰기</a>
        <nav className="navbar" aria-label="주 메뉴">
          <Link to="/" className="nav-brand">CCGG</Link>
          <div className="nav-links">
            {NAV.map(([to, label]) => (
              <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}>{label}</NavLink>
            ))}
          </div>
        </nav>

        <main id="main" className={WIDE.test(pathname) ? 'main-content wide' : 'main-content'}>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/trending" element={<TrendingTests />} />
              {TEST_ROUTES.map(([path, Test, wrapper = 'mbti-wrapper']) => (
                <Route key={path} path={path} element={<><Wrap as={wrapper}><Test /></Wrap><TestGuide path={path} /></>} />
              ))}
              {/* 게임 */}
              <Route path="/game-hub" element={<GameHub />} />
              {GAME_ROUTES.map(([path, Game]) => (
                <Route key={path} path={path} element={<><Suspense fallback={<Loading />}><Game /></Suspense><GameGuide path={path} /></>} />
              ))}
              <Route path="/coffee-bet/qr" element={<><QrDuelGame /><CoffeeNote id="qr" /></>} />
              <Route path="/coffee-bet/:gameId" element={<><CoffeeGamePage /><CoffeeNote /></>} />
              <Route path="/dodge-game" element={<Navigate to="/game-hub" replace />} />
              {/* 글 */}
              <Route path="/blog" element={<MbtiBlog />} />
              <Route path="/blog/:postId" element={<BlogDetail />} />
              <Route path="/insight" element={<InsightBlog />} />
              <Route path="/insight/:postId" element={<InsightDetail />} />
              <Route path="/guide" element={<GuideList />} />
              <Route path="/guide/:postId" element={<GuideDetail />} />
              {/* 커뮤니티 · 정보 */}
              <Route path="/novel" element={<Wrap as="feed-wrapper"><NovelPage /></Wrap>} />
              <Route path="/board" element={<Wrap as="feed-wrapper"><Board /></Wrap>} />
              <Route path="/inquiry" element={<Wrap as="contact-wrapper"><InquiryForm /></Wrap>} />
              <Route path="/about" element={<Wrap as="info-wrapper"><AboutPage /></Wrap>} />
              <Route path="/privacy" element={<Wrap as="info-wrapper"><PrivacyPolicy /></Wrap>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>

        <footer className="app-footer">
          <div className="footer-links">
            <Link to="/about">소개</Link>
            <Link to="/about#how">콘텐츠 기준</Link>
            <Link to="/board">게시판</Link>
            <Link to="/inquiry">문의하기</Link>
            <Link to="/privacy">개인정보처리방침</Link>
            <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">광고 설정</a>
          </div>
          <p>© 2027 CCGG</p>
          <p className="footer-disclaimer">테스트 결과는 재미와 자기 이해를 위한 참고용이며 전문적인 심리 진단을 대신하지 않아요.</p>
        </footer>
      </div>
    </>
  );
};

export default App;
