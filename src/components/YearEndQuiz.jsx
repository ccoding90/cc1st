import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ShareButtons from './ShareButtons';
import AdSlot from './AdSlot';
import { SUBJECTS, POINTS, TIME_LIMIT, buildExam, gradeOf } from '../data/yearEndQuiz';

const OK = '#2d7a4f';
const NG = '#c0392b';

export default function YearEndQuiz() {
  const [exam, setExam] = useState(null);
  const [index, setIndex] = useState(0);
  const [picks, setPicks] = useState([]);        // 문제별 고른 답 (시간 초과는 null)
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
  const [relaxed, setRelaxed] = useState(false); // 시간 제한 없이 풀기

  useEffect(() => {
    document.title = '2026 트렌드 연말고사 - 올해의 검색어, 나는 몇 점? | CCGG';
  }, []);

  const total = exam ? exam.length : 0;
  const finished = !!exam && index >= total;
  const answered = picks.length > index;

  // 문제별 타이머: 답을 고르면 멈추고, 0초가 되면 시간 초과 처리
  useEffect(() => {
    if (!exam || finished || answered || relaxed) return undefined;
    if (timeLeft <= 0) {
      setPicks((p) => [...p, null]);
      return undefined;
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [exam, finished, answered, relaxed, timeLeft]);

  const start = () => {
    setExam(buildExam(exam ? exam.map((q) => q.id) : []));
    setIndex(0);
    setPicks([]);
    setTimeLeft(TIME_LIMIT);
    window.scrollTo(0, 0);
  };

  const pick = (option) => {
    if (!answered) setPicks([...picks, option]);
  };

  const next = () => {
    setIndex(index + 1);
    setTimeLeft(TIME_LIMIT);
    if (index + 1 >= total) window.scrollTo(0, 0);
  };

  if (!exam) {
    return (
      <div className="test-intro animate-in">
        <h1 className="intro-title">📝 2026 트렌드 연말고사</h1>
        <p className="intro-subtitle">두쫀쿠부터 제미나이까지, 올해를 얼마나 알차게 보냈을까?<br />10문제로 알아보는 나의 2026 트렌드 점수</p>

        <div className="intro-section">
          <h2>어떤 시험인가요?</h2>
          <p>구글이 12월 9일 발표한 대한민국 '2026 올해의 검색어'를 바탕으로 만든 연말 퀴즈예요. 사람들이 올해 무엇을 궁금해했는지 문제로 풀면서 한 해를 돌아볼 수 있어요. 송년회와 직장인 연말 계획 문제는 12월에 나온 설문 결과로 만들었어요.</p>
          <p>문제은행 30문제에서 매번 10문제를 골라 내기 때문에 다시 풀 때마다 시험지가 달라져요.</p>
        </div>

        <div className="intro-section">
          <h2>시험 과목</h2>
          <div className="intro-grid">
            <div className="intro-card"><strong>🍪 먹거리 (2문제)</strong><p>두쫀쿠, 봄동 비빔밥, 피자설기까지 올해의 맛을 떠올려 보세요.</p></div>
            <div className="intro-card"><strong>🐺 밈·캐릭터 (2문제)</strong><p>모두가 뜻을 찾아본 밈과 사랑받은 동물, 캐릭터 이야기입니다.</p></div>
            <div className="intro-card"><strong>🎬 콘텐츠·스포츠 (3문제)</strong><p>영화, 드라마, 게임, 야구와 월드컵까지 올해의 화제작을 모았어요.</p></div>
            <div className="intro-card"><strong>🤖 AI·생활 (3문제)</strong><p>검색어 1위에 오른 AI와 돌아온 공휴일, 요즘 송년회 풍경입니다.</p></div>
          </div>
        </div>

        <div className="intro-section">
          <h2>응시 방법</h2>
          <p>한 문제에 10점, 만점은 100점이에요. 문제마다 {TIME_LIMIT}초 안에 골라 주세요. 답을 고르면 바로 해설이 나오고, 마지막에는 과목별 점수와 오답노트를 볼 수 있어요.</p>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.92rem', color: '#555', cursor: 'pointer' }}>
            <input type="checkbox" checked={relaxed} onChange={(e) => setRelaxed(e.target.checked)} style={{ width: '18px', height: '18px' }} />
            시간 제한 없이 천천히 풀기
          </label>
        </div>

        <button className="btn-start" onClick={start}>
          시험 시작하기 →
        </button>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.78rem', marginTop: '16px', lineHeight: 1.6 }}>
          CCGG가 직접 만든 재미용 퀴즈이며 구글과 제휴한 콘텐츠가 아니에요.
        </p>
      </div>
    );
  }

  if (finished) {
    const isRight = (q, i) => picks[i] === q.answer;
    const score = exam.filter(isRight).length * POINTS;
    const grade = gradeOf(score);
    const wrong = exam.map((q, i) => ({ ...q, pick: picks[i] })).filter((q) => q.pick !== q.answer);

    return (
      <div className="test-wrapper animate-in">
        <h2 className="test-title">📝 2026 트렌드 연말고사</h2>
        <div className="result-card">
          <div className="result-emoji-big">{grade.emoji}</div>
          <h3 className="result-header" style={{ margin: 0 }}>나의 2026 트렌드 점수는</h3>
          <p style={{ fontSize: '3.2rem', fontWeight: 900, color: NG, margin: '6px 0 0', lineHeight: 1.1 }}>
            {score}<span style={{ fontSize: '1.4rem' }}>점</span>
          </p>
          <h2 className="result-type-title" style={{ color: grade.color }}>{grade.title}</h2>
          <p className="result-keyword">{grade.keyword}</p>
          <p className="result-description">{grade.description}</p>

          <div style={{ background: '#f8f9fa', borderRadius: '12px', padding: '16px', marginBottom: '20px', textAlign: 'left' }}>
            <strong style={{ display: 'block', marginBottom: '10px' }}>📊 과목별 성적</strong>
            {Object.entries(SUBJECTS).map(([key, s]) => {
              const right = exam.filter((q, i) => q.subject === key && isRight(q, i)).length;
              return (
                <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '8px 0', fontSize: '0.88rem' }}>
                  <span style={{ width: '118px', flexShrink: 0 }}>{s.emoji} {s.name}</span>
                  <div className="progress-bar" style={{ flex: 1, margin: 0 }}>
                    <div style={{ width: `${(right / s.count) * 100}%` }} />
                  </div>
                  <span style={{ width: '30px', textAlign: 'right', fontWeight: 700 }}>{right}/{s.count}</span>
                </div>
              );
            })}
          </div>

          <div className="result-tip-box">
            <strong>💡 2027년을 위한 한마디</strong>
            <p>{grade.tip}</p>
          </div>

          {wrong.length > 0 && (
            <div style={{ textAlign: 'left', marginBottom: '20px' }}>
              <strong style={{ display: 'block', marginBottom: '10px' }}>✏️ 오답노트</strong>
              {wrong.map((q) => (
                <div key={q.id} style={{ border: '1px solid #eee', borderRadius: '12px', padding: '14px', marginBottom: '10px' }}>
                  <p style={{ margin: '0 0 8px', fontWeight: 700, fontSize: '0.92rem', lineHeight: 1.5 }}>{q.text}</p>
                  <p style={{ margin: '0 0 4px', fontSize: '0.86rem', color: NG }}>내 답: {q.pick ?? '시간 초과'}</p>
                  <p style={{ margin: '0 0 8px', fontSize: '0.86rem', color: OK, fontWeight: 700 }}>정답: {q.answer}</p>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: '#666', lineHeight: 1.6 }}>{q.note}</p>
                </div>
              ))}
            </div>
          )}

          <div className="btn-group">
            <ShareButtons
              shareText={`나의 2026 트렌드 연말고사 점수는 ${score}점! ${grade.emoji} ${grade.title}\n너는 몇 점이야?`}
              shareUrl={window.location.href}
              testTitle={`2026 트렌드 연말고사 ${score}점`}
            />
            <button className="retry-btn" onClick={start}>새 문제로 재시험 🔄</button>
            <Link to="/mbti" className="retry-btn" style={{ textDecoration: 'none', background: '#f0f4ff' }}>내 MBTI 연말 모드 보기 →</Link>
          </div>
          <p style={{ fontSize: '0.76rem', color: '#999', lineHeight: 1.6, margin: '18px 0 0' }}>
            순위는 구글 '2026 올해의 검색어'(대한민국, 2026년 1월 1일~11월 23일 집계) 기준이에요.
          </p>
        </div>
        <AdSlot place="result" />
      </div>
    );
  }

  const q = exam[index];
  const subject = SUBJECTS[q.subject];
  const picked = picks[index];
  const correct = answered && picked === q.answer;

  const optionStyle = (option) => {
    if (!answered) return undefined;
    if (option === q.answer) return { background: '#f0fff4', borderColor: OK, color: OK, fontWeight: 700 };
    if (option === picked) return { background: '#fff4f4', borderColor: NG, color: NG };
    return { opacity: 0.5 };
  };

  return (
    <div className="test-wrapper">
      <h2 className="test-title">📝 2026 트렌드 연말고사</h2>
      <div className="test-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
          <span>{index + 1} / {total} · {subject.emoji} {subject.name}</span>
          <span style={{ fontWeight: 700, color: !relaxed && timeLeft <= 5 ? NG : 'inherit' }}>{relaxed ? '천천히 푸는 중' : `⏱ ${timeLeft}초`}</span>
        </div>
        <div className="progress-bar">
          <div style={relaxed
            ? { width: `${((index + (answered ? 1 : 0)) / total) * 100}%` }
            : { width: `${(timeLeft / TIME_LIMIT) * 100}%`, background: timeLeft <= 5 ? '#e74c3c' : undefined }} />
        </div>
        <h3 className="question-text" style={{ lineHeight: 1.5, wordBreak: 'keep-all' }}>{q.text}</h3>
        <div className="button-group">
          {q.options.map((option) => (
            <button key={option} className="option-btn" disabled={answered} style={{ color: '#262626', ...optionStyle(option) }} onClick={() => pick(option)}>
              {answered && option === q.answer ? '⭕ ' : ''}{answered && option === picked && !correct ? '❌ ' : ''}{option}
            </button>
          ))}
        </div>
        {answered && (
          <div aria-live="polite">
            <div className="result-tip-box" style={{ margin: '14px 0', ...(correct ? { background: '#f0fff4', borderLeftColor: OK } : { background: '#fff8f0', borderLeftColor: '#e67e22' }) }}>
              <strong style={{ color: correct ? OK : '#c0621b' }}>{correct ? '정답이에요! +10점' : picked === null ? '시간 초과예요' : '아쉬워요'}</strong>
              <p>{q.note}</p>
              <p style={{ fontSize: '0.75rem', color: '#999', marginTop: '6px' }}>출처: {q.source}</p>
            </div>
            <button className="btn-primary" onClick={next}>{index + 1 < total ? '다음 문제 →' : '성적표 보기 →'}</button>
          </div>
        )}
      </div>
    </div>
  );
}
