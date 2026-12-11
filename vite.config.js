import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Backend (Spring Boot) origin. Override with VITE_API_TARGET if it changes.
const API_TARGET = process.env.VITE_API_TARGET || 'http://localhost:8082';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
    // Proxy API calls to the backend so the browser only ever talks to the
    // dev-server origin. The backend ships without CORS configuration, so this
    // avoids cross-origin failures without changing a single line of Java.
    proxy: {
      '/api': {
        target: API_TARGET,
        changeOrigin: true,
      },
    },
  },
});
