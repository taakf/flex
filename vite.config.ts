import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  base: '/flex/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectRegister: false,
      // the phone asks for the icon itself when the app is put on the home screen
      includeManifestIcons: false,
      injectManifest: {
        // the exercise pictures are stored by the service worker as they are needed
        globPatterns: ['**/*.{html,js,css,woff2,webmanifest}', 'assets/*.webp'],
        globIgnores: ['room/**', 'start/**'],
      },
      manifest: {
        name: 'Flex',
        short_name: 'Flex',
        description: 'One stretch at a time.',
        id: '/flex/',
        start_url: '/flex/',
        scope: '/flex/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#0b0908',
        theme_color: '#0b0908',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { target: 'safari16', assetsInlineLimit: 0 },
  // some tests live through years of training, and the computer may be busy
  test: { testTimeout: 120_000 },
})