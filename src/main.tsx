import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-800.css';
import '@fontsource/inter/latin-900.css';
import './ui/styles.css';
import { registerSW } from 'virtual:pwa-register';
import { App } from './ui/App';
import { requestPersistence } from './data/db';

registerSW({ immediate: true });
requestPersistence();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
