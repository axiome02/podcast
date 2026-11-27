import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths so the built app works from any folder.
  base: './',
  test: {
    environment: 'node',
  },
});
