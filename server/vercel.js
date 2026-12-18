// The existing Worker owns membership checks, catalogue and atomic D1 writes.
// Only explicit SceneOn fields may cross this boundary in either direction.
const backend = "https://sceneon.shibi-4474.chatgpt.site";
const privateHeaders = { "Cache-Control": "private, no-store" };
const fail = (status, error) =>
	Response.json({ error }, { status, headers: privateHeaders });

export async function forward(
	request,
	path,
	send = (url, options) => fetch(url, options),
) {
	if (!["/api", "/api/health", "/api/catalogue"].includes(path))
		return fail(404, "Unknown request");
	const write = path === "/api";
	if (request.method !== (write ? "POST" : "GET"))
		return fail(405, "Method not allowed");
	const headers = new Headers();
	let body;
	if (write) {
		const origin = request.headers.get("origin");
		if (
			(origin !== null && origin !== new URL(request.url).origin) ||
			request.headers.get("x-sceneon") !== "1" ||
			request.headers.get("content-type") !== "application/json"
		)
			return fail(403, "Request refused");
		if (Number(request.headers.get("content-length")) >= 50000)
			return fail(413, "Request too large");
		body = await request.text();
		if (body.length > 12000) return fail(413, "Request too large");
		headers.set("Content-Type", "application/json");
		headers.set("X-SceneOn", "1");
		const session = request.headers
			.get("cookie")
			?.match(/(?:^|;\s*)(gs=[a-f0-9]{32})(?:;|$)/)?.[1];
		if (session) headers.set("Cookie", session);
	}
	const controller = new AbortController();
	const timeout = setTimeout(() => controller.abort(), 10000);
	try {
		const upstream = await send(backend + path, {
			method: request.method,
			headers,
			body,
			redirect: "error",
			signal: controller.signal,
		});
		if (!upstream.headers.get("content-type")?.startsWith("application/json"))
			return fail(502, "Unexpected response from SceneOn");
		const result = await upstream.json();
		const responseHeaders = new Headers(privateHeaders);
		if (write) {
			const cookies = upstream.headers.getSetCookie?.() ?? [
				upstream.headers.get("set-cookie") ?? "",
			];
			const session = cookies
				.join(", ")
				.match(/(?:^|,\s*)(gs=[a-f0-9]{32});/)?.[1];
			if (session)
				responseHeaders.set(
					"Set-Cookie",
					session + "; HttpOnly; SameSite=Lax; Path=/; Max-Age=5616000; Secure",
				);
		}
		if (path === "/api/health" && upstream.ok) {
			if (!result.revision) return fail(502, "Missing server revision");
			return Response.json(
				{
					revision: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
					backendRevision: result.revision,
				},
				{ headers: responseHeaders },
			);
		}
		return Response.json(result, {
			status: upstream.status,
			headers: responseHeaders,
		});
	} catch (error) {
		if (path === "/api/health")
			console.error("SceneOn health check", error.name);
		return fail(503, "SceneOn is temporarily unavailable. Please retry.");
	} finally {
		clearTimeout(timeout);
	}
}
