import { probe, priceStatus, matrixElement } from "../server/maps.ts";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
const env = process.env;
if (!env.BASE_URL)
	throw new Error("BLOCKED: set BASE_URL to the deployed HTTPS origin");
const base = new URL(env.BASE_URL);
assert.equal(base.protocol, "https:");
const release = await fetch(new URL("/api/health", base), {
	redirect: "error",
});
assert.equal(release.status, 200);
const { revision } = await release.json();
assert.equal(
	revision,
	env.EXPECTED_SHA ||
		execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
);
const { venues } = await (await fetch(new URL("/api/catalogue", base))).json();
assert(
	venues.length >= 15 &&
		venues.every((v) => v.address && v.url.startsWith("https://")),
);
console.log("Deployed revision and catalogue passed", revision, venues.length);
if (env.LIVE_MAPS !== "1" || !env.MAPS_SERVER_KEY || !env.MAPS_REQUEST_LIMIT)
	throw new Error(
		"BLOCKED: Maps disabled. No provider calls. Requires LIVE_MAPS=1, MAPS_SERVER_KEY and MAPS_REQUEST_LIMIT.",
	);
const api = probe(env.MAPS_SERVER_KEY, Number(env.MAPS_REQUEST_LIMIT));
const ids = [];
for (const [id, name, branch] of [
	[
		"kababjees-do-darya",
		/kababjees/i,
		/do darya|do doria|creek side|beach ave/i,
	],
	["bbq-boat-basin", /bar.*q.*tonight/i, /boat basin|block 5/i],
]) {
	const venue = venues.find((v) => v.id === id);
	const r = await api.search(venue.name + ", " + venue.address);
	const matches = r.places?.filter(
		(x) =>
			x.id &&
			name.test(x.displayName?.text) &&
			branch.test(x.formattedAddress + " " + x.displayName?.text) &&
			/karachi/i.test(x.formattedAddress),
	);
	if (matches?.length !== 1)
		throw new Error("Manual branch review required for " + id);
	const d = await api.details(matches[0].id);
	assert(
		name.test(d.displayName?.text) &&
			branch.test(d.formattedAddress + " " + d.displayName?.text),
	);
	assert(
		d.location.latitude > 24.7 &&
			d.location.latitude < 25.1 &&
			d.location.longitude > 66.8 &&
			d.location.longitude < 67.4,
	);
	console.log(id, {
		price: priceStatus(d.priceRange),
		level: !!d.priceLevel,
		currentHours: !!d.currentOpeningHours?.periods?.length,
		regularHours: !!d.regularOpeningHours?.periods?.length,
		site: !!d.websiteUri,
		rating: Number.isFinite(d.rating),
	});
	assert(
		d.currentOpeningHours?.periods?.length ||
			d.regularOpeningHours?.periods?.length,
	);
	ids.push(matches[0].id);
}
const routes = await api.route(...ids);
assert(
	Array.isArray(routes) && routes.length === 1 && matrixElement(routes[0]),
);
console.log("Directed route present. Calls including retries", api.count());
