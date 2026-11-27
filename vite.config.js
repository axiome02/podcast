import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths so the built app works on GitHub Pages (or any sub-folder).
  base: './',
  test: {
    environment: 'node',
  },
});
