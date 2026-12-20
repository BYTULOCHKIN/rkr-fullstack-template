import { expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { Database } from '../../src/database.js';

it('counts the entire private workspace and validates the period', async () => {
    let url = '';
    const app = await createApp(async (_, __, link) => {
        if (link) url = link;
    });
    try {
        const db = app.get(Database).client!;
        await db.migrate();
        await db.seed();
        await app.init();
        const server = app.getHttpServer();
        const endpoint = '/api/v1/dashboard';
        await request(server).get(endpoint).expect(401);
        const login = async (name: string) => {
            const agent = request.agent(server);
            const post = (path: string, body: object) =>
                agent
                    .post('/api/auth/' + path)
                    .set('Origin', 'http://localhost:9777')
                    .send(body);
            const creds = { email: name + '@example.test', password: 'dashboard-test-password' };
            await post('sign-up/email', { ...creds, name }).expect(200);
            const link = new URL(url);
            await agent.get(link.pathname + link.search).expect(302);
            const { body } = await post('sign-in/email', creds).expect(200);
            return { agent, id: body.user.id };
        };
        const { agent, id } = await login('overview');
        const other = await login('empty-workspace');
        await agent.get(endpoint + '?days=365').expect(422);
        await agent.get(endpoint + '?userId=' + other.id).expect(422);
        await agent.get('/api/v1/organizations').expect(200);
        await db.pool.query(
            `INSERT INTO projects(organization_id,user_id,name,created_at,updated_at)
            SELECT (select organization_id from memberships where user_id=$1),$1,'Project '||i, now()-i*interval '1 day',now()-i*interval '1 day' FROM generate_series(0,31) i`,
            [id],
        );
        await db.pool.query("UPDATE projects SET updated_at=now() WHERE user_id=$1 AND name='Project 30'", [id]);
        await db.pool.query('UPDATE "user" SET role=$1 WHERE id=$2', ['admin', other.id]);
        const empty = await other.agent.get(endpoint).expect(200);
        expect(empty.body).toMatchObject({ total: 0, created: 0, edited: 0, sessions: 1 });
        expect(empty.body.daily.map((p: { count: number }) => p.count)).toEqual(Array(30).fill(0));
        expect(empty.body.activity).toEqual({ week: 0, month: 0, older: 0 });
        const week = await agent.get(endpoint + '?days=7').expect(200);
        expect(week.body).toMatchObject({ total: 32, created: 7, edited: 1, sessions: 1 });
        expect(week.body.daily.map((p: { count: number }) => p.count)).toEqual(Array(7).fill(1));
        expect(week.body.activity).toEqual({ week: 8, month: 23, older: 1 });
        const month = await agent.get(endpoint + '?days=30').expect(200);
        expect(month.body).toMatchObject({ total: 32, created: 30, edited: 1, sessions: 1 });
        expect(month.body.daily.slice(-7)).toEqual(week.body.daily);
        expect(month.body.daily).toHaveLength(30);
        expect(month.body.daily[0].date < month.body.daily[29].date).toBe(true);
    } finally {
        await app
            .get(Database)
            .client!.pool.query('UPDATE "user" SET role=$1 WHERE email=$2', ['member', 'empty-workspace@example.test']);
        await app.close();
    }
}, 20000);
