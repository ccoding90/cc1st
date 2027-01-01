import React from 'react';
import { ArticleDetail } from './ArticleBlog';
import { GUIDE_POSTS } from '../data/guidePosts';

const GuideDetail = () => <ArticleDetail posts={GUIDE_POSTS} basePath="/guide" listLabel="게임·테스트 가이드" />;

export default GuideDetail;
