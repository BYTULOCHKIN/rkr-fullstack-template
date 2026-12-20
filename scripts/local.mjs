import { startMailpit } from "./mailpit.mjs";
import EmbeddedPostgres from "embedded-postgres";
import { resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { connect } from "@rkr/database";

if (process.env.NODE_ENV === "production" || process.env.CI) throw Error("For local development only");
const dir = resolve(".local-data");
mkdirSync(dir, { recursive: true, mode: 0o700 });
const file = resolve(dir, "secrets.json");
if (!existsSync(file))
    writeFileSync(
        file,
        JSON.stringify({ password: randomBytes(32).toString("hex"), secret: randomBytes(32).toString("hex") }),
        { mode: 0o600, flag: "wx" },
    );
const { password, secret } = JSON.parse(readFileSync(file, "utf8"));
const databaseDir = resolve(dir, "postgres");
const pg = new EmbeddedPostgres({
    databaseDir,
    port: 55439,
    user: "postgres",
    password,
    initdbFlags: ["--encoding=UTF8"],
    postgresFlags: ["-c", "io_method=sync", "-c", "listen_addresses=127.0.0.1"],
    persistent: true,
    onLog: () => {},
});
if (!existsSync(resolve(databaseDir, "PG_VERSION"))) await pg.initialise();
await pg.start();
let mailpit;
try {
    const url = "postgres://postgres:" + password + "@127.0.0.1:55439/postgres";
    const client = connect(url);
    try {
        await client.migrate();
        await client.seed();
    } finally {
        await client.pool.end();
    }
    console.log("Local database ready.");
    if (process.argv.includes("--admin")) {
        const { bootstrap } = await import("@rkr/database");
        const db = connect(url);
        try {
            await bootstrap(db, process.argv[process.argv.indexOf("--admin") + 1]);
        } finally {
            await db.pool.end();
        }
    } else if (!process.argv.includes("--check")) {
        mailpit = await startMailpit(dir);
        const dev = spawn(process.execPath, [process.env.npm_execpath, "run", "dev"], {
            stdio: "inherit",
            env: {
                ...process.env,
                NODE_ENV: "development",
                APP_URL: "http://localhost:9777",
                DATABASE_URL: url,
                BETTER_AUTH_SECRET: secret,
                MAIL_PROVIDER: "smtp",
                SMTP_URL: "smtp://127.0.0.1:1025",
                RESEND_API_KEY: "",
            },
        });
        process.exitCode = await new Promise((ok, fail) =>
            dev.once("error", fail).once("exit", (code) => ok(code ?? 1)),
        );
    }
} finally {
    mailpit?.kill();
    await pg.stop();
}
