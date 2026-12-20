import { mkdtempSync, rmSync, cpSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync, spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { createServer } from "node:net";
const root = fileURLToPath(new URL("../", import.meta.url));
if (process.env.NODE_ENV !== "test" || !process.env.DATABASE_URL) throw Error("Run npm run smoke");
const cwd = mkdtempSync(join(tmpdir(), "rkr-clean-"));
const env = { ...process.env, HUSKY: "0", NODE_ENV: "development" };
const run = (...args) => {
    const r = spawnSync(process.execPath, args, { cwd, env, stdio: "inherit", timeout: 240000 });
    if (r.status !== 0) throw Error("Clean-copy command failed: " + args.at(-1));
};
const npm = (...args) => run(process.env.npm_execpath, ...args);
try {
    for (const f of [
        "apps",
        "packages",
        "scripts",
        ".npmrc",
        "package.json",
        "package-lock.json",
        "eslint.config.js",
        "compose.yaml",
        "commitlint.config.cjs",
    ]) {
        cpSync(resolve(root, f), join(cwd, f), {
            recursive: true,
            filter: (path) =>
                !/(^|[\\/])(node_modules|dist|coverage|playwright-report|test-results|tmp|\.env.*|.*\.local|.*cache|.*tsbuildinfo|.*\.log)$/.test(
                    path,
                ),
        });
    }
    if (existsSync(join(cwd, ".env"))) throw Error("Local settings leaked");
    run("scripts/init.mjs", "smoke-test", "--apply");
    npm("ci", "--include=dev", "--ignore-scripts", "--no-audit", "--prefer-offline");
    const settings = join(cwd, ".env");
    writeFileSync(settings, "KEEP=unchanged\n", { mode: 0o600 });
    run("scripts/setup.mjs", "--external");
    const before = readFileSync(settings, "utf8");
    run("scripts/setup.mjs", "--external");
    if (!before.includes("KEEP=unchanged") || readFileSync(settings, "utf8") !== before)
        throw Error("Non-idempotent setup");
    delete env.NODE_ENV;
    npm("run", "build");
    npm("run", "size");
    const probe = createServer();
    await new Promise((ok) => probe.listen(0, "127.0.0.1", ok));
    const port = probe.address().port;
    await new Promise((ok) => probe.close(ok));
    const api = spawn(process.execPath, ["--env-file=.env", "apps/api/dist/main.js"], {
        cwd,
        env: { ...env, HOST: "127.0.0.1", PORT: String(port) },
        stdio: "inherit",
    });
    const exit = new Promise((ok) => api.once("exit", ok));
    try {
        let ready = false;
        for (let i = 0; i < 60; i++) {
            if (api.exitCode !== null) break;
            try {
                if ((await fetch("http://127.0.0.1:" + port + "/api/health/ready")).ok) {
                    ready = true;
                    break;
                }
            } catch {}
            await delay(250);
        }
        if (!ready) throw Error("Clean API did not become ready");
        console.log("Clean project ready");
    } finally {
        api.kill();
        await exit;
    }
} finally {
    rmSync(cwd, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}
