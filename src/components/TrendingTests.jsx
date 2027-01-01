import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MONTHLY_TESTS, getCurrentMonthKey, getMonthList } from '../data/monthlyTests';
import { TESTS, TEST_GROUPS } from '../data/testCatalog';
import { TestCard } from './TestGuide';

export default function TrendingTests() {
  const monthList = getMonthList();
  const currentMonthKey = getCurrentMonthKey();

  // 현재 달 데이터가 있으면 현재 달, 없으면 가장 최신 달을 기본으로
  const defaultTab = MONTHLY_TESTS[currentMonthKey] ? currentMonthKey : monthList[0];
  const [activeTab, setActiveTab] = useState(defaultTab);
  const activeData = MONTHLY_TESTS[activeTab];
  // 아직 만들지 않은 테스트(isAvailable: false)는 빈 카드가 되므로 보여 주지 않는다
  const tests = activeData.tests.filter((t) => t.isAvailable);

  return (
    <div className="trending-wrapper animate-in">
      <header className="page-head">
        <h1>이달의 테스트</h1>
        <p>달마다 그 계절에 어울리는 테스트를 골라 소개해요</p>
      </header>

      {/* 월 탭 */}
      <div className="month-tabs">
        {monthList.map((key) => (
          <button
            key={key}
            className={`month-tab ${activeTab === key ? 'active' : ''}`}
            aria-pressed={activeTab === key}
            onClick={() => setActiveTab(key)}
          >
            {MONTHLY_TESTS[key].emoji} {MONTHLY_TESTS[key].label}
          </button>
        ))}
      </div>

      <p className="month-description">{activeData.description}</p>

      <div className="test-grid">
        {tests.map((test) => (
          <div key={test.id} className="trending-test-card">
            <div className="card-badges">
              <span className="rank-badge">추천 {test.searchRank}</span>
              {test.isNew && <span className="rank-badge new-badge">이달의 새 추천</span>}
            </div>
            <div className="test-card-emoji">{test.emoji}</div>
            <h2 className="test-card-title">{test.title}</h2>
            <p className="test-card-desc">{test.description}</p>
            <div className="test-tags">
              {test.tags.map((tag) => <span key={tag} className="test-tag">#{tag}</span>)}
            </div>
            <Link className="btn-test" to={test.path}>{test.path === '/coffee-bet' || test.path.includes('game') || test.path.includes('monster') ? '게임 하기' : '테스트 하기'} →</Link>
          </div>
        ))}
      </div>

      <p className="trending-footer-note">
        💡 <strong>고르는 기준:</strong> {activeData.basis || '그달의 계절과 행사, 검색 흐름을 참고해 골랐어요. 번호는 추천 순서예요.'}
      </p>

      <section className="home-section" id="all-tests">
        <h2 className="section-title">전체 테스트 {TESTS.length}가지</h2>
        {TEST_GROUPS.map((g) => (
          <div key={g.id} className="test-group">
            <h3>{g.emoji} {g.label}</h3>
            <div className="mini-grid">
              {TESTS.filter((t) => t.group === g.id).map((t) => <TestCard key={t.path} test={t} />)}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
