// 글 목록(본문 제외). 홈·목록·관련 글처럼 제목만 필요한 화면이 쓴다 → 본문까지 내려받지 않아 첫 화면이 가볍다
import INDEX from 'virtual:article-index';

const BY_PATH = new Map(INDEX.map((a) => [a.path, a]));
export const articleByPath = (path) => BY_PATH.get(path);
export const articlesIn = (basePath) => INDEX.filter((a) => a.basePath === basePath);
export const LATEST = [...INDEX].sort((a, b) => b.date.localeCompare(a.date));
export const ARTICLE_META = Object.fromEntries(INDEX.map((a) => [a.path, { title: `${a.title} | CCGG`, description: a.summary }]));
