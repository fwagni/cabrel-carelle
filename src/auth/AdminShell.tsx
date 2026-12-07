import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { AuthProvider } from './AuthContext';

/**
 * Racine de l'espace organisateurs, chargée à part (lazy) : le client Supabase complet,
 * la session et le mode hors ligne (service worker) ne concernent que l'équipe.
 * Les invités ne téléchargent rien de tout cela.
 */
export default function AdminShell() {
  useEffect(() => {
    // Le service worker met l'application en cache pour l'accueil des invités sans réseau le jour J.
    import('virtual:pwa-register')
      .then(({ registerSW }) => registerSW({ immediate: true }))
      .catch(() => undefined);
  }, []);
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}
