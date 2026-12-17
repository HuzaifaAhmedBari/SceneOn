import files from "../.tmp/assets.ts";
import { api } from "./api.ts";
declare const __VERSION__: string;
const assets: Record<string, string[]> = files;
export default {
	async fetch(req: Request, env: { DB: Parameters<typeof api>[1] }) {
		const path = new URL(req.url).pathname;
		if (path.startsWith("/api")) return api(req, env.DB, __VERSION__);
		const file = Object.hasOwn(assets, path)
			? assets[path]
			: assets["/index.html"];
		return new Response(
			Uint8Array.from(atob(file[1]), (c) => c.charCodeAt(0)),
			{
				headers: {
					"Content-Type": file[0],
					"Cache-Control": path.startsWith("/assets/")
						? "public,max-age=31536000,immutable"
						: "no-cache",
					"Content-Security-Policy":
						"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src https://www.google.com; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
					"Referrer-Policy": "no-referrer",
					"X-Content-Type-Options": "nosniff",
					"Permissions-Policy": "geolocation=(), camera=(), microphone=()",
				},
			},
		);
	},
};
