import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { applyTheme } from './lib/theme';
import './i18n';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource-variable/figtree/wght.css';
import './styles/global.css';
import './styles/invitation.css';
import './styles/admin.css';
import './styles/countdown.css';

applyTheme(null);

/*
 * Après un nouveau déploiement, les fichiers JS changent de nom. Une page ouverte avant
 * (ou servie par un ancien cache) réclame alors des fichiers disparus : l'espace organisateurs
 * et l'aperçu, chargés à la demande, ne s'affichaient plus. On recharge une fois la page
 * pour récupérer la nouvelle version (garde-fou : pas plus d'une fois par minute).
 */
window.addEventListener('vite:preloadError', (event) => {
  const KEY = 'faire-part:reloaded-at';
  let last = 0;
  try {
    last = Number(sessionStorage.getItem(KEY) || 0);
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // stockage indisponible (navigation privée) : on tente quand même
  }
  if (Date.now() - last > 60_000) {
    event.preventDefault();
    location.reload();
  }
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>,
);
