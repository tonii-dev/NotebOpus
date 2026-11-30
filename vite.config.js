import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath } from 'node:url'

const pwa = VitePWA({
  strategies: 'injectManifest',
  srcDir: 'src',
  filename: 'sw.js',
  registerType: 'prompt',
  injectRegister: false,
  includeAssets: ['icon.svg', 'apple-touch-icon.png'],
  injectManifest: {
    globPatterns: ['**/*.{js,css,html,svg,png,woff2,woff,ttf}'],
    maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
  },
  manifest: {
    id: './',
    name: 'NotebOpus',
    short_name: 'NotebOpus',
    description: 'Leggi, evidenzia e ripassa i tuoi appunti in formato .claudemd',
    lang: 'it',
    start_url: './',
    scope: './',
    display: 'standalone',
    orientation: 'any',
    background_color: '#f4efe6',
    theme_color: '#5b4bdb',
    categories: ['education', 'productivity', 'books'],
    icons: [
      { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
    // doppio clic su un .claudemd (Chrome/Edge su Windows, macOS, ChromeOS)
    file_handlers: [
      { action: './', accept: { 'text/markdown': ['.claudemd', '.md', '.markdown'] } },
    ],
    launch_handler: { client_mode: 'focus-existing' },
    // "Condividi → NotebOpus" su Android
    share_target: {
      action: './share-target',
      method: 'POST',
      enctype: 'multipart/form-data',
      params: {
        files: [{ name: 'files', accept: ['.claudemd', '.md', 'text/markdown', 'text/plain', 'application/octet-stream'] }],
      },
    },
  },
})

// `npm run build`         -> app web installabile (PWA) in dist/
// `npm run build:single`  -> un unico NotebOpus.html autosufficiente (dist-single/), senza PWA
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ...(mode === 'single' ? [viteSingleFile()] : [pwa])],
  base: './',
  resolve: {
    alias: [
      // bundle UMD di Paged.js, iniettato nell'anteprima di stampa
      { find: /^pagedjs-umd/, replacement: fileURLToPath(new URL('./node_modules/pagedjs/dist/paged.min.js', import.meta.url)) },
      ...(mode === 'single' ? [{ find: 'virtual:pwa-register', replacement: fileURLToPath(new URL('./src/lib/pwa-stub.js', import.meta.url)) }] : []),
    ],
  },
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    chunkSizeWarningLimit: 4000,
  },
}))
