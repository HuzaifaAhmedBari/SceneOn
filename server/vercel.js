import { api } from "./api.ts";
import { storage, database } from "./db.js";
export async function handle(request) {
	const revision = process.env.VERCEL_GIT_COMMIT_SHA || "local";
	const url = new URL(request.url);
	if (url.pathname === "/api/health") {
		try {
			const [row] = await database().unsafe(
				"select exists(select 1 from sceneon.outings) as online, exists(select 1 from sceneon.limits) as ready",
			);
			if (!row) throw Error();
			return Response.json(
				{ revision, storage: "supabase" },
				{ headers: { "Cache-Control": "private, no-store" } },
			);
		} catch (e) {
			console.error("Supabase connection", e.code || e.name);
			return Response.json(
				{ revision, error: "Database unavailable" },
				{ status: 503, headers: { "Cache-Control": "no-store" } },
			);
		}
	}
	if (url.pathname === "/api") {
		const headers = new Headers(request.headers);
		headers.set(
			"cf-connecting-ip",
			headers.get("x-vercel-forwarded-for")?.split(",")[0] ||
				headers.get("x-real-ip") ||
				"unknown",
		);
		request = new Request(request, { headers });
	}
	return api(request, storage, revision);
}
