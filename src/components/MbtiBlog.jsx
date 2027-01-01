import React from 'react';
import { ArticleList } from './ArticleBlog';

export default function MbtiBlog() {
  return (
    <ArticleList
      basePath="/blog"
      heading="MBTI 이야기"
      lead="네 글자로 나와 주변 사람을 조금 더 너그럽게 이해하는 글"
      intro="유형별 생활 이야기와 함께, MBTI로 알 수 있는 것과 알 수 없는 것을 나눠 적어요. 처음이라면 'MBTI란 무엇인가'와 '7가지 오해'부터 읽어 보세요."
    />
  );
}
