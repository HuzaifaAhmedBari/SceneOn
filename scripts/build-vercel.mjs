import { build } from "vite";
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
		outDir: "dist/client",
		assetsInlineLimit: 0,
	},
});

await build({
	publicDir: false,
	ssr: { noExternal: ["zod"] },
	build: {
		ssr: "server/vercel.js",
		outDir: "dist/function",
		rolldownOptions: { output: { entryFileNames: "handler.mjs" } },
	},
});
