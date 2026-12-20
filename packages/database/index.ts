import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import * as schema from './schema.ts';
export { schema };
export function connect(connectionString: string) {
    const pool = new Pool({ connectionString, max: 10, connectionTimeoutMillis: 2500, statement_timeout: 10000 });
    pool.on('error', () => console.error('Idle database connection lost'));
    const db = drizzle(pool, { schema });
    return {
        db,
        pool,
        migrate: () => migrate(db, { migrationsFolder: import.meta.dirname + '/migrations' }),
        seed: async () => {
            await db
                .insert(schema.roles)
                .values([{ name: 'member' }, { name: 'admin' }])
                .onConflictDoNothing();
        },
    };
}

export async function bootstrap(client: ReturnType<typeof connect>, email: string) {
    const { eq, sql, and } = await import('drizzle-orm');
    await client.db.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(45021)`);
        const [existing] = await tx.select().from(schema.user).where(eq(schema.user.role, 'admin'));
        if (existing && existing.email !== email) throw Error('Use the admin panel after bootstrap');
        const updated = await tx
            .update(schema.user)
            .set({ role: 'admin' })
            .where(and(eq(schema.user.email, email), eq(schema.user.emailVerified, true)))
            .returning();
        if (!updated.length) throw Error('Expected a verified account');
    });
}
