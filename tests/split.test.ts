import assert from "node:assert/strict";
import test from "node:test";
import { paisa, splitReceipt } from "../core/split.ts";
import { demo } from "../core/demo.ts";
import { plan } from "../core/planner.ts";

test("Five dinners, three players. Every share matches the planner and the Rs 9,050 bill", () => {
	const p = plan(demo("2026-12-19"))[0];
	const receipt = splitReceipt(5, [
		{ amount: 725000, seats: [0, 1, 2, 3, 4] },
		{ amount: 180000, seats: [2, 3, 4] },
	]);
	assert.deepEqual(receipt.totals, [145000, 145000, 205000, 205000, 205000]);
	assert.deepEqual(
		receipt.totals,
		["ayesha", "bilal", "hira", "omar", "judge"].map(
			(id) => p.shares[id].total,
		),
	);
	assert.equal(receipt.total, p.total);
});
test("A skipped activity costs zero and the last paisa is accounted for", () => {
	const r = splitReceipt(3, [
		{ amount: 10000, seats: [2, 1, 0] },
		{ amount: 501, seats: [1, 2] },
	]);
	assert.deepEqual(r.parts, [
		[3334, 3333, 3333],
		[0, 251, 250],
	]);
	assert.equal(r.total, 10501);
	for (let n = 1; n <= 8; n++)
		for (let a = 0; a < 300; a++) {
			const result = splitReceipt(n, [
				{ amount: a, seats: Array.from({ length: n }, (_, i) => i) },
			]);
			assert.equal(
				result.totals.reduce((x, y) => x + y),
				a,
			);
			assert(Math.max(...result.totals) - Math.min(...result.totals) <= 1);
		}
});
test("Reject empty groups, duplicate diners and fractional paisa", () => {
	assert.equal(paisa("3513.89"), 351389);
	for (const value of ["", "1e4", "-12", "1.006", "1000001"])
		assert.equal(paisa(value), null);
	for (const seats of [[], [0, 0], [1, 3], [-1]])
		assert.throws(() => splitReceipt(3, [{ amount: 500, seats }]));
});
