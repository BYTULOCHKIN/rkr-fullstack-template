import { expect, it } from 'vitest';
import request from 'supertest';
import sharp from 'sharp';
import { avatarLimit } from '@rkr/contracts';
import { createApp } from '../../src/app.js';
import { Database } from '../../src/database.js';

it('isolates the member directory, animated avatars and organization lifecycle', async () => {
    let verification = '';
    const app = await createApp(async (_to, _subject, url) => {
        if (url) verification = url;
    });
    try {
        const db = app.get(Database).client!;
        await db.migrate();
        await app.init();
        const origin = 'http://localhost:9777';
        const orgs = '/api/v1/organizations';
        async function register(name: string) {
            const agent = request.agent(app.getHttpServer());
            const credentials = { email: name + '@example.test', password: 'settings-password' };
            await agent
                .post('/api/auth/sign-up/email')
                .set('Origin', origin)
                .send({ ...credentials, name })
                .expect(200);
            const url = new URL(verification);
            await agent.get(url.pathname + url.search).expect(302);
            const { body } = await agent
                .post('/api/auth/sign-in/email')
                .set('Origin', origin)
                .send(credentials)
                .expect(200);
            return { agent, id: body.user.id as string };
        }
        const admin = await register('settings-owner'),
            member = await register('settings-member');
        const [{ id }] = (await admin.agent.get(orgs)).body;
        const root = orgs + '/' + id;
        const headers = { Origin: origin, 'X-Organization': id };
        const avatar = root + '/avatar';
        await member.agent.get(root + '/members').expect(403);
        await db.pool.query("insert into memberships(organization_id,user_id,role) values($1,$2,'member')", [
            id,
            member.id,
        ]);
        const { body: people } = await member.agent.get(root + '/members').expect(200);
        expect(people).toEqual([
            { name: 'settings-member', role: 'member', id: member.id },
            { name: 'settings-owner', role: 'admin', id: admin.id },
        ]);
        await admin.agent
            .get(root + '/members')
            .set('X-Organization', crypto.randomUUID())
            .expect(403);
        const gif = Buffer.from(
            '47494638396101000100800000ff660a0000ff21f904000a0000002c000000000100010000020244010021f904000a0000002c00000000010001000002024c01003b',
            'hex',
        );
        const upload = (who: typeof admin, data: Buffer) =>
            who.agent.put(avatar).set(headers).attach('avatar', data, 'avatar.gif');
        await upload(member, gif).expect(403);
        await upload(admin, Buffer.from('not an image')).expect(422);
        await upload(admin, Buffer.alloc(avatarLimit + 1)).expect(413);
        const { body: picture } = await upload(admin, gif).expect(200);
        const image = avatar + '/' + picture.avatar;
        expect((await member.agent.get(orgs)).body[0].avatar).toBe(picture.avatar);
        const file = await member.agent
            .get(image)
            .expect(200)
            .expect('Content-Type', /image\/webp/);
        expect(await sharp(file.body, { animated: true }).metadata()).toMatchObject({
            pages: 2,
            width: 192,
            pageHeight: 192,
        });
        const reduced = await member.agent.get(image + '?still=1').expect(200);
        expect((await sharp(reduced.body).metadata()).height).toBe(192);
        await member.agent.delete(avatar).set(headers).expect(403);
        await admin.agent.delete(avatar).set(headers).expect(200, { avatar: null });
        await member.agent.get(image).expect(404);
        const png = await sharp(gif).png().toBuffer();
        const { body: replacement } = await upload(admin, png).expect(200);
        expect(replacement.avatar).not.toBe(picture.avatar);
        const leave = root + '/membership';
        await admin.agent.delete(leave).set(headers).expect(409);
        const confirmation = { confirm: 'settings-owner workspace' };
        await member.agent.delete(root).set(headers).send(confirmation).expect(403);
        await admin.agent.delete(root).set(headers).send({ confirm: 'wrong' }).expect(422);
        const project = (
            await member.agent.post('/api/v1/projects').set(headers).send({ name: 'Keep project' }).expect(201)
        ).body;
        const client = (
            await admin.agent.post('/api/v1/clients').set(headers).send({ name: 'Keep client' }).expect(201)
        ).body;
        for (const [resource, record, assigneeId] of [
            ['clients', client, member.id],
            ['projects', project, admin.id],
        ] as const) {
            await admin.agent
                .put('/api/v1/assignments/' + resource + '/' + record.id)
                .set(headers)
                .send({ assigneeId })
                .expect(200);
        }
        await member.agent.delete(leave).set(headers).expect(200, { id });
        await member.agent.get(avatar + '/' + replacement.avatar).expect(403);
        await member.agent.get('/api/v1/projects').set(headers).expect(403);
        expect((await admin.agent.get('/api/v1/projects/' + project.id).set(headers)).body.assigneeId).toBe(admin.id);
        expect((await admin.agent.get('/api/v1/clients').set(headers)).body.items).toMatchObject([
            { id: client.id, assigneeId: null },
        ]);
        expect((await admin.agent.get('/api/v1/team/events').set(headers)).body.items[0].action).toBe('Member left');
        const other = (await member.agent.get(orgs)).body[0];
        expect(other.id).not.toEqual(id);
        await admin.agent.delete(root).set(headers).send(confirmation).expect(200, { id });
        await admin.agent.get(root + '/members').expect(403);
        expect((await member.agent.get(orgs)).body).toEqual([other]);
        expect((await admin.agent.get(orgs)).body[0].id).not.toEqual(id);
        for (const table of ['clients', 'projects', 'memberships', 'organization_events', 'organization_avatars']) {
            expect((await db.pool.query('select 1 from ' + table + ' where organization_id=$1', [id])).rowCount).toBe(
                0,
            );
        }
    } finally {
        await app.close();
    }
}, 30000);
