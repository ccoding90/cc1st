// 빌드 때만 쓴다: 주소를 받아 그 화면의 HTML을 돌려준다 (vite.config.js의 seoPages)
import React from 'react';
import { prerenderToNodeStream } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import App from './App';

export async function render(path) {
  const errors = [];
  const { prelude } = await prerenderToNodeStream(
    <React.StrictMode>
      <StaticRouter location={path}>
        <App />
      </StaticRouter>
    </React.StrictMode>,
    { progressiveChunkSize: Infinity, onError: (e) => { errors.push(e?.message || String(e)); } }
  );
  let html = '';
  for await (const chunk of prelude) html += chunk;
  return { html, errors };
}
