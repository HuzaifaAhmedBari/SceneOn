import { build } from "vite";
import { execFileSync } from "node:child_process";
import {
	readFileSync,
	writeFileSync,
	readdirSync,
	mkdirSync,
	cpSync,
	existsSync,
} from "node:fs";
const sha = execFileSync("git", ["rev-parse", "HEAD"], {
	encoding: "utf8",
}).trim();
await build({ build: { outDir: "dist/client", assetsInlineLimit: 0 } });
const files = {};
for (const name of readdirSync("dist/client", { recursive: true })) {
	const type = {
		svg: "image/svg+xml",
		js: "text/javascript",
		css: "text/css",
		html: "text/html",
		woff2: "font/woff2",
		webp: "image/webp",
		jpg: "image/jpeg",
	}[name.split(".").pop()];
	if (type)
		files["/" + name.replaceAll("\\", "/")] = [
			type,
			readFileSync("dist/client/" + name, "base64"),
		];
}
mkdirSync(".tmp", { recursive: true });
writeFileSync(".tmp/assets.ts", "export default " + JSON.stringify(files));
if (!existsSync("data/catalogue.json")) throw new Error("Catalogue missing");
await build({
	publicDir: false,
	ssr: { noExternal: true },
	define: { __VERSION__: JSON.stringify(sha) },
	build: {
		ssr: "server/index.ts",
		outDir: "dist/server",
		minify: true,
		rolldownOptions: { output: { entryFileNames: "index.js" } },
	},
});
cpSync("drizzle", "dist/drizzle", { recursive: true });
writeFileSync("dist/build-id", Date.now().toString());
