import assert from "node:assert/strict";
import test from "node:test";
import { handle } from "../server/vercel.js";

test("the Vercel API validates input before database access", async () => {
	const site = "https://app.example/api";
	assert.equal((await handle(new Request(site))).status, 404);
	for (const origin of ["https://elsewhere.example", "null"]) {
		const res = await handle(
			new Request(site, {
				method: "POST",
				headers: {
					origin,
					"content-type": "application/json",
					"x-sceneon": "1",
				},
				body: "{}",
			}),
		);
		assert.equal(res.status, 403);
		assert.equal(res.headers.get("cache-control"), "private, no-store");
	}
	const res = await handle(new Request(site + "/catalogue"));
	assert.equal(res.status, 200);
	assert.ok((await res.json()).venues.length >= 43);
});
