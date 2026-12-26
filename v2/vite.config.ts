import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'))

// Bêta servie sous /GendKit/beta/ sur GitHub Pages (VITE_BASE_PATH posé par
// le workflow) ; racine "/" en local.
const base = process.env.VITE_BASE_PATH || '/'

export default defineConfig({
  base,
  server: { fs: { allow: ['..'] } },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    VitePWA({
      // Bêta : chaque nouvelle étape publiée s'installe d'elle-même au prochain
      // lancement (pas de bannière « Mettre à jour » à gérer pendant les essais).
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'icons/*.png'],
      manifest: {
        id: base,
        name: 'GendKit bêta',
        short_name: 'GendKit β',
        description: 'Version de test de la nouvelle GendKit.',
        lang: 'fr',
        theme_color: '#1D4ED8',
        background_color: '#F3F5F9',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,json,ico,woff2}'],
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
        // Moteur de lecture de plaque (~7 Mo) : téléchargé à la première lecture seulement, puis gardé hors-ligne.
        globIgnores: ['ocr/**'],
        runtimeCaching: [
          { urlPattern: ({ url }) => url.pathname.includes('/ocr/'), handler: 'CacheFirst', options: { cacheName: 'gk2-ocr' } },
        ],
      },
    }),
  ],
})
