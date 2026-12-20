import js from '@eslint/js';
import query from '@tanstack/eslint-plugin-query';
import router from '@tanstack/eslint-plugin-router';
import a11y from 'eslint-plugin-jsx-a11y-x';
import hooks from 'eslint-plugin-react-hooks';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';

export default defineConfig(
    {
        ignores: [
            'dist/**',
            'tmp/**',
            'coverage/**',
            'test-results/**',
            'playwright-report/**',
            'src/routeTree.gen.ts',
        ],
    },
    {
        files: ['**/*.{js,mjs,cjs,ts,tsx}'],
        extends: [js.configs.recommended, ts.configs.recommended],
        languageOptions: { globals: { ...globals.node } },
        rules: {
            'no-control-regex': 'off',
            '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
        },
    },
    {
        files: ['src/{components,hooks,lib}/**/*.{ts,tsx}'],
        rules: {
            'no-restricted-imports': [
                'error',
                { patterns: ['@/modules/*', '@/services/*', '**/modules/*', '**/services/*'] },
            ],
        },
    },
    {
        files: ['src/**/*.{ts,tsx}'],
        extends: [
            a11y.configs.recommended,
            hooks.configs.flat.recommended,
            query.configs['flat/recommended'],
            router.configs['flat/recommended'],
        ],
        languageOptions: { globals: globals.browser },
    }
);
