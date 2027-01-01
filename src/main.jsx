import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';

const root = document.getElementById('root');
const app = (
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

// 빌드 때 미리 그려 둔 화면이 있으면 이어받고(깜빡임 없음), 개발 서버처럼 비어 있으면 새로 그린다
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
