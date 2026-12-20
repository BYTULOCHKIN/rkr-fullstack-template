import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const version = "v1.35.1";
// SHA-256 digests published with the official GitHub release.
const digests = {
    "windows-amd64": "9d2c3cff5066130b4ec441a6d4e8bc53bc291ad9eaaab640ae120f912d708d27",
    "windows-arm64": "bceff850783c924a67ca5dbe9ee56efdaf651bc90f6d91d40058a17afaac41cd",
    "linux-amd64": "f4c0d62fcb32faa9747037990dc7667a255224055c9ed482511448fd85e94e20",
    "linux-arm64": "50d1fbf5d9bb63c0eb283ec6061ae3bbe22ad37ec18115687303355514730874",
    "darwin-amd64": "53ef44158d9219f17f6373f7f5abee0febe65f1affecff3808b2390e7932484b",
    "darwin-arm64": "b4a10f859ceaef30f19aa320571a4ea0c885d127e67dcede2bb4da66dd15443a",
};

async function install(dir) {
    const windows = process.platform === "win32";
    const target = (windows ? "windows" : process.platform) + "-" + (process.arch === "x64" ? "amd64" : process.arch);
    if (!digests[target]) throw Error("Unsupported Mailpit platform: " + target);
    const name = windows ? "mailpit.exe" : "mailpit";
    const bin = join(dir, "bin", version, target);
    const executable = join(bin, name);
    if (existsSync(executable)) return executable;

    const archive = "mailpit-" + target + (windows ? ".zip" : ".tar.gz");
    console.log("Downloading Mailpit", version, "for", target);
    const response = await fetch("https://github.com/axllent/mailpit/releases/download/" + version + "/" + archive, {
        signal: AbortSignal.timeout(90000),
    });
    if (!response.ok) throw Error("Mailpit download failed: HTTP " + response.status);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (createHash("sha256").update(bytes).digest("hex") !== digests[target])
        throw Error("Mailpit checksum mismatch. Refusing to install.");
    await mkdir(bin, { recursive: true });
    const temp = await mkdtemp(join(bin, "install-"));
    try {
        await writeFile(join(temp, archive), bytes);
        execFileSync("tar", ["-xf", archive, name], { cwd: temp, windowsHide: true });
        await rename(join(temp, name), executable);
    } finally {
        await rm(temp, { recursive: true, force: true });
    }
    return executable;
}

async function checkPort(port) {
    const server = createServer();
    await new Promise((ok, fail) => {
        server.once("error", () => fail(Error("Mailpit needs 127.0.0.1:" + port + ". Stop the conflicting service.")));
        server.listen(port, "127.0.0.1", () => server.close(ok));
    });
}

export async function startMailpit(dir) {
    await Promise.all([checkPort(1025), checkPort(8025)]);
    const executable = await install(dir);
    // Ignore inherited relay and forwarding settings. Local mail must stay local.
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^MP_/i.test(key)));
    const child = spawn(
        executable,
        [
            "--listen",
            "127.0.0.1:8025",
            "--smtp",
            "127.0.0.1:1025",
            "--database",
            join(dir, "mailpit.db"),
            "--disable-version-check",
            "--quiet",
        ],
        { env, stdio: "inherit", windowsHide: true },
    );
    let failure;
    child.once("error", (err) => {
        failure = err;
    });
    const stop = () => child.kill();
    child.once("exit", (code) => {
        process.off("exit", stop);
        if (code) console.error("Mailpit exited. Restart dev:local to restore local mail.");
    });
    process.once("exit", stop);
    try {
        for (let i = 0; i < 60; i++) {
            if (failure) throw failure;
            if (child.exitCode !== null || child.signalCode) throw Error("Mailpit stopped during startup");
            const ready = await fetch("http://127.0.0.1:8025/readyz", { signal: AbortSignal.timeout(500) }).catch(
                () => null,
            );
            if (ready?.ok) {
                console.log("Local inbox: http://localhost:8025");
                return child;
            }
            await delay(150);
        }
        throw Error("Mailpit did not become ready on port 8025");
    } catch (error) {
        stop();
        throw error;
    }
}
