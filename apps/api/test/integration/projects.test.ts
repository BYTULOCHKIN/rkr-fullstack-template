import { it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { Database } from '../../src/database.js';
it('isolates projects across verified accounts', async () => {
    let url = '';
    const app = await createApp(async (_, __, link) => {
        if (link) url = link;
    });
    try {
        await app.get(Database).client!.migrate();
        await app.init();
        const origin = 'http://localhost:9777';
        const register = async (name: string) => {
            const agent = request.agent(app.getHttpServer());
            const data = { email: name + '@example.test', password: 'test-only-password' };
            await agent
                .post('/api/auth/sign-up/email')
                .set('Origin', origin)
                .send({ ...data, name })
                .expect(200);
            const link = new URL(url);
            await agent.get(link.pathname + link.search).expect(302);
            await agent.post('/api/auth/sign-in/email').set('Origin', origin).send(data).expect(200);
            return agent;
        };
        const a = await register('owner'),
            b = await register('other');
        const path = '/api/v1/projects';
        const create = (name: string) => a.post(path).set('Origin', origin).send({ name });
        await a.post(path).set('Origin', 'https://untrusted.example').send({ name: 'Blocked' }).expect(403);
        await a.post(path).set('Origin', origin).send({ name: 'Blocked', userId: 'forged' }).expect(422);
        await create('x').expect(422);
        const row = (await create('Test project').expect(201)).body;
        expect(row.name).toBe('Test project');
        await b.get(path).expect(200, []);
        await a.get(path).expect(200, [row]);
        await create('A second project').expect(201);
        await a.get(path + '?page=0').expect(422);
        await a.get(path + '?q=Test').expect(200, [row]);
        await b.get(path + '?q=Test').expect(200, []);
        expect((await a.get(path + '?sort=name')).body[0].name).toBe('A second project');
        await a.get(path + '?page=2').expect(200, []);
        const resource = path + '/' + row.id;
        await b.get(resource).expect(404);
        await b.patch(resource).set('Origin', origin).send({ name: 'Blocked' }).expect(404);
        await a.get(resource).expect(200, row);
        await a.patch(resource).set('Origin', origin).send({ name: 'Edited' }).expect(200);
        expect((await a.get(resource)).body.name).toBe('Edited');
        await b.delete(resource).set('Origin', origin).expect(404);
        await a.delete(resource).set('Origin', origin).expect(200);
        await a.get(resource).expect(404);
        const id = (await a.get('/api/v1/me')).body.id;
        await a.delete('/api/v1/me').set('Origin', origin).send({ confirm: 'NO' }).expect(422);
        await a.delete('/api/v1/me').set('Origin', origin).send({ confirm: 'DELETE' }).expect(200);
        await a.get('/api/v1/me').expect(401);
        await b.get('/api/v1/me').expect(200);
        const remaining = await app.get(Database).client!.pool.query('select id from projects where user_id=$1', [id]);
        expect(remaining.rowCount).toBe(0);
    } finally {
        await app.close();
    }
}, 30000);
