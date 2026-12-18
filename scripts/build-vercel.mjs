import { build } from "vite";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";

// Produce Build Output API v3 artifacts in a single install. These Web API
// handlers have no runtime npm dependencies and need no second installation.
const root = ".vercel/output";
await build({
	plugins: [
		{
			name: "lucide-browser-only",
			// This entry is entirely client-side. Remove the React Server Components
			// directive from Lucide's browser modules before Rolldown merges them.
			transform(code, id) {
				if (
					id.includes("/lucide-react/dist/esm/") &&
					code.startsWith('"use strict";\n"use client";')
				)
					return code.replace('"use client";', "");
			},
		},
	],
	build: {
		outDir: root + "/static",
		assetsInlineLimit: 0,
	},
});

const writeJson = (file, data) =>
	writeFileSync(file, JSON.stringify(data, null, 2));
for (const route of ["/api", "/api/catalogue", "/api/health"]) {
	const dir = root + "/functions" + route + ".func";
	mkdirSync(dir, { recursive: true });
	copyFileSync("server/vercel.js", dir + "/gateway.js");
	writeFileSync(
		dir + "/index.js",
		`import { forward } from "./gateway.js";\nexport default function handler(request) { return forward(request, ${JSON.stringify(route)}); }\n`,
	);
	writeJson(dir + "/.vc-config.json", {
		runtime: "edge",
		entrypoint: "index.js",
	});
}
writeJson(root + "/config.json", {
	version: 3,
	routes: [
		{
			src: "/(.*)",
			continue: true,
			headers: {
				"Content-Security-Policy":
					"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src https://www.google.com; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
				"Referrer-Policy": "no-referrer",
				"X-Content-Type-Options": "nosniff",
				"Permissions-Policy": "geolocation=(), camera=(), microphone=()",
			},
		},
		{ src: "/(demo|split|venues)/?", dest: "/index.html" },
	],
});
