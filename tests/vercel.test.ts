import assert from "node:assert/strict";
import test from "node:test";
import { forward } from "../server/vercel.js";

const site = "https://app.example";
const token = "gs=" + "a".repeat(32);
const payload = JSON.stringify({ action: "demo" });
function post(extra = {}, body = payload) {
	return new Request(site + "/api?debug=1", {
		method: "POST",
		headers: {
			origin: site,
			"content-type": "application/json",
			"x-sceneon": "1",
			cookie: "other=test; " + token + "; private=secret",
			authorization: "private",
			...extra,
		},
		body,
	});
}

test("Vercel rejects wrong methods, cross-site and oversized writes before forwarding", async () => {
	assert.equal((await forward(new Request(site), "/api")).status, 405);
	assert.equal((await forward(post(), "/api/catalogue")).status, 405);
	assert.equal((await forward(post(), "/api/health")).status, 405);
	assert.equal((await forward(post(), "/unexpected")).status, 404);
	for (const headers of [
		{ origin: "https://another.example" },
		{ origin: "null" },
		{ "x-sceneon": "" },
		{ "content-type": "text/plain" },
	])
		assert.equal((await forward(post(headers), "/api")).status, 403);
	assert.equal(
		(await forward(post({}, "a".repeat(12001)), "/api")).status,
		413,
	);
});

test("only the group session travels to the fixed endpoint and back", async () => {
	const session =
		token + "; HttpOnly; SameSite=Lax; Path=/; Max-Age=5616000; Secure";
	const res = await forward(
		post(),
		"/api",
		async (url: string, opts: RequestInit) => {
			assert.equal(url, "https://sceneon.shibi-4474.chatgpt.site/api");
			assert.equal(opts.redirect, "error");
			assert.equal(opts.body, payload);
			assert.deepEqual(Object.fromEntries(new Headers(opts.headers)), {
				"content-type": "application/json",
				cookie: token,
				"x-sceneon": "1",
			});
			const headers = new Headers({ "Set-Cookie": "other=unrelated" });
			headers.append("Set-Cookie", session);
			return Response.json({ error: "Stale" }, { headers, status: 409 });
		},
	);
	assert.equal(res.status, 409);
	assert.equal(res.headers.get("cache-control"), "private, no-store");
	assert.deepEqual(res.headers.getSetCookie(), [session]);
	assert.deepEqual(await res.json(), { error: "Stale" });
});

test("health distinguishes the Worker from Vercel and fails closed on upstream errors", async () => {
	const req = new Request(site + "/api/health", { headers: { cookie: token } });
	const result = await forward(
		req,
		"/api/health",
		async (_url: string, opts: RequestInit) => {
			assert.equal(new Headers(opts.headers).has("cookie"), false);
			return Response.json({ revision: "worker" });
		},
	);
	assert.deepEqual(await result.json(), {
		revision: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
		backendRevision: "worker",
	});
	assert.equal(
		(await forward(req, "/api/health", async () => new Response("HTML")))
			.status,
		502,
	);
	const unavailable = await forward(req, "/api/health", async () => {
		throw new Error("private details");
	});
	assert.equal(unavailable.status, 503);
	assert.doesNotMatch(await unavailable.text(), /private details/);
});
