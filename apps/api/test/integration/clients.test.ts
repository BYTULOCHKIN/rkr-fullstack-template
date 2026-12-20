import request from 'supertest';
import { expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { Database } from '../../src/database.js';

it('keeps client contacts private across listing, search, editing and removal', async () => {
    let verification = '';
    const app = await createApp(async (_to, _subject, link) => {
        if (link) verification = link;
    });
    try {
        const database = app.get(Database).client!;
        await database.migrate();
        await database.seed();
        await app.init();
        const server = app.getHttpServer();
        const origin = 'http://localhost:9777';
        const path = '/api/v1/clients';
        const register = async (name: string) => {
            const agent = request.agent(server);
            const creds = { email: name + '@example.test', password: 'client-test-password' };
            await agent
                .post('/api/auth/sign-up/email')
                .set('Origin', origin)
                .send({ ...creds, name })
                .expect(200);
            const link = new URL(verification);
            await agent.get(link.pathname + link.search).expect(302);
            const { body } = await agent.post('/api/auth/sign-in/email').set('Origin', origin).send(creds).expect(200);
            return { agent, id: body.user.id };
        };
        await request(server).get(path).expect(401);
        const { agent, id } = await register('contact-owner');
        const other = await register('contact-other');
        await database.pool.query('UPDATE "user" SET role=$1 WHERE id=$2', ['admin', other.id]);
        const empty = { items: [], hasMore: false };
        await agent.get(path).expect(200, empty);
        const post = (data: object) => agent.post(path).set('Origin', origin).send(data);
        await agent.post(path).set('Origin', 'https://other.example').send({ name: 'Test' }).expect(403);
        await post({ name: ' ', email: 'bad' }).expect(422);
        await post({ name: 'Test', userId: other.id }).expect(422);
        await agent.get(path + '?page=0').expect(422);
        const input = { name: '  Alex Cole ', company: '100% Studio', email: 'alex@example.test', phone: '+380 123' };
        const { body } = await post(input).expect(201);
        expect(body).toEqual({
            ...input,
            assigneeId: null,
            assigneeName: null,
            id: expect.any(String),
            name: 'Alex Cole',
        });
        const url = path + '/' + body.id;
        await other.agent.get(path + '?q=alex').expect(200, empty);
        await other.agent.put(url).set('Origin', origin).send({ name: 'No' }).expect(404);
        await other.agent.delete(url).set('Origin', origin).expect(404);
        await database.pool.query(
            "insert into clients(organization_id,user_id,name) select (select organization_id from memberships where user_id=$1),$1,'Customer '||i from generate_series(1,10) i",
            [id],
        );
        const { body: first } = await agent.get(path).expect(200);
        expect(first.hasMore).toBe(true);
        expect(first.items).toHaveLength(10);
        expect((await agent.get(path + '?page=2')).body.items).toHaveLength(1);
        for (const q of ['COLE', '%', 'example.test', '380'])
            await agent
                .get(path)
                .query({ q })
                .expect(200, { items: [body], hasMore: false });
        await agent.put(url).set('Origin', origin).send({ name: 'New', email: 'bad' }).expect(422);
        await agent
            .put(url)
            .set('Origin', origin)
            .send({ ...input, name: 'Updated' })
            .expect(200, { ...body, name: 'Updated' });
        await agent.delete(url).set('Origin', origin).expect(200);
        await agent.get(path + '?q=updated').expect(200, empty);
        await agent.delete('/api/v1/me').set('Origin', origin).send({ confirm: 'DELETE' }).expect(200);
        expect((await database.pool.query('select id from clients where user_id=$1', [id])).rowCount).toBe(0);
    } finally {
        await app
            .get(Database)
            .client!.pool.query('UPDATE "user" SET role=$1 WHERE email=$2', ['member', 'contact-other@example.test']);
        await app.close();
    }
}, 30000);
