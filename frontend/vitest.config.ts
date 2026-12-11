import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const alias = (relative: string) => path.resolve(root, relative);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': alias('src'),
      '@features': alias('src/features'),
      '@shared': alias('src/shared'),
      '@app': alias('src/app'),
      '@services': alias('src/services'),
      '@context': alias('src/context'),
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    restoreMocks: true,
  },
});
