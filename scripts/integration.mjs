import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
async function port() {
    const srv = createServer();
    await new Promise((ok, fail) => srv.once("error", fail).listen(0, "127.0.0.1", ok));
    const n = srv.address().port;
    await new Promise((ok) => srv.close(ok));
    return n;
}
async function start() {
    if (process.env.CI) {
        const { PostgreSqlContainer } = await import("@testcontainers/postgresql");
        const c = await new PostgreSqlContainer("postgres:18-alpine").start();
        return { url: c.getConnectionUri(), stop: () => c.stop() };
    }
    const { default: Postgres } = await import("embedded-postgres");
    const dir = await mkdtemp(join(tmpdir(), "rkr-test-")),
        password = randomUUID(),
        p = await port();
    const pg = new Postgres({
        databaseDir: dir,
        user: "postgres",
        password,
        port: p,
        initdbFlags: ["--encoding=UTF8"],
        postgresFlags: ["-c", "io_method=sync"],
        persistent: true,
        onLog: () => {},
    });
    await pg.initialise();
    await pg.start();
    return {
        url: "postgresql://postgres:" + password + "@127.0.0.1:" + p + "/postgres",
        stop: async () => {
            await pg.stop();
            await rm(dir, { recursive: true, force: true, maxRetries: 5 });
        },
    };
}
let result = 1;
const server = await start();
try {
    const child = spawn(
        process.execPath,
        [
            process.env.npm_execpath,
            "run",
            process.argv[2] || "integration",
            "-w",
            "@rkr/api",
            "--",
            ...process.argv.slice(3),
        ],
        {
            stdio: "inherit",
            env: {
                ...process.env,
                NODE_ENV: "test",
                DATABASE_URL: server.url,
                APP_URL: "http://localhost:9777",
                BETTER_AUTH_SECRET: randomUUID() + randomUUID(),
            },
        },
    );
    result = await new Promise((ok, fail) => child.once("error", fail).once("exit", (code) => ok(code ?? 1)));
} finally {
    await server.stop();
}

process.exit(result);
