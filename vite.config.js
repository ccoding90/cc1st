import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { PAGE_META, getPageMeta } from './src/data/seoMeta.js';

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
      for (const p of Object.keys(PAGE_META)) {
        const file = path.resolve(outDir, `${p.slice(1)}.html`);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, applyMeta(base, getPageMeta(p)));
      }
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
