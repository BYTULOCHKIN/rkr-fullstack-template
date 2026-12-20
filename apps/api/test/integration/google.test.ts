import { it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { Database } from '../../src/database.js';
it('completes a Google callback using an isolated provider fixture', async () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', 'local-client');
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'local-secret');
    const app = await createApp();
    try {
        await app.get(Database).client!.migrate();
        await app.init();
        const a = request.agent(app.getHttpServer());
        await a.get('/api/v1/providers').expect(200, { google: true });
        const start = async () => {
            const r = await a
                .post('/api/auth/sign-in/social')
                .set('Origin', 'http://localhost:9777')
                .send({
                    provider: 'google',
                    callbackURL: '/dashboard',
                    errorCallbackURL: '/sign-in',
                    disableRedirect: true,
                })
                .expect(200);
            const url = new URL(r.body.url);
            expect(url.hostname).toBe('accounts.google.com');
            return url.searchParams.get('state');
        };
        const declined = await start();
        await a.get('/api/auth/callback/google').query({ state: declined, error: 'access_denied' }).expect(302);
        const state = await start();
        const encoded = Buffer.from(
            JSON.stringify({ sub: 'fixture', name: 'Local', email: 'oauth@example.test', email_verified: true }),
        ).toString('base64url');
        vi.stubGlobal('fetch', async (input: Request | string) => {
            const url = input instanceof Request ? input.url : String(input);
            if (!url.startsWith('https://oauth2.googleapis.com/token')) throw Error('Unexpected endpoint');
            return Response.json({
                access_token: 'fixture',
                token_type: 'Bearer',
                expires_in: 3600,
                id_token: 'e30.' + encoded + '.test',
            });
        });
        await a.get('/api/auth/callback/google').query({ state, code: 'fixture' }).expect(302);
        await a.get('/api/v1/me').expect(200);
    } finally {
        vi.unstubAllGlobals();
        vi.unstubAllEnvs();
        await app.close();
    }
});
