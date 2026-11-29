import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  input: {
    index: resolve(import.meta.dirname, 'index.html'),
    '404': resolve(import.meta.dirname, '404.html'),
  },
});
