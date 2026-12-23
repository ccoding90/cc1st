import React from 'react';
import { ArticleList } from './ArticleBlog';
import { BLOG_POSTS } from '../data/blogPosts';

export default function MbtiBlog() {
  return (
    <ArticleList
      posts={BLOG_POSTS}
      basePath="/blog"
      heading="MBTI 인사이트"
      lead="E·I·S·N·T·F·J·P — MBTI 16유형의 모든 것을 깊게 파헤칩니다"
    />
  );
}
