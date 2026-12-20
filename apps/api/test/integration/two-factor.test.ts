import { createOTP } from '@better-auth/utils/otp';
import { base32 } from '@better-auth/utils/base32';
import { it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { Database } from '../../src/database.js';

it('enforces enrollment for admins, challenges sign-ins and rotates backup codes', async () => {
    const notices: string[] = [];
    let link = '';
    const app = await createApp(async (_to, subject, url) => {
        notices.push(subject);
        if (url) link = url;
    });
    try {
        const db = app.get(Database).client!;
        await db.migrate();
        await db.seed();
        await app.init();
        const server = app.getHttpServer();
        const user = request.agent(server);
        const other = request.agent(server);
        const credentials = { email: 'factor@example.test', password: 'local-test-password' };
        const post = (path: string, body: object = {}, agent = user) =>
            agent
                .post('/api/auth/' + path)
                .set('Origin', 'http://localhost:9777')
                .send(body);
        await post('sign-up/email', { ...credentials, name: 'Test Factor' }).expect(200);
        const url = new URL(link);
        await user.get(url.pathname + url.search).expect(302);
        await post('sign-in/email', credentials).expect(200);
        await post('sign-in/email', credentials, other).expect(200);
        await db.pool.query('UPDATE "user" SET role=$1 WHERE email=$2', ['admin', credentials.email]);
        vi.stubEnv('ADMIN_REQUIRE_2FA', 'true');
        await user.get('/api/v1/admin/users').expect(403);
        await user.get('/api/v1/me').expect(403);
        const password = { password: credentials.password };
        await post('two-factor/enable', { password: 'wrong-password' }).expect(400);
        const setup = await post('two-factor/enable', password).expect(200);
        expect(setup.body.backupCodes).toHaveLength(10);
        const secret = new URL(setup.body.totpURI).searchParams.get('secret')!;
        const otp = createOTP(base32.decode(secret));
        await user.get('/api/v1/me').expect(403);
        await post('two-factor/verify-totp', { code: await otp.totp() }).expect(200);
        expect(notices.at(-1)).toBe('Two-factor authentication enabled');
        await user.get('/api/v1/admin/users').expect(200);
        await other.get('/api/v1/me').expect(401);
        await post('two-factor/disable', password).expect(403);
        const codes = await post('two-factor/generate-backup-codes', password).expect(200);
        expect(notices.at(-1)).toBe('New backup codes generated');
        const challenge = async () => {
            const result = await post('sign-in/email', credentials).expect(200);
            expect(result.body.twoFactorRedirect).toBe(true);
            await user.get('/api/v1/me').expect(401);
        };
        await post('sign-out').expect(200);
        await challenge();
        await post('two-factor/verify-totp', { code: 'invalid' }).expect(401);
        await user.get('/api/v1/me').expect(401);
        await post('two-factor/verify-backup-code', { code: setup.body.backupCodes[0] }).expect(401);
        const backup = { code: codes.body.backupCodes[0] };
        await post('two-factor/verify-backup-code', backup).expect(200);
        await user.get('/api/v1/me').expect(200);
        await post('sign-out').expect(200);
        await challenge();
        await post('two-factor/verify-backup-code', backup).expect(401);
        await post('two-factor/verify-totp', { code: await otp.totp(), trustDevice: true }).expect(200);
        await post('sign-out').expect(200);
        await post('sign-in/email', credentials).expect(200);
        await user.get('/api/v1/me').expect(200);
        vi.stubEnv('ADMIN_REQUIRE_2FA', 'false');
        await post('two-factor/disable', password).expect(200);
        expect(notices.at(-1)).toBe('Two-factor authentication disabled');
        await post('sign-out').expect(200);
        await post('sign-in/email', credentials).expect(200);
        await user.get('/api/v1/me').expect(200);
    } finally {
        await app.get(Database).client!.pool.query('DELETE FROM "user" WHERE email=$1', ['factor@example.test']);
        vi.unstubAllEnvs();
        await app.close();
    }
}, 20000);
