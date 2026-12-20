import { expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { Database } from '../../src/database.js';

it('separates platform and workspace permissions across memberships', async () => {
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
        const origin = 'http://localhost:9777';
        async function register(name: string) {
            const agent = request.agent(server);
            const creds = { email: name + '@example.test', password: 'org-test-password' };
            await agent
                .post('/api/auth/sign-up/email')
                .set('Origin', origin)
                .send({ ...creds, name })
                .expect(200);
            const link = new URL(url);
            await agent.get(link.pathname + link.search).expect(302);
            const { body } = await agent.post('/api/auth/sign-in/email').set('Origin', origin).send(creds).expect(200);
            return { agent, id: body.user.id as string, email: creds.email };
        }
        const a = await register('admin-a'),
            b = await register('member-b');
        const orgs = '/api/v1/organizations',
            team = '/api/v1/team';
        const personal = await Promise.all([a.agent.get(orgs), a.agent.get(orgs)]);
        expect(personal[0].body).toEqual(personal[1].body);
        expect(personal[0].body).toHaveLength(1);
        const other = (await b.agent.get(orgs)).body[0].id;
        await a.agent.get('/api/v1/admin/users').expect(403);
        const {
            body: { id },
        } = await a.agent.post(orgs).set('Origin', origin).send({ name: 'Agency' }).expect(201);
        const headers = { 'X-Organization': id, Origin: origin };
        await a.agent.get(team).expect(403);
        await a.agent.get(team).set('X-Organization', other).expect(403);
        await b.agent.get(team).set(headers).expect(403);
        await db.pool.query("insert into memberships(organization_id,user_id,role) values($1,$2,'member')", [id, b.id]);
        await a.agent.delete('/api/v1/me').set('Origin', origin).send({ confirm: 'DELETE' }).expect(409);
        const role = (who: typeof a, target: string, value: string) =>
            who.agent
                .patch(team + '/' + target + '/role')
                .set(headers)
                .send({ role: value });
        await role(b, b.id, 'admin').expect(403);
        await role(a, b.id, 'admin').expect(200);
        const races = await Promise.all([role(a, a.id, 'member'), role(b, b.id, 'member')]);
        expect(races.map((r) => r.status).sort()).toEqual([200, 409]);
        const admin = races[0].status === 200 ? b : a;
        await role(admin, a.id, 'admin').expect(200);
        await role(a, b.id, 'member').expect(200);
        await b.agent.get(team).set(headers).expect(403);
        await b.agent.get(team).set('X-Organization', other).expect(200);
        const policy = personal[0].body[0].policy;
        const setPolicy = (value: unknown) =>
            a.agent
                .put(team + '/policy')
                .set(headers)
                .send(value);
        await b.agent
            .put(team + '/policy')
            .set(headers)
            .send(policy)
            .expect(403);
        const report = () => b.agent.get('/api/v1/dashboard').set(headers);
        for (const type of ['clients', 'projects']) {
            const path = '/api/v1/' + type,
                assignment = '/api/v1/assignments/' + type;
            const list = async () => {
                const { body } = await b.agent
                    .get(path + '?q=Private')
                    .set(headers)
                    .expect(200);
                return body.items ?? body;
            };
            const { body: row } = await a.agent.post(path).set(headers).send({ name: 'Private record' }).expect(201);
            const item = path + '/' + row.id;
            const assign = (assigneeId: string | null) =>
                a.agent
                    .put(assignment + '/' + row.id)
                    .set(headers)
                    .send({ assigneeId });
            await b.agent.post(path).set(headers).send({ name: 'Own record' }).expect(201);
            expect(await list()).toEqual([]);
            await b.agent.get(assignment).set(headers).expect(403);
            await b.agent
                .put(assignment + '/' + row.id)
                .set(headers)
                .send({ assigneeId: b.id })
                .expect(403);
            await assign('not-a-member').expect(404);
            if (type === 'projects') {
                await b.agent.get(item).set(headers).expect(404);
                expect((await report()).body.total).toBe(1);
            }
            await assign(b.id).expect(200);
            expect(await list()).toMatchObject([{ assigneeId: b.id, assigneeName: 'member-b' }]);
            if (type === 'projects') {
                expect((await report()).body.total).toBe(2);
                await b.agent.get(item).set(headers).expect(200);
            }
            const change = () =>
                (type === 'projects' ? b.agent.patch(item) : b.agent.put(item))
                    .set(headers)
                    .send({ name: 'Private update' });
            await change().expect(200);
            await b.agent.delete(item).set(headers).expect(403);
            await assign(null).expect(200);
            expect(await list()).toEqual([]);
            await change().expect(404);
            if (type === 'projects') expect((await report()).body.total).toBe(1);
            const rule = policy[type];
            await setPolicy({ ...policy, [type]: { ...rule, scope: 'assigned' } }).expect(200);
            await assign(b.id).expect(200);
            expect(await list()).toHaveLength(1);
            const made = await b.agent.post(path).set(headers).send({ name: 'Assigned on create' }).expect(201);
            expect(made.body.assigneeId).toBe(b.id);
            await setPolicy({ ...policy, [type]: { ...rule, scope: 'own' } }).expect(200);
            expect(await list()).toEqual([]);
            await b.agent.post(path).set(headers).send({ name: 'Override', assigneeId: a.id }).expect(422);
            await setPolicy({ ...policy, [type]: { ...rule, read: false } }).expect(422);
            await assign(null).expect(200);
            await setPolicy({ ...policy, [type]: { ...rule, scope: 'all', update: false, assign: true } }).expect(200);
            expect(await list()).toHaveLength(1);
            await change().expect(403);
            expect(Object.keys((await b.agent.get(assignment).set(headers).expect(200)).body[0]).sort()).toEqual([
                'id',
                'name',
            ]);
            await setPolicy({ ...policy, [type]: { ...rule, read: false, update: false, create: false } }).expect(200);
            await b.agent.get(path).set(headers).expect(403);
            await b.agent.post(path).set(headers).send({ name: 'Blocked' }).expect(403);
            if (type === 'projects') await report().expect(403);
            await setPolicy(policy).expect(200);
        }
        const invites = '/api/v1/invitations';
        const email = 'new-one@example.test';
        const send = () => a.agent.post(invites).set(headers).send({ email }).expect(201);
        const token = () => new URL(url).hash.slice(1);
        const join = (who: typeof a, t: string, preview = false) =>
            who.agent
                .post('/api/v1/join' + (preview ? '/preview' : ''))
                .set('Origin', origin)
                .send({ token: t });
        await b.agent.post(invites).set(headers).send({ email }).expect(403);
        await send();
        const first = token();
        const { body: invitation } = await send();
        const second = token();
        expect(first).not.toEqual(second);
        expect(JSON.stringify((await a.agent.get(invites).set(headers)).body)).not.toContain(second);
        await join(b, second).expect(404);
        await a.agent
            .delete(invites + '/' + invitation.id)
            .set(headers)
            .expect(200);
        const c = await register('new-one');
        await join(c, first).expect(404);
        await join(c, second).expect(404);
        await send();
        await db.pool.query('update invitations set expires_at=now() where id=$1', [invitation.id]);
        await join(c, token()).expect(404);
        await send();
        const latest = token();
        await join(c, latest, true).expect(201, { name: 'Agency', id, role: 'member' });
        const joined = await Promise.all([join(c, latest), join(c, latest)]);
        expect(joined.map((res) => res.status).sort()).toEqual([201, 404]);
        expect((await c.agent.get(orgs)).body).toMatchObject([{ id, role: 'member' }]);
        await join(c, latest).expect(404);
        await a.agent.post(invites).set(headers).send({ email, role: 'admin' }).expect(409);
        const path = team + '/' + b.id + '/metadata';
        const fields = [{ key: 'Position', value: 'Private manager note' }];
        await a.agent
            .put(path)
            .set(headers)
            .send([...fields, { key: ' Position ', value: 'x' }])
            .expect(422);
        await a.agent.put(path).set(headers).send(fields).expect(200, fields);
        await a.agent.get(path).set(headers).expect(200, fields);
        await b.agent.get(path).set(headers).expect(403);
        await b.agent.put(path).set(headers).send([]).expect(403);
        await b.agent.get(path).set('X-Organization', other).expect(200, []);
        expect((await a.agent.get(team).set(headers)).text).not.toContain('Private manager note');
        const events = team + '/events';
        await b.agent.get(events).set(headers).expect(403);
        const log = await a.agent.get(events).set(headers).expect(200);
        expect(log.body.hasMore).toBe(true);
        expect(log.text).toContain('Invitation accepted');
        expect(log.text).not.toContain(latest);
        expect(log.text).not.toContain('Private manager note');
        const next = await a.agent
            .get(events + '?page=2')
            .set(headers)
            .expect(200);
        expect(next.text).toContain('Permissions changed');
        expect(next.text).not.toContain(log.body.items[0].id);
        await b.agent.get(events).set('X-Organization', other).expect(200, { items: [], hasMore: false });
    } finally {
        await app.close();
    }
}, 30000);
