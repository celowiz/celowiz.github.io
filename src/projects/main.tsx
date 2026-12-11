import React from 'react';
import ReactDOM from 'react-dom/client';
import '../index.css';
import '../i18n';
import { scheduleGtagScriptLoad } from '../lib/analytics.mjs';
import ProjectsPage from './ProjectsPage';

scheduleGtagScriptLoad();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Cache offline é opcional.
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ProjectsPage />
  </React.StrictMode>,
);
