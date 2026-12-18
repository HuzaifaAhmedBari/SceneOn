import test from "node:test";
import assert from "node:assert/strict";
import { mapSearchUrl, planShareText } from "../src/share.ts";

test("map links use a concise branch and city search", () => {
	const url = new URL(
		mapSearchUrl({ name: "Kababjees · Do Darya", area: "DHA" }),
	);
	assert.equal(url.hostname, "maps.google.com");
	assert.equal(url.searchParams.get("q"), "Kababjees Do Darya DHA Karachi");
	assert.equal(
		new URL(
			mapSearchUrl({ name: "Xander’s · Clifton", area: "Clifton" }),
		).searchParams.get("q"),
		"Xander’s Clifton Karachi",
	);
});

test("shared plans contain map links and costs without time or booking claims", () => {
	const plan = {
		date: "2026-12-19",
		total: 250000,
		stops: [{ venue: { name: "Cafe Nu", area: "DHA" } }],
	};
	assert.equal(
		planShareText(plan, true, false),
		[
			"SceneOn · Agreed · 19 Dec '26",
			"1. Cafe Nu",
			"https://maps.google.com/?q=Cafe+Nu+DHA+Karachi",
			"Group estimate · Rs 2,500",
		].join("\n"),
	);
	assert.match(
		planShareText(plan, false, true),
		/^Demo group · SceneOn · Proposed/,
	);
});
