/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// HashRouter is used in the app so `base: './'` makes the static export portable
// across subpath deploys, GitHub Pages, Netlify, and even file:// usage.
export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  // Markdown lesson files are imported with `?raw` so they end up as plain
  // strings in the bundle. No extra plugin needed - Vite supports `?raw` natively.
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: ['./src/setupTests.ts'],
    css: false,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
});
