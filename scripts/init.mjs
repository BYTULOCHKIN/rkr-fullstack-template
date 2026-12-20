import { existsSync, readFileSync, writeFileSync } from "node:fs";
const args = process.argv.slice(2);
const name = args.find((arg) => !arg.startsWith("--"));
if (!name || !/^[a-z][a-z0-9-]{1,62}$/.test(name))
    throw Error("Supply a lowercase project name (2–63 letters, digits or hyphens)");
const manifest = JSON.parse(readFileSync("package.json", "utf8"));
const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
if (manifest.name !== lock.name) throw Error("Resolve the package lock mismatch first");
console.log("Project name:", manifest.name, "→", name);
if (!args.includes("--apply")) {
    console.log("Pass --apply to update the root package, lock and page title.");
} else {
    const schema = existsSync("apps/web/src/lib/schemas.ts") ? readFileSync("apps/web/src/lib/schemas.ts", "utf8") : "";
    const html = readFileSync("apps/web/index.html", "utf8");
    manifest.name = lock.name = lock.packages[""].name = name;
    for (const [file, doc] of [
        ["package.json", manifest],
        ["package-lock.json", lock],
    ])
        writeFileSync(file, JSON.stringify(doc, null, 2) + "\n");
    if (existsSync("apps/web/src/lib/schemas.ts"))
        writeFileSync(
            "apps/web/src/lib/schemas.ts",
            schema.replace(/default\('[a-zA-Z0-9 -]+'\)/, "default('" + name + "')"),
        );
    writeFileSync("apps/web/index.html", html.replace(/<title>.*?<\/title>/, "<title>" + name + "</title>"));
}
