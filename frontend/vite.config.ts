import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Treat .mpeg (and other audio) as importable static assets so the WhatsApp
  // notification tone can be imported and bundled with a hashed URL.
  assetsInclude: ['**/*.mpeg', '**/*.mp3', '**/*.wav', '**/*.ogg'],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: '0.0.0.0',
    strictPort: false,
    allowedHosts: ['saturate-chaperone-unblock.ngrok-free.dev'],
    proxy: {
      '/api': {
        target: 'http://localhost:3010',
        changeOrigin: true,
      },
      // Serve uploaded media (template header images, etc.) through the backend
      // so relative /media URLs work during local development.
      '/media': {
        target: 'http://localhost:3010',
        changeOrigin: true,
      },
      '/meta-media': {
        target: 'http://localhost:3010',
        changeOrigin: true,
      },
    },
  },
});
