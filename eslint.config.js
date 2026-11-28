import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import { reactRefresh } from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Zasada z CLAUDE.md: kod produkcyjny nie importuje edytora statycznie.
const noStaticEditorImport = {
  group: ['@/editor', '@/editor/*', '**/editor/*'],
  message: 'Edytor ładuj tylko przez dynamiczny import() za import.meta.env.DEV.',
};

// Zasada z CLAUDE.md: src/core to czysty TS.
const corePurity = {
  group: [
    'react',
    'react-*',
    'react/*',
    'three',
    'three/*',
    '@react-three/*',
    'dexie',
    '@/features/*',
    '@/three/*',
    '@/storage/*',
    '@/i18n/*',
  ],
  message: 'src/core musi być czystym TS (zob. CLAUDE.md).',
};

// Zasada z CLAUDE.md: UI nie zna bazy — tylko src/storage używa Dexie, reszta przez ProgressRepository.
const dbOnlyInStorage = {
  group: ['dexie', 'dexie/*', '@/storage/dexieRepository'],
  message: 'Baza tylko przez @/storage (ProgressRepository), nie bezpośrednio.',
};

export default defineConfig([
  globalIgnores(['dist', 'node_modules', 'public/draco', 'coverage']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite(),
    ],
    languageOptions: { ecmaVersion: 2023, globals: globals.browser },
  },
  {
    files: ['tools/**/*.{js,mjs,ts}', '*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/editor/**', 'src/storage/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [noStaticEditorImport, dbOnlyInStorage] }] },
  },
  {
    files: ['src/storage/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [noStaticEditorImport] }] },
  },
  {
    files: ['src/core/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [noStaticEditorImport, corePurity] }] },
  },
]);
