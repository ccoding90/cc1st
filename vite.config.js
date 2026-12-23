import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { PAGE_META, ARTICLES, SITE_URL, getPageMeta } from './src/data/seoMeta.js';
import { articleParagraphs } from './src/data/articleHtml.js';

const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// index.html의 title · description · canonical · OG · 트위터 태그를 페이지 정보로 교체
function applyMeta(html, { title, description, url }) {
  const t = escapeAttr(title);
  const d = escapeAttr(description);
  return html
    .replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`)
    .replace(/(<meta name="description" content=")[^"]*"/, `$1${d}"`)
    .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${url}"`)
    .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${url}"`)
    .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${t}"`)
    .replace(/(<meta property="og:description" content=")[^"]*"/, `$1${d}"`)
    .replace(/(<meta name="twitter:title" content=")[^"]*"/, `$1${t}"`)
    .replace(/(<meta name="twitter:description" content=")[^"]*"/, `$1${d}"`);
}

// 글 페이지: 자바스크립트를 실행하지 않는 검색·광고 심사 로봇도 본문을 읽도록 noscript로 넣는다
function addArticleBody(html, post) {
  const body = `<article><h1>${escapeAttr(post.title)}</h1><p>${post.date}</p>${articleParagraphs(post).join('')}</article>`;
  return html.replace('<div id="root"></div>', () => `<div id="root"></div>\n    <noscript>${body}</noscript>`);
}

// 빌드 후 주소별 HTML 생성: /mbti → dist/mbti.html (Cloudflare Pages가 /mbti 요청에 이 파일을 응답)
// SPA라서 원래는 모든 주소가 같은 index.html을 받아 카카오톡 미리보기·canonical이 전부 홈으로 나왔음
function seoPages() {
  let outDir;
  return {
    name: 'ccgg-seo-pages',
    apply: 'build',
    configResolved(config) { outDir = config.build.outDir; },
    closeBundle() {
      const indexPath = path.resolve(outDir, 'index.html');
      const base = fs.readFileSync(indexPath, 'utf8');
      // '/'(index.html)는 /trending으로 넘어가므로 canonical을 /trending으로
      fs.writeFileSync(indexPath, applyMeta(base, getPageMeta('/')));
      const articles = new Map(ARTICLES.map(({ path: p, post }) => [p, post]));
      for (const p of Object.keys(PAGE_META)) {
        const file = path.resolve(outDir, `${p.slice(1)}.html`);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        const html = applyMeta(base, getPageMeta(p));
        fs.writeFileSync(file, articles.has(p) ? addArticleBody(html, articles.get(p)) : html);
      }
      // 글 주소를 sitemap.xml에 자동으로 추가 (public/sitemap.xml에는 글을 적지 않아도 됨)
      const sitemapPath = path.resolve(outDir, 'sitemap.xml');
      const entries = ARTICLES.map(({ path: p, post }) =>
        `  <url>\n    <loc>${SITE_URL}${p}</loc>\n    <changefreq>yearly</changefreq>\n    <priority>0.7</priority>\n    <lastmod>${post.date}</lastmod>\n  </url>\n`).join('');
      const sitemap = fs.readFileSync(sitemapPath, 'utf8');
      fs.writeFileSync(sitemapPath, sitemap.replace('</urlset>', () => `${entries}</urlset>`));
      console.log(`[ccgg-seo-pages] ${Object.keys(PAGE_META).length}개 페이지 HTML 생성`);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), seoPages()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-firebase': ['firebase/app', 'firebase/firestore'],
        }
      }
    }
  }
});
