import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { cpSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** For the test on a simulated iPhone: a page of its own that plays a drawn film, with its own list of films. */
const FILM = process.env.FILMTEST ? fileURLToPath(new URL('./test/iphone/film/', import.meta.url)) : undefined
const filmtest = FILM !== undefined && { name: 'filmtest', enforce: 'pre' as const, resolveId: (id: string) => (id.endsWith('films.json') ? `${FILM}films.json` : undefined), closeBundle: () => cpSync(`${FILM}public`, fileURLToPath(new URL('./dist', import.meta.url)), { recursive: true }) }

export default defineConfig({
  base: '/flex/',
  plugins: [
    filmtest,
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
  build: { target: 'safari16', assetsInlineLimit: 0, rollupOptions: FILM ? { input: ['index.html', 'test/iphone/film/index.html'] } : {} },
  // some tests live through years of training, and the computer may be busy
  test: { testTimeout: 120_000 },
})