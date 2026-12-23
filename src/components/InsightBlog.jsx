import React from 'react';
import { ArticleList } from './ArticleBlog';
import { INSIGHT_POSTS } from '../data/insightPosts';

export default function InsightBlog() {
  return (
    <ArticleList
      posts={INSIGHT_POSTS}
      basePath="/insight"
      heading="심리 인사이트"
      lead="러브 랭귀지, 색채 심리학, 투자 심리학, 스트레스 관리 등 — 나를 이해하는 심층 아티클"
    />
  );
}
