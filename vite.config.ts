import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/bingo/', // nome do repositório no GitHub Pages
  build: { chunkSizeWarningLimit: 1200 },
  plugins: [
    react(),
    // Guarda o site no navegador: depois da primeira visita ele abre sem internet.
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,woff2,webp,mp3}'], globIgnores: ['**/*latin-ext*'] },
      manifest: {
        name: 'Bingo da Família', short_name: 'Bingo', lang: 'pt-BR',
        theme_color: '#07241c', background_color: '#07241c', display: 'standalone',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
})
