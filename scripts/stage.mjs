import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const clean = execFileSync(
	"git",
	["status", "--porcelain", "--untracked-files=no"],
	{ encoding: "utf8" },
).trim();
assert(!clean, "Commit changes first.");
const sha = execFileSync("git", ["rev-parse", "HEAD"], {
	encoding: "utf8",
}).trim();
const report = JSON.parse(readFileSync(".tmp/e2e.json", "utf8"));
assert(report.passed && report.sha === sha);
assert(readFileSync("dist/server/index.js", "utf8").includes(sha));
assert(existsSync(".hosting/.openai/hosting.json"));
cpSync("dist/server/index.js", ".hosting/worker/index.js");
cpSync("drizzle", ".hosting/drizzle", { recursive: true });
cpSync("scripts/package-site.mjs", ".hosting/scripts/package.mjs");
writeFileSync(
	".hosting/README.md",
	"# GroupSync\n\nBuilt from https://github.com/HuzaifaAhmedBari/SceneOn/commit/" +
		sha +
		"\n",
);
