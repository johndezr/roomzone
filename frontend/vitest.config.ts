import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'happy-dom',
    globals: true,
    include: ['app/**/*.{test,spec}.ts'],
  },
  resolve: {
    alias: {
      '@': new URL('./app', import.meta.url).pathname,
      '~': new URL('./app', import.meta.url).pathname,
    },
  },
});
