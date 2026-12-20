import { it, expect } from 'vitest';
import { createApp } from '../../src/app.js';
import { Database } from '../../src/database.js';
import request from 'supertest';
it('migrates and seeds twice and reports readiness', async () => {
    const app = await createApp();
    await app.init();
    try {
        const c = app.get(Database).client!;
        for (let i = 0; i < 2; i++) {
            await c.migrate();
            await c.seed();
        }
        expect((await c.db.query.roles.findMany()).length).toBe(2);
        await request(app.getHttpServer()).get('/api/health/ready').expect(200);
    } finally {
        await app.close();
    }
});
