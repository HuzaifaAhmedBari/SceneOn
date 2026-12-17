import test from "node:test";
import assert from "node:assert/strict";
import { potential } from "../server/potential.ts";
import { plan } from "../core/planner.ts";
import type { Reply, Venue } from "../core/types.ts";
import catalogue from "../data/catalogue.json" with { type: "json" };
const now = Date.parse("2026-12-17T23:00:00+05:00");
const date = "2026-12-19";
const r: Reply = {
	id: "a",
	name: "A",
	windows: [{ date, start: 1140, end: 1320 }],
	interests: { Dinner: "yes" },
	budget: 3000,
	card: {
		bank: "Bank AL Habib",
		product: "Visa Signature Debit",
		willing: true,
	},
};
const p = plan({
	venues: catalogue as Venue[],
	dates: [date],
	expected: 5,
	anchor: "Dinner",
	branchId: "kababjees-do-darya",
	quoteRupees: 2200,
	optional: [],
	now,
	replies: ["a", "b", "c", "d", "e"].map((id) => ({ ...r, id })),
})[0];
test("private potential never enters quotes, approval totals or real discounts", () => {
	const before = JSON.stringify(p);
	assert.equal(potential(p, r, now)?.ceiling, 200000);
	assert.equal(
		potential(
			p,
			{ ...r, card: { ...r.card!, product: "Mastercard Platinum Credit" } },
			now,
		)?.ceiling,
		150000,
	);
	assert.equal(p.saved, 0);
	assert.equal(p.total, 1100000);
	assert.equal(JSON.stringify(p), before);
});
test("unresolved, conflicting, expired and withdrawn leads stay hidden", () => {
	for (const card of [
		{ ...r.card!, willing: false },
		{ ...r.card!, product: "Visa Platinum Debit" },
		{ ...r.card!, bank: "Other" },
	])
		assert.equal(potential(p, { ...r, card }, now), undefined);
	assert.equal(potential({ ...p, date: "2027-04-01" }, r, now), undefined);
	assert.equal(potential(p, r, now + 8 * 86400000), undefined);
	assert.equal(potential(p, { ...r, id: "outsider" }, now), undefined);
});
