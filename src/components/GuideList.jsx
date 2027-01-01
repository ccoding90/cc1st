import React from 'react';
import { ArticleList } from './ArticleBlog';

export default function GuideList() {
  return (
    <ArticleList
      basePath="/guide"
      heading="게임·테스트 가이드"
      lead="CCGG의 게임 공략과 테스트 채점 방식을 만든 쪽에서 직접 설명해요"
      intro="게임 규칙과 확률, 테스트 점수 계산은 실제 프로그램을 돌려 확인한 숫자예요."
    />
  );
}
