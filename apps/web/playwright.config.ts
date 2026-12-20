import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:9111' + (process.env.VITE_BASE || '/');
export default defineConfig({
    testDir: 'e2e',
    workers: 3,
    reporter: [['list'], ['html', { open: 'never' }]],
    use: { baseURL, actionTimeout: 5000 },
    projects: [
        { name: 'chromium', use: { browserName: 'chromium' } },
        { name: 'firefox', use: { browserName: 'firefox' } },
        { name: 'webkit', use: { browserName: 'webkit' } },
    ],

    webServer: { command: 'npm run preview -- --host 127.0.0.1 --strictPort', url: baseURL },
});
