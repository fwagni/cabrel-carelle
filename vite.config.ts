import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Pas d'enregistrement automatique : le service worker n'est installé que dans l'espace
      // organisateurs (src/auth/AdminShell.tsx). Un invité n'a pas à télécharger toute l'application.
      injectRegister: false,
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Cabrel & Carelle · Invitations',
        short_name: 'C&C Invitations',
        description: 'Invitations, confirmations et accueil des invités',
        theme_color: '#14213D',
        background_color: '#F7F1E9',
        display: 'standalone',
        start_url: '/admin',
        icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        navigateFallback: '/index.html',
        // Les polices sont servies par l'application elle-même (@fontsource) et mises en cache avec elle.
        // Les images (photo du couple, aperçu des liens) ne servent pas au travail hors ligne : exclues.
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        globIgnores: ['**/html2canvas*', '**/purify*'],
      },
    }),
  ],
});
