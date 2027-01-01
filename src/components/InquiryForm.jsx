import React, { useState } from 'react';

// 문의하기(/inquiry). 내용은 Formspree를 거쳐 운영자 메일로 간다
const TEXT = {
  ko: {
    title: '문의하기',
    desc: '틀린 내용, 오류, 삭제 요청, 제휴 제안을 모두 여기로 보내 주세요.',
    kind: '무엇에 관한 문의인가요?',
    kinds: ['글·테스트의 틀린 내용', '게임·화면 오류', '개인정보·게시글 삭제 요청', '광고·제휴 제안', '그 밖의 이야기'],
    email: '답장 받을 이메일',
    message: '내용',
    placeholder: '어느 페이지의 어떤 부분인지 함께 적어 주시면 더 빨리 확인할 수 있어요.',
    send: '보내기',
    note: '이메일 주소는 답장에만 써요. 비밀번호나 주민등록번호 같은 정보는 적지 마세요. 읽고 답이 필요한 내용에는 이메일로 답해 드려요.',
  },
  en: {
    title: 'Contact us',
    desc: 'Corrections, bug reports, removal requests and partnership ideas are all welcome here.',
    kind: 'What is this about?',
    kinds: ['A mistake in an article or test', 'A game or page error', 'Privacy or post removal', 'Advertising or partnership', 'Something else'],
    email: 'Your email',
    message: 'Message',
    placeholder: 'Please tell us which page and which part you mean.',
    send: 'Send',
    note: 'We use your email only to reply. Please do not include passwords or ID numbers.',
  },
};

export default function InquiryForm() {
  const [lang, setLang] = useState('ko');
  const t = TEXT[lang];
  return (
    <div className="inquiry-page animate-in" lang={lang}>
      <div className="lang-toggle">
        {['ko', 'en'].map((l) => (
          <button key={l} type="button" className={lang === l ? 'active' : ''} aria-pressed={lang === l} onClick={() => setLang(l)}>{l.toUpperCase()}</button>
        ))}
      </div>
      <header className="page-head">
        <h1>{t.title}</h1>
        <p>{t.desc}</p>
      </header>
      <div className="form-container">
        <form action="https://formspree.io/f/xwvwvbqz" method="POST">
          <div className="form-group">
            <label htmlFor="inq-kind">{t.kind}</label>
            <select id="inq-kind" name="kind">{t.kinds.map((k) => <option key={k}>{k}</option>)}</select>
          </div>
          <div className="form-group">
            <label htmlFor="inq-email">{t.email}</label>
            <input id="inq-email" type="email" name="email" required placeholder="example@email.com" autoComplete="email" />
          </div>
          <div className="form-group">
            <label htmlFor="inq-message">{t.message}</label>
            <textarea id="inq-message" name="message" rows="8" required placeholder={t.placeholder}></textarea>
          </div>
          <button type="submit" className="btn-primary">{t.send}</button>
        </form>
      </div>
      <p className="inquiry-note">{t.note}</p>
    </div>
  );
}
