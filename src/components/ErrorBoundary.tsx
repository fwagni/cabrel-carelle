import { Component, type ErrorInfo, type ReactNode } from 'react';

/**
 * Filet de sécurité : au lieu d'une page blanche, une erreur d'affichage montre un message,
 * le détail technique (à transmettre au développeur) et un bouton qui répare les causes
 * propres à la production : ancien service worker et anciens fichiers gardés en cache.
 */
interface State {
  error: Error | null;
}

export async function resetCachesAndReload() {
  try {
    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } finally {
    // Paramètre ajouté pour contourner tout cache intermédiaire de la page.
    const u = new URL(location.href);
    u.searchParams.set('r', Date.now().toString(36));
    location.replace(u.toString());
  }
}

export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[faire-part] Erreur d’affichage :', error, info.componentStack);
    // Fichier d'une ancienne version introuvable : réparation automatique, une seule fois.
    if (/dynamically imported module|Importing a module script failed|error loading dynamically|MIME type/i.test(error.message)) {
      try {
        if (!sessionStorage.getItem('faire-part:repaired')) {
          sessionStorage.setItem('faire-part:repaired', '1');
          void resetCachesAndReload();
        }
      } catch {
        // stockage indisponible : on laisse le bouton
      }
    }
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const en = /^en\b/i.test(navigator.language) && !location.pathname.startsWith('/admin');
    return (
      <div className="crash" role="alert">
        <div className="crash__card">
          <h1>{en ? 'Something went wrong' : 'Un problème d’affichage est survenu'}</h1>
          <p>
            {en
              ? 'Tap the button below to repair and reload the page.'
              : 'Touchez le bouton ci-dessous pour réparer et recharger la page.'}
          </p>
          <button className="crash__btn" onClick={() => void resetCachesAndReload()}>
            {en ? 'Repair and reload' : 'Réparer et recharger'}
          </button>
          <details className="crash__details">
            <summary>{en ? 'Technical details' : 'Détail technique'}</summary>
            <pre>
              {error.name}: {error.message}
              {'\n'}
              {location.pathname} · {navigator.userAgent}
            </pre>
          </details>
        </div>
      </div>
    );
  }
}
