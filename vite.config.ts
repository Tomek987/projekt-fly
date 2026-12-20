/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Die App liegt bei GitHub Pages unter /projekt-fly/
export default defineConfig({
  base: '/projekt-fly/',
  define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? '0') },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['fly-logo.svg', 'fly-logo-dunkel.svg', 'fly-icon.svg', 'apple-touch-icon.png', 'uebungen/*.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
      },
      manifest: {
        name: 'Projekt FLY',
        short_name: 'FLY',
        description: 'Dein Trainings- und Gewohnheitsbuch – offline auf deinem iPhone.',
        lang: 'de',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#151515',
        theme_color: '#151515',
        start_url: '/projekt-fly/',
        scope: '/projekt-fly/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
});
