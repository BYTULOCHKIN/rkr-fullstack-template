import { fileURLToPath } from 'node:url';
import babel from '@rolldown/plugin-babel';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import { defineConfig, loadEnv } from 'vite';
import { envSchema } from './src/lib/schemas.ts';

export default defineConfig(({ mode }) => {
    const proxy = { '/api': 'http://127.0.0.1:' + (process.env.PORT || 3000) };
    const settings = loadEnv(mode, process.cwd());
    envSchema.parse(settings);
    return {
        base: settings.VITE_BASE ?? '/',
        plugins: [
            tanstackRouter({ target: 'react', autoCodeSplitting: true }),
            react(),
            babel({ presets: [reactCompilerPreset()] }),
            mode === 'analyze' && visualizer({ filename: 'tmp/bundle.html', gzipSize: true, brotliSize: true }),
        ],
        resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
        build: { assetsInlineLimit: 0 },
        server: { port: 9777, proxy },
        preview: { port: 9111, proxy },
    };
});
