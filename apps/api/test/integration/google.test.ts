import { createOTP } from '@better-auth/utils/otp';
import { base32 } from '@better-auth/utils/base32';
import { it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { Database } from '../../src/database.js';
it('completes a Google callback using an isolated provider fixture', async () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', 'local-client');
    vi.stubEnv('GOOGLE_CLIENT_SECRET', 'local-secret');
    const app = await createApp(async () => {});
    try {
        await app.get(Database).client!.migrate();
        await app.init();
        const a = request.agent(app.getHttpServer());
        await a.get('/api/v1/providers').expect(200, { google: true, adminRequires2FA: false });
        const start = async (callbackURL = '/dashboard') => {
            const r = await a
                .post('/api/auth/sign-in/social')
                .set('Origin', 'http://localhost:9777')
                .send({
                    provider: 'google',
                    callbackURL,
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
        const state = await start('/join');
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
        const callback = await a.get('/api/auth/callback/google').query({ state, code: 'fixture' }).expect(302);
        expect(new URL(callback.headers.location, 'http://localhost:9777').pathname).toBe('/join');
        await a.get('/api/v1/me').expect(200);
        const post = (path: string, body: object = {}) =>
            a
                .post('/api/auth/' + path)
                .set('Origin', 'http://localhost:9777')
                .send(body);
        const setup = await post('two-factor/enable').expect(200);
        const otp = createOTP(base32.decode(new URL(setup.body.totpURI).searchParams.get('secret')!));
        await post('two-factor/verify-totp', { code: await otp.totp() }).expect(200);
        await post('sign-out').expect(200);
        const nextState = await start('/join');
        const login = await a
            .get('/api/auth/callback/google')
            .query({ state: nextState, code: 'fixture2' })
            .expect(302);
        expect(login.headers.location).toContain('/sign-in?twoFactor=1');
        await a.get('/api/v1/me').expect(401);
        await post('two-factor/verify-totp', { code: await otp.totp() }).expect(200);
        await a.get('/api/v1/me').expect(200);
    } finally {
        vi.unstubAllGlobals();
        vi.unstubAllEnvs();
        await app.close();
    }
});
