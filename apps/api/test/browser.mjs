import process from "node:process";
import { createApp } from "../dist/app.js";
import { Database } from "../dist/database.js";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
if (process.env.NODE_ENV !== "test" || !process.env.DATABASE_URL) throw Error("Use the root e2e command");
const dir = await mkdtemp(join(tmpdir(), "rkr-mail-"));
process.env.APP_URL = "http://127.0.0.1:9111";
delete process.env.GOOGLE_CLIENT_ID;
const app = await createApp(async (to, subject, url) => {
    if (url) await writeFile(join(dir, createHash("sha256").update(to).digest("hex")), url, { mode: 0o600 });
});
try {
    await app.get(Database).client.migrate();
    await app.listen(0, "127.0.0.1");
    const child = spawn(
        process.execPath,
        [process.env.npm_execpath, "run", "e2e", "-w", "@rkr/web", "--", ...process.argv.slice(2)],
        {
            cwd: "../..",
            stdio: "inherit",
            env: {
                ...process.env,
                NODE_ENV: "production",
                PORT: String(app.getHttpServer().address().port),
                TEST_MAILBOX: dir,
                DATABASE_URL: "",
                BETTER_AUTH_SECRET: "",
            },
        },
    );
    process.exitCode = await new Promise((ok, fail) => child.once("error", fail).once("exit", (code) => ok(code ?? 1)));
} finally {
    await app.close();
    await rm(dir, { recursive: true, force: true });
}
