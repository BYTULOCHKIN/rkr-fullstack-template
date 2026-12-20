import { bootstrap } from '@rkr/database';
import { it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { Database } from '../../src/database.js';
it('verifies an email before allowing login', async () => {
    const outbox: string[] = [];
    const subjects: string[] = [];
    const app = await createApp(async (_to, subject, url) => {
        subjects.push(subject);
        if (url) outbox.push(url);
    });
    try {
        await app.get(Database).client!.migrate();
        await app.init();
        const agent = request.agent(app.getHttpServer());
        const post = (path: string, data: object) =>
            agent
                .post('/api/auth/' + path)
                .set('Origin', 'http://localhost:9777')
                .send(data);
        const credentials = { email: 'alice@example.test', password: 'test-only-long-password' };
        await post('sign-up/email', { ...credentials, name: 'Alice' }).expect(200);
        expect(outbox).toHaveLength(1);
        await post('sign-in/email', credentials).expect(403);
        await post('send-verification-email', { email: credentials.email }).expect(200);
        expect(outbox).toHaveLength(2);
        expect(subjects).toEqual(['Verify your email', 'Verify your email']);
        const url = new URL(outbox[1]);
        await agent.get(url.pathname + url.search).expect(302);
        await agent.get('/api/v1/me').expect(401);
        await post('sign-in/email', credentials).expect(200);
        await agent.get('/api/v1/me').expect(200);
        await post('update-user', { name: 'Alice Newman' }).expect(200);
        expect((await agent.get('/api/v1/me')).body.name).toBe('Alice Newman');
        await agent.get('/api/v1/admin/users').expect(403);
        for (let i = 0; i < 2; i++) await bootstrap(app.get(Database).client!, credentials.email);
        const list = await agent.get('/api/v1/admin/users').expect(200);
        expect(Object.keys(list.body[0]).sort()).toEqual(['email', 'id', 'name', 'role']);
        const self = (await agent.get('/api/v1/me')).body.id;
        const role = (id: string, role: string) =>
            agent
                .patch('/api/v1/admin/users/' + id)
                .set('Origin', 'http://localhost:9777')
                .send({ role });
        await role(self, 'member').expect(409);
        const client = app.get(Database).client!;
        await client.pool.query(
            "insert into \"user\" (id,name,email,email_verified) values ('helper','Helper','helper@example.test',true)",
        );
        await client.pool.query('update "user" set email_verified=false where id=\'helper\'');
        await role('helper', 'admin').expect(404);
        await client.pool.query('update "user" set email_verified=true where id=\'helper\'');
        await role('helper', 'admin').expect(200);
        const changes = await Promise.all([role('helper', 'member'), role(self, 'member')]);
        expect(changes.filter((c) => c.status === 200)).toHaveLength(1);
        expect((await client.pool.query('select id from "user" where role=\'admin\'')).rowCount).toBe(1);
        await client.pool.query("update \"user\" set role=case when id=$1 then 'admin' else 'member' end", [self]);
        await role(self, 'member').expect(409);
        await agent.delete('/api/v1/me').set('Origin', 'http://localhost:9777').send({ confirm: 'DELETE' }).expect(409);
        const second = request.agent(app.getHttpServer());
        const login = () =>
            second.post('/api/auth/sign-in/email').set('Origin', 'http://localhost:9777').send(credentials).expect(200);
        const other = await login();
        await post('revoke-session', { token: other.body.token }).expect(200);
        await second.get('/api/v1/me').expect(401);
        await login();
        await post('revoke-other-sessions', {}).expect(200);
        await second.get('/api/v1/me').expect(401);
        await agent.get('/api/v1/me').expect(200);
        await post('change-password', {
            currentPassword: credentials.password,
            newPassword: 'another-long-password',
            revokeOtherSessions: true,
        }).expect(200);
        expect(subjects.at(-1)).toBe('Your password changed');
        await post('sign-out', {}).expect(200);
        await agent.get('/api/v1/me').expect(401);
        await post('request-password-reset', {
            email: credentials.email,
            redirectTo: 'http://localhost:9777/reset-password',
        }).expect(200);
        expect(subjects.at(-1)).toBe('Reset your password');
        const token = new URL(outbox.at(-1)!).pathname.split('/').pop();
        const body = { newPassword: 'yet-another-password', token };
        await post('reset-password', body).expect(200);
        await post('reset-password', body).expect(400);
        await post('sign-in/email', { email: credentials.email, password: body.newPassword }).expect(200);
        const email = 'changed@example.test';
        await post('change-email', { newEmail: email, callbackURL: '/settings/profile' }).expect(200);
        expect(subjects.at(-1)).toBe('Confirm email change');
        const follow = async () => {
            const link = new URL(outbox.at(-1)!);
            await agent.get(link.pathname + link.search).expect(302);
        };
        await follow();
        expect((await agent.get('/api/auth/get-session')).body.user.email).toBe(credentials.email);
        await follow();
        expect(
            (await app.get(Database).client!.db.query.user.findFirst({ where: (u, { eq }) => eq(u.email, email) }))
                ?.emailVerified,
        ).toBe(true);
    } finally {
        await app.close();
    }
}, 20000);
