import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/* The film player on a page of its own, for the test on the simulated iPhone: npx vite build -c vite.film.config.ts */
export default defineConfig({ root: 'test/iphone/film', base: '/flex/filmtest/', publicDir: 'public', plugins: [react()], cacheDir: '../../../.vite-film', server: { port: 5195, strictPort: true, fs: { allow: ['../../..', '../../../../..'] } }, build: { target: 'safari16', outDir: '../../../dist/filmtest', emptyOutDir: true } })
