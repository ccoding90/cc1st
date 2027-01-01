import React from 'react';
import { ArticleList } from './ArticleBlog';

export default function InsightBlog() {
  return (
    <ArticleList
      basePath="/insight"
      heading="심리 인사이트"
      lead="테스트 뒤에 있는 심리학 이야기를 쉬운 말로"
      intro="널리 알려진 심리 상식 가운데 연구로 확인된 것과 과장된 것을 가려서 소개해요. 글 끝에 참고한 연구와 책을 적어 두었어요."
    />
  );
}
