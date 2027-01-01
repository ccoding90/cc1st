import { defineConfig, build } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { PAGE_META, SITE_URL, getPageMeta } from './src/data/seoMeta.js';
import { ARTICLES, ARTICLE_INDEX } from './src/data/articles.js';

const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const ARTICLE_META = Object.fromEntries(ARTICLES.map(({ path: p, post }) => [p, { title: `${post.title} | CCGG`, description: post.summary }]));

// 아직 내용이 없거나 이용자가 쓰는 화면: 주소는 그대로 열리지만 검색·심사 대상에서는 뺀다 (sitemap에도 없음)
const NOINDEX = ['/novel', '/board'];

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

// 글 페이지의 구조화 데이터 (제목 · 날짜 · 펴낸 곳)
function articleJsonLd(post, url) {
  const data = {
    '@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: post.summary, inLanguage: 'ko-KR',
    datePublished: post.date, dateModified: post.updated || post.date, mainEntityOfPage: url,
    image: post.img.startsWith('/') ? SITE_URL + post.img : post.img,
    author: { '@type': 'Organization', name: 'CCGG', url: `${SITE_URL}/about` }, publisher: { '@type': 'Organization', name: 'CCGG', url: SITE_URL },
  };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

// 글 목록을 본문 없이 화면에 넘긴다 (src/data/articleIndex.js)
function articleIndex() {
  const id = 'virtual:article-index';
  return {
    name: 'ccgg-article-index',
    resolveId: (s) => (s === id ? `\0${id}` : null),
    load: (s) => (s === `\0${id}` ? `export default ${JSON.stringify(ARTICLE_INDEX)};` : null),
  };
}

// 미리 그릴 때는 Firebase에 연결하지 않도록 빈 껍데기로 바꾼다
function stubFirebase() {
  const names = ['initializeApp', 'getFirestore', 'connectFirestoreEmulator', 'collection', 'addDoc', 'query', 'orderBy', 'onSnapshot', 'serverTimestamp', 'doc', 'getDoc', 'getDocs', 'setDoc', 'deleteDoc', 'updateDoc', 'increment', 'writeBatch', 'limit', 'where', 'runTransaction', 'deleteField', 'arrayUnion', 'Timestamp', 'getCountFromServer', 'startAfter'];
  return {
    name: 'ccgg-stub-firebase',
    enforce: 'pre',
    resolveId: (s) => (s.startsWith('firebase/') ? '\0firebase-stub' : null),
    load: (s) => (s === '\0firebase-stub' ? names.map((n) => `export const ${n} = () => ({});`).join('\n') : null),
  };
}

// 빌드 후 주소별 HTML 생성: /mbti → dist/mbti.html (Cloudflare Pages가 /mbti 요청에 이 파일을 응답)
// 화면을 미리 그려 넣어서, 자바스크립트를 실행하지 않는 검색·심사 로봇도 방문자가 보는 것과 같은 내용을 읽는다
function seoPages() {
  let outDir;
  return {
    name: 'ccgg-seo-pages',
    apply: 'build',
    configResolved(config) { outDir = path.resolve(config.root, config.build.outDir); },
    async closeBundle() {
      const tmp = fs.mkdtempSync(path.join(process.cwd(), 'node_modules', '.ccgg-prerender-'));
      try {
        await build({
          configFile: false, logLevel: 'error', plugins: [stubFirebase(), react(), articleIndex()],
          build: { ssr: 'src/prerender.jsx', outDir: tmp, emptyOutDir: true, copyPublicDir: false, rollupOptions: { output: { entryFileNames: 'prerender.mjs' } } },
        });
        const { render } = await import(pathToFileURL(path.join(tmp, 'prerender.mjs')).href);
        const base = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
        const posts = new Map(ARTICLES.map(({ path: p, post }) => [p, post]));
        const write = async (p, file, meta) => {
          const { html, errors } = await render(p);
          let out = applyMeta(base, meta).replace('<div id="root"></div>', () => `<div id="root">${html}</div>`);
          if (posts.has(p)) out = out.replace('</head>', () => `${articleJsonLd(posts.get(p), meta.url)}\n</head>`);
          if (NOINDEX.includes(p) || p === '/404') out = out.replace('content="index, follow"', 'content="noindex, follow"');
          const full = path.join(outDir, file);
          fs.mkdirSync(path.dirname(full), { recursive: true });
          fs.writeFileSync(full, out);
          return errors;
        };
        const paths = [...Object.keys(PAGE_META), ...posts.keys()];
        for (const p of paths) {
          const errors = await write(p, p === '/' ? 'index.html' : `${p.slice(1)}.html`, getPageMeta(p, ARTICLE_META));
          if (errors.length) console.log(`[ccgg-seo-pages] ${p}: 브라우저에서 그리는 부분이 있음 (${errors[0].slice(0, 80)})`);
        }
        // 없는 주소는 404.html로 응답한다 (예전에는 홈 화면이 200으로 나와 검색 로봇이 같은 페이지로 봤음)
        await write('/404', '404.html', { title: '페이지를 찾을 수 없어요 | CCGG', description: '주소가 바뀌었거나 없는 페이지예요.', url: `${SITE_URL}/404` });

        // 글 주소를 sitemap.xml에 자동으로 추가 (public/sitemap.xml에는 글을 적지 않아도 됨)
        const sitemapPath = path.join(outDir, 'sitemap.xml');
        const entries = ARTICLES.map(({ path: p, post }) =>
          `  <url>\n    <loc>${SITE_URL}${p}</loc>\n    <lastmod>${post.updated || post.date}</lastmod>\n  </url>\n`).join('');
        fs.writeFileSync(sitemapPath, fs.readFileSync(sitemapPath, 'utf8').replace('</urlset>', () => `${entries}</urlset>`));
        console.log(`[ccgg-seo-pages] ${paths.length}개 페이지를 미리 그림`);
      } finally {
        fs.rmSync(tmp, { recursive: true, force: true });
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), articleIndex(), seoPages()],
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
