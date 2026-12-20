import { existsSync, readFileSync, appendFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { connect } from "@rkr/database";
if (process.env.NODE_ENV === "production") throw Error("Development only");
const external = process.argv.includes("--external");
const run = (file, args) => {
    const r = spawnSync(file, args, { stdio: "inherit", timeout: 120000 });
    if (r.status !== 0) throw Error("Check " + file + " and the local service ports");
};
if (!external) run("docker", ["compose", "version"]);
const text = existsSync(".env") ? readFileSync(".env", "utf8") : "";
const local = parseEnv(text);
const secret = () => randomBytes(32).toString("hex");
const password = local.POSTGRES_PASSWORD || secret();
const defaults = {
    APP_URL: "http://localhost:9777",
    BETTER_AUTH_SECRET: secret(),
    MAIL_FROM: "RKR Studio <hello@example.test>",
    MAIL_PROVIDER: "smtp",
    SMTP_URL: "smtp://127.0.0.1:1025",
};
if (!external)
    Object.assign(defaults, {
        POSTGRES_PASSWORD: password,
        DATABASE_URL: "postgres://postgres:" + encodeURIComponent(password) + "@127.0.0.1:5434/rkr",
    });
const missing = Object.entries(defaults).filter(([k]) => !(k in local));
if (missing.length)
    appendFileSync(
        ".env",
        (text && !text.endsWith("\n") ? "\n" : "") + missing.map(([k, v]) => k + "=" + v).join("\n") + "\n",
        { mode: 0o600 },
    );
const cfg = { ...defaults, ...local };
if (cfg.BETTER_AUTH_SECRET.length < 32 || (cfg.MAIL_PROVIDER === "smtp" && !cfg.SMTP_URL))
    throw Error("Set BETTER_AUTH_SECRET and SMTP_URL or let setup create a fresh .env");
const url = external ? process.env.DATABASE_URL || local.DATABASE_URL : cfg.DATABASE_URL;
if (!url || !["localhost", "127.0.0.1"].includes(new URL(url).hostname))
    throw Error("Use a dedicated local DATABASE_URL");
if (!external) run("docker", ["compose", "up", "-d", "--wait", "--wait-timeout", "90"]);
const client = connect(url);
try {
    await client.migrate();
    await client.seed();
} finally {
    await client.pool.end();
}
console.log("Database ready. Run npm run dev.");
