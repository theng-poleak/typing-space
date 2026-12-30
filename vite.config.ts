import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { offline } from './build/offline';

export default defineConfig({
  plugins: [react(), tailwindcss(), offline()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/engine/**', 'src/lib/**'],
      exclude: ['**/*.test.ts', '**/index.ts', '**/testUtils.ts'],
    },
  },
});
