import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'
import { libellesPour, lireCanal, stockagePour } from './src/lib/canal.ts'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'))

// Variante (bêta, version web officielle, APK) et chemin de service, posés par le workflow :
// officiel sous /GendKit/, bêta sous /GendKit/beta/, APK et local à la racine "/".
const canal = lireCanal(process.env.VITE_CANAL)
const base = process.env.VITE_BASE_PATH || '/'
const libelles = libellesPour(canal)
const { prefix } = stockagePour(canal)

/** Nom, description et clé du thème de la variante dans index.html. */
function htmlVariante(): Plugin {
  return {
    name: 'gendkit-html-variante',
    transformIndexHtml: (html) =>
      html.replaceAll('__NOM__', libelles.nom).replaceAll('__COURT__', libelles.court).replaceAll('__DESCRIPTION__', libelles.description).replaceAll('__PREFIX__', prefix),
  }
}

/** version.json : lu par l'APK pour proposer la mise à jour quand une version plus récente est publiée. */
function fichierVersion(): Plugin {
  return {
    name: 'gendkit-version',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: pkg.version }) })
    },
  }
}

export default defineConfig({
  base,
  server: { fs: { allow: ['..'] } },
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    'import.meta.env.VITE_CANAL': JSON.stringify(canal),
  },
  plugins: [
    react(),
    htmlVariante(),
    fichierVersion(),
    VitePWA({
      // L'APK embarque déjà tous ses fichiers : pas de service worker.
      disable: canal === 'apk',
      // Chaque version publiée s'installe d'elle-même au lancement suivant.
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'icons/*.png'],
      manifest: {
        id: base,
        name: libelles.nom,
        short_name: libelles.court,
        description: libelles.description,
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
          { urlPattern: ({ url }) => url.pathname.includes('/ocr/'), handler: 'CacheFirst', options: { cacheName: `${prefix}ocr` } },
        ],
        // Version officielle sous /GendKit/ : la bêta (/GendKit/beta/) garde son propre index et son cache.
        // Le nettoyage automatique de Workbox effacerait le cache de la bêta (son nom contient /GendKit/).
        // Le téléchargement de l'APK (/GendKit/GendKit.apk) ne doit jamais recevoir l'index de l'app.
        navigateFallbackDenylist: canal === 'officiel' ? [/\/beta(\/|$)/, /\.apk$/] : [/\.apk$/],
        cleanupOutdatedCaches: canal !== 'officiel',
      },
    }),
  ],
})
