import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
test("initializer validates names, previews changes and preserves settings", () => {
    const cwd = mkdtempSync(join(tmpdir(), "rkr-init-"));
    try {
        const write = (path, value) => writeFileSync(join(cwd, path), value);
        const read = (path) => readFileSync(join(cwd, path), "utf8");
        mkdirSync(join(cwd, "apps/web"), { recursive: true });
        write("package.json", '{"name":"original"}');
        write("package-lock.json", '{"name":"original","packages":{"":{}}}');
        write("apps/web/index.html", "<title>Original</title>");
        write(".env", "KEEP=1");
        const run = (...args) => spawnSync(process.execPath, [resolve("scripts/init.mjs"), ...args], { cwd }).status;
        assert.notEqual(run("../unsafe", "--apply"), 0);
        assert.equal(run("sample-app"), 0);
        assert.equal(JSON.parse(read("package.json")).name, "original");
        for (let i = 0; i < 2; i++) assert.equal(run("sample-app", "--apply"), 0);
        assert.equal(JSON.parse(read("package-lock.json")).packages[""].name, "sample-app");
        assert.equal(read(".env"), "KEEP=1");
    } finally {
        rmSync(cwd, { recursive: true, force: true });
    }
});
