import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    // Safely define process.env.API_KEY specifically
    'process.env.API_KEY': JSON.stringify(process.env.API_KEY),
    // Fallback for other process.env usage
    'process.env': process.env
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      input: {
        main: 'index.html',
      },
    },
  },
  server: {
    host: true
  }
});