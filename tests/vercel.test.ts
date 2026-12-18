import assert from "node:assert/strict";
import test from "node:test";
import { forward } from "../server/vercel.js";
import health from "../api/health.js";
import catalogue from "../api/catalogue.js";
import groups from "../api/index.js";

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
	assert.equal((await groups.fetch(new Request(site))).status, 405);
	assert.equal((await catalogue.fetch(post())).status, 405);
	assert.equal((await health.fetch(post())).status, 405);
	for (const headers of [
		{ origin: "https://another.example" },
		{ origin: "null" },
		{ "x-sceneon": "" },
		{ "content-type": "text/plain" },
	])
		assert.equal((await groups.fetch(post(headers))).status, 403);
	assert.equal((await groups.fetch(post({}, "a".repeat(12001)))).status, 413);
});

test("only the group session travels to the fixed endpoint and back", async () => {
	const session = token + "; HttpOnly; SameSite=Lax; Path=/; Secure";
	const res = await forward(
		post(),
		"/api",
		async (url, opts = {}) => {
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
		async (_url, opts = {}) => {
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
