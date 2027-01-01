import React from 'react';
import { ArticleDetail } from './ArticleBlog';
import { INSIGHT_POSTS } from '../data/insightPosts';

const InsightDetail = () => <ArticleDetail posts={INSIGHT_POSTS} basePath="/insight" listLabel="심리 인사이트" />;

export default InsightDetail;
