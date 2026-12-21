import { configDefaults } from 'vitest/config';
import { defineConfig, type PluginOption } from 'vite';
import { reactRouter } from '@react-router/dev/vite';
import { workspaceAliases } from './aliases';

const TEST_FILES = ['src/**/*.test.{ts,tsx}', 'app/**/*.test.{ts,tsx}'];
const UI_TESTS = 'src/**/ui/**/*.test.{ts,tsx}';

export default defineConfig({
  server: {
    port: 4600,
    host: 'localhost',
  },
  preview: {
    port: 4700,
    host: 'localhost',
  },
  // The react-router plugin builds the app; vitest runs plain modules without it.
  plugins: (!process.env.VITEST ? [reactRouter()] : []) as PluginOption[],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: workspaceAliases,
  },
  test: {
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    // As in inventory-platform: pure logic runs in node, React UI under `ui/` runs in jsdom.
    // A test can still opt in with a `// @vitest-environment jsdom` comment.
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: TEST_FILES,
          exclude: [...configDefaults.exclude, UI_TESTS],
        },
      },
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: [UI_TESTS],
        },
      },
    ],
  },
});
