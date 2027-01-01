import React from 'react';
import { ArticleDetail } from './ArticleBlog';
import { BLOG_POSTS } from '../data/blogPosts';

const BlogDetail = () => <ArticleDetail posts={BLOG_POSTS} basePath="/blog" listLabel="MBTI 이야기" />;

export default BlogDetail;
