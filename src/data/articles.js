// 모든 글의 원본 목록 (본문 포함). 빌드와 글 본문 화면에서만 쓴다. 화면 목록은 가벼운 articleIndex.js를 쓸 것
// 새 글은 각 데이터 파일(blogPosts · insightPosts · guidePosts) 맨 위에 추가한다
import { BLOG_POSTS } from './blogPosts.js';
import { INSIGHT_POSTS } from './insightPosts.js';
import { GUIDE_POSTS } from './guidePosts.js';
import { readMinutes } from './articleHtml.js';

export const ARTICLES = [
  ...GUIDE_POSTS.map((post) => ({ basePath: '/guide', post })),
  ...INSIGHT_POSTS.map((post) => ({ basePath: '/insight', post })),
  ...BLOG_POSTS.map((post) => ({ basePath: '/blog', post })),
].map((a) => ({ ...a, path: `${a.basePath}/${a.post.id}` }));

// 본문을 뺀 목록 (vite.config.js가 'virtual:article-index'로 화면에 넘긴다)
export const ARTICLE_INDEX = ARTICLES.map(({ path, basePath, post: { content, refs, ...meta } }) =>
  ({ ...meta, path, basePath, minutes: readMinutes({ content }) }));
