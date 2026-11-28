import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { editorPlugin } from './tools/editor-plugin';

export default defineConfig({
  // editorPlugin: apply 'serve' — zapis szpilek z /editor istnieje tylko na serwerze deweloperskim.
  plugins: [react(), tailwindcss(), editorPlugin()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    // Kawałek z three.js + R3F + drei (~285 KB gzip) jest duży z natury i ładowany leniwie.
    // Uwaga: grupy codeSplitting (stała nazwa „three”) wciągnęły ten kawałek do startu — nie używać bez sprawdzenia
    // dist/index.html (modulepreload) i importów w index-*.js.
    chunkSizeWarningLimit: 1200,
  },
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0.0.0'),
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'tools/**/*.test.{ts,mjs}'],
  },
});
