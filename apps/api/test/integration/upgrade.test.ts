import { Pool } from 'pg';
import { expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { connect } from '@rkr/database';

it('upgrades private records without merging owners or changing links and dates', async () => {
    const url = new URL(process.env.DATABASE_URL!);
    const control = new Pool({ connectionString: url.href });
    const name = 'upgrade_' + randomUUID().replaceAll('-', '');
    await control.query('create database ' + name);
    url.pathname = '/' + name;
    const db = connect(url.href);
    try {
        const migrations = readMigrationFiles({ migrationsFolder: resolve('../../packages/database/migrations') });
        await db.pool.query(
            'CREATE SCHEMA drizzle; CREATE TABLE drizzle.__drizzle_migrations (id serial primary key,hash text not null, created_at bigint)',
        );
        for (const m of migrations.slice(0, 6)) {
            for (const sql of m.sql) await db.pool.query(sql);
            await db.pool.query('insert into drizzle.__drizzle_migrations(hash,created_at) values ($1,$2)', [
                m.hash,
                m.folderMillis,
            ]);
        }
        await db.seed();
        await db.pool.query(
            `insert into "user"(id,name,email) values ('a','Alex','one@example.test'),('b','Alex','two@example.test')`,
        );
        const before = await db.pool.query(
            "insert into projects(user_id,name) values ('a','Alpha'),('b','Beta') returning id,user_id,created_at,updated_at",
        );
        await db.pool.query("insert into clients(user_id,name) values ('b','Contact')");
        await db.migrate();
        await db.migrate();
        const rows = (await db.pool.query('select id,user_id,created_at,updated_at from projects order by user_id'))
            .rows;
        expect(rows).toEqual(before.rows);
        const memberships = (await db.pool.query('select * from memberships order by user_id')).rows;
        expect(memberships).toHaveLength(2);
        expect(memberships[0].organization_id).not.toBe(memberships[1].organization_id);
        expect((await db.pool.query('select organization_id from clients')).rows[0].organization_id).toBe(
            memberships[1].organization_id,
        );
        await expect(db.pool.query("update projects set assignee_id='b' where user_id='a'")).rejects.toMatchObject({
            code: '23503',
        });
    } finally {
        await db.pool.end();
        await control.query('drop database ' + name);
        await control.end();
    }
});
