import { it, expect } from 'vitest';
import request from 'supertest';
import { createApp, settings } from '../../src/app.js';
it('answers a live request', async () => {
    const app = await createApp();
    try {
        await app.init();
        await request(app.getHttpServer())
            .get('/api/v1/providers')
            .expect(200, { google: false, adminRequires2FA: false });
        const invalid = await request(app.getHttpServer()).get('/api/health/live?invalid=1').expect(422);
        expect(invalid.body.requestId).toBe(invalid.headers['x-request-id']);
        await request(app.getHttpServer()).get('/api/docs-json').expect(200);
        if (!process.env.DATABASE_URL) await request(app.getHttpServer()).get('/api/health/ready').expect(503);
        await request(app.getHttpServer()).get('/api/health/live').expect(200, { status: 'ok' });
    } finally {
        await app.close();
    }
});
it('rejects invalid ports', () => expect(settings.safeParse({ PORT: '0' }).success).toBe(false));

it('bounds repeated requests', async () => {
    const app = await createApp();
    try {
        await app.init();
        const a = request(app.getHttpServer());
        for (let i = 0; i < 120; i++) await a.get('/api/health/live').expect(200);
        await a.get('/api/health/live').expect(429);
    } finally {
        await app.close();
    }
});
