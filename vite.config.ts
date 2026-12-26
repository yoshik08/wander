import { defineConfig } from 'vite';

// Ports are free-form on purpose: every test run asks for its own (port 0), so parallel runs never collide.
export default defineConfig({
  base: '/wander/',
  server: { host: '127.0.0.1', open: false },
  preview: { host: '127.0.0.1', open: false },
  build: { target: 'es2022', assetsInlineLimit: 0, sourcemap: false },
});
