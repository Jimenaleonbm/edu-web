import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base ensures assets load identically on local dev and GitHub Pages (/edu-web/)
  base: './',
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    allowedHosts: true,
  },
});
