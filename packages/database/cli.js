import { connect, bootstrap } from './index.ts';
if (!process.env.DATABASE_URL) throw Error('Missing DATABASE_URL');
const client = connect(process.env.DATABASE_URL);
try {
    if (process.argv[2] === 'admin' && process.argv[3]) await bootstrap(client, process.argv[3].toLowerCase());
    else if (process.argv[2] === 'migrate') await client.migrate();
    else if (
        process.argv[2] === 'seed' &&
        process.env.NODE_ENV !== 'production' &&
        ['localhost', '127.0.0.1'].includes(new URL(process.env.DATABASE_URL).hostname)
    )
        await client.seed();
    else throw Error('Seeding is restricted to local development');
} finally {
    await client.pool.end();
}
