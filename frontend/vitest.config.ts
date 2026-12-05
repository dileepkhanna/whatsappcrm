import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

/**
 * Loading the `@mui/icons-material` barrel opens ~10k files and fails with EMFILE on Windows.
 * Rewrite `import { A, B as C } from '@mui/icons-material'` to per-icon imports, test-only.
 */
const muiIconsPerFile = (): Plugin => ({
  name: 'mui-icons-per-file',
  enforce: 'pre',
  transform(code, id) {
    if (id.includes('node_modules') || !/\.(t|j)sx?$/.test(id)) return null;
    const re = /import\s*\{([^}]+)\}\s*from\s*['"]@mui\/icons-material['"];?/g;
    if (!re.test(code)) return null;
    re.lastIndex = 0;
    const out = code.replace(re, (_m, names: string) =>
      names
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => {
          const [orig, alias] = s.split(/\s+as\s+/);
          return `import ${alias || orig} from '@mui/icons-material/${orig}';`;
        })
        .join('\n'),
    );
    return { code: out, map: null };
  },
});

// Separate from vite.config.js so unit tests skip the React Compiler/babel step.
export default defineConfig({
  plugins: [muiIconsPerFile(), react()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    testTimeout: 15000,
  },
});
