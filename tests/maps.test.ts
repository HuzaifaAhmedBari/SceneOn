import { test } from "node:test";
import assert from "node:assert/strict";
import { probe, matrixElement, priceStatus } from "../server/maps.ts";
test("simulated matrix rejects bad status, direction, units and missing routes", () => {
	const ok = {
		originIndex: 0,
		destinationIndex: 0,
		status: {},
		condition: "ROUTE_EXISTS",
		duration: "61s",
		distanceMeters: 125,
	};
	assert.deepEqual(matrixElement(ok), { meters: 125, minutes: 2 });
	for (const patch of [
		{ status: { code: 7 } },
		{ originIndex: 2 },
		{ condition: "ROUTE_NOT_FOUND" },
		{ duration: "2h" },
		{ distanceMeters: -1 },
	])
		assert.equal(matrixElement({ ...ok, ...patch }), null);
});
test("separate numerical coverage outcomes", () => {
	const p = { currencyCode: "PKR", units: "100" };
	const range = { startPrice: p, endPrice: p };
	assert.deepEqual(
		[
			undefined,
			{},
			"100",
			range,
			{ ...range, endPrice: { ...p, currencyCode: "USD" } },
		].map(priceStatus),
		["absent", "incomplete", "malformed", "valid", "mismatched"],
	);
});
test("simulated auth, malformed body, timeout, throttling, bounded retries and duplicate suppression", async () => {
	for (const status of [401, 403]) {
		const p = probe("test", 2, async () => new Response("", { status }));
		await assert.rejects(p.details("id"), /HTTP/);
		assert.equal(p.count(), 1);
	}
	await assert.rejects(
		probe("test", 1, async () => new Response("bad")).details("id"),
		/Invalid/,
	);
	await assert.rejects(
		probe("test", 2, async () => {
			throw new Error("timeout");
		}).search("a"),
		/unreachable/,
	);
	const q = probe("test", 2, async () => new Response("", { status: 429 }));
	await Promise.all([
		assert.rejects(q.search("a"), /busy/),
		assert.rejects(q.search("a"), /busy/),
	]);
	assert.equal(q.count(), 2);
	await assert.rejects(q.search("b"), /limit/);
});
