import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { api } from "../server/api.ts";
import { defaultItemIndex } from "../core/venues.ts";
import { saturday } from "../src/types.ts";

const db = new DatabaseSync(":memory:");
const sql = readFileSync("drizzle/0000_groups.sql", "utf8");
db.exec(sql);
db.exec(sql);
const DB = {
	prepare(query: string) {
		const stmt = db.prepare(query);
		return {
			bind(...args: (string | number)[]) {
				return {
					first: async () => stmt.get(...args),
					run: async () => ({
						meta: { changes: Number(stmt.run(...args).changes) },
					}),
				};
			},
		};
	},
};
const key = () => crypto.randomUUID().replaceAll("-", "");
function browser() {
	let cookie = "";
	return async (
		action: string,
		id?: string,
		rev?: number,
		value: unknown = null,
		code = 200,
		k = key(),
	) => {
		const res = await api(
			new Request("http://localhost/api", {
				method: "POST",
				headers: {
					cookie,
					"content-type": "application/json",
					"x-sceneon": "1",
				},
				body: JSON.stringify({ action, key: k, id, rev, value }),
			}),
			DB,
			"test",
		);
		if (res.headers.has("set-cookie")) {
			assert.match(res.headers.get("set-cookie") || "", /HttpOnly/);
			cookie = res.headers.get("set-cookie")?.split(";")[0] || "";
		}
		assert.equal(res.status, code, action);
		assert.match(res.headers.get("cache-control") || "", /no-store/);
		return await res.json();
	};
}
const date = saturday();
const setup = {
	dates: [date],
	start: 1140,
	expected: 3,
	anchor: "Dinner",
	branchId: "kababjees-do-darya",
	quoteRupees: 1200,
	quoteHours: [900, 1420],
	optional: [],
};
const answer = (name: string, budget = 2367) => ({
	name,
	budget,
	windows: [{ date, start: 1100, end: 1300 }],
	interests: { Dinner: "yes" },
});
const approve = { over: false, payer: false, tentative: false };

test("first trip uses the private starting area and respects arrival limits", async () => {
	const host = browser();
	let g = await host("create", undefined, undefined, { ...setup, expected: 1 });
	const reply = {
		...answer("Host"),
		windows: [{ date, start: 1140, end: 1300 }],
	};
	g = await host("save", g.id, g.rev, reply);
	assert.equal(g.plans[0].stops[0].start, 1140);
	g = await host("save", g.id, g.rev, { ...reply, origin: "Do Darya" });
	assert.equal(g.plans[0].mine.transfers[0], 10);
	assert.equal(g.plans[0].stops[0].start, 1150);
	g = await host("save", g.id, g.rev, { ...reply, origin: "Bahria Town" });
	assert.equal(g.plans.length, 0);
});

test("unlisted areas cannot fall back to city-wide results and branch areas work", async () => {
	const host = browser();
	const noBranch = {
		...setup,
		branchId: undefined,
		quoteRupees: undefined,
		quoteHours: undefined,
	};
	await host(
		"create",
		undefined,
		undefined,
		{ ...noBranch, area: "Hawksbay" },
		400,
	);
	await host(
		"create",
		undefined,
		undefined,
		{ ...setup, area: "Clifton" },
		400,
	);
	let g = await host("create", undefined, undefined, {
		...noBranch,
		area: "Do Darya",
	});
	g = await host("save", g.id, g.rev, answer("Host"));
	assert.equal(g.plans[0].stops[0].venue.id, setup.branchId);
});

test("nearest-rank P30 handles single orders, ties and exact rank boundaries", () => {
	const pick = (...prices: number[]) =>
		defaultItemIndex(prices.map((rupees, i) => ({ name: String(i), rupees })));
	assert.equal(pick(250), 0);
	assert.equal(pick(1000, 400, 600), 1);
	assert.equal(pick(850, 850, 1390, 2020), 1);
	assert.equal(pick(9, 8, 7, 6, 5, 4, 3, 2, 1, 0), 7);
	assert.throws(() => pick(), RangeError);
});

test("alternative estimates select the 30th percentile order without changing menu order", async () => {
	const host = browser();
	let g = await host("create", undefined, undefined, {
		...setup,
		expected: 1,
		branchId: "nandos-dha-dinner",
	});
	g = await host("save", g.id, g.rev, answer("Host"));
	const alternatives = g.plans[0].stops[0].alternatives;
	for (const v of alternatives) {
		const prices = v.items.map((i: { price: number }) => i.price);
		assert.ok(
			prices.filter((p: number) => p < v.price).length < prices.length * 0.3,
		);
		assert.ok(
			prices.filter((p: number) => p <= v.price).length >= prices.length * 0.3,
		);
		assert.equal(v.items[v.itemIndex].price, v.price);
		assert.equal(v.items[v.itemIndex].name, v.item);
	}
	const venue = alternatives.find(
		(v: { id: string }) => v.id === setup.branchId,
	);
	assert.ok(venue);
	assert.equal(venue.items[0].price, 118900);
	assert.equal(venue.items[1].price, 98500);
	assert.equal(venue.itemIndex, 0);
	assert.equal(venue.price, 118900);
	g = await host("stop", g.id, g.rev, {
		activity: "Dinner",
		venueId: venue.id,
	});
	assert.equal(g.plans[0].total, venue.price);
	assert.equal(g.plans[0].stops[0].item, venue.item);
	assert.equal(g.approved, true);
	g = await host("stop", g.id, g.rev, {
		activity: "Dinner",
		venueId: venue.id,
		itemIndex: 1,
	});
	assert.equal(g.plans[0].total, 98500);
});

test("default approval and removing and rejoining a plan", async () => {
	const host = browser(),
		guest = browser();
	let g = await host("create", undefined, undefined, { ...setup, expected: 2 });
	const id = g.id;
	g = await guest("join", id, undefined, g.invite);
	g = await host("save", id, g.rev, answer("Host"));
	g = await guest("save", id, g.rev, answer("Guest"));
	assert.equal(g.approved, true);
	assert.equal(g.lockedVersion, g.version);
	assert.equal(g.plans[0].total, 240000);
	await guest("conflict", id, g.rev, null, 400);
	g = await guest("decline", id, g.rev);
	assert.equal(g.declined, true);
	assert.equal(g.planningCount, 1);
	assert.equal(g.plans[0].mine, undefined);
	assert.equal(g.plans[0].stops[0].count, 1);
	assert.equal(g.plans[0].total, 120000);
	assert.equal(g.lockedVersion, g.version);
	g = await guest("rejoin", id, g.rev);
	assert.equal(g.declined, false);
	assert.equal(g.planningCount, 2);
	assert.equal(g.approved, true);
	assert.equal(g.plans[0].total, 240000);
	g = await guest("decline", id, g.rev);
	await guest("leave", id, g.rev);
	assert.equal((await host("read", id)).planningCount, 2);
});

test("the itinerary remains viewable when everyone opts out", async () => {
	const host = browser();
	let g = await host("create", undefined, undefined, { ...setup, expected: 1 });
	g = await host("save", g.id, g.rev, answer("Host"));
	const venue = g.plans[0].stops[0].venue.id;
	g = await host("decline", g.id, g.rev);
	assert.equal(g.plans[0].stops[0].venue.id, venue);
	assert.equal(g.plans[0].stops[0].count, 0);
	assert.equal(g.plans[0].total, 0);
	assert.equal(g.plans[0].mine, undefined);
	g = await host("rejoin", g.id, g.rev);
	assert.equal(g.plans[0].total, 120000);
});

test("spending above a preferred budget still requires explicit consent", async () => {
	const host = browser();
	let g = await host("create", undefined, undefined, { ...setup, expected: 1 });
	g = await host("save", g.id, g.rev, answer("Host", 700));
	assert.equal(g.plans[0].mine.over, true);
	assert.equal(g.approved, false);
	await host("approve", g.id, g.rev, approve, 400);
	g = await host("approve", g.id, g.rev, { ...approve, over: true });
	assert.equal(g.approved, true);
	assert.equal(g.lockedVersion, g.version);
});
test("authenticated seats, private projection, revocation, retry, stale consent, lock and proposed change", async () => {
	const host = browser(),
		b = browser(),
		c = browser(),
		outsider = browser();
	let state = await host("create", undefined, undefined, setup);
	const { id, invite } = state;
	await outsider("read", id, undefined, null, 403);
	state = await host("rotate", id, state.rev);
	await outsider("join", id, undefined, invite, 403);
	const newInvite = state.invite;
	const bSeat = await b("join", id, undefined, state.invite);
	assert.equal(bSeat.invite, undefined);
	await b("rotate", id, bSeat.rev, null, 403);
	state = await c("join", id, undefined, state.invite);
	await outsider("join", id, undefined, newInvite, 409);
	await b("save", id, bSeat.rev, answer("B"), 409);
	const nonce = key(),
		old = state.rev;
	const hidden = {
		...answer("B", 1763),
		origin: "hidden-area",
		card: { bank: "private-bank", product: "private-tier", willing: true },
	};
	state = await b("save", id, old, hidden, 200, nonce);
	assert.equal((await b("save", id, old, hidden, 200, nonce)).rev, state.rev);
	const checked = await host("read", id);
	assert.doesNotMatch(
		JSON.stringify(checked),
		/1763|hidden-area|private-bank|private-tier|shares|exampleSplit|payer|budget|windows/,
	);
	assert.equal(checked.names.length, 1);
	await c("save", id, state.rev, { ...answer("C"), id: "other" }, 400);
	state = await c("save", id, state.rev, answer("C"));
	state = await host("save", id, state.rev, answer("Host"));
	const start = state.rev;
	state = await b("approve", id, start, approve);
	await host("approve", id, start, approve, 409);
	state = await host("approve", id, state.rev, approve);
	assert.equal(state.locked.total, 360000);
	state = await c("approve", id, state.rev, approve);
	assert.equal(state.locked.total, 360000);
	assert.equal(state.plans[0].exampleSplit, undefined);
	assert.equal(state.locked.exampleSplit, undefined);
	state = await host("setup", id, state.rev, { ...setup, quoteRupees: 1250 });
	assert.equal(state.locked.total, 375000);
	assert.equal(state.plans[0].total, 375000);
	assert.equal(state.confirmed, 3);
	await c("leave", id, state.rev);
	await c("read", id, undefined, null, 403);
	const updated = await host("read", id);
	assert.equal(updated.locked, undefined);
	await host("leave", id, updated.rev);
	await b("read", id, undefined, null, 404);
});
test("main orders default to P30, respect hard limits, and yield to index zero and quotes", async () => {
	const host = browser();
	const outing = {
		...setup,
		expected: 1,
		anchor: "Dessert",
		branchId: "soft-swirl-dha",
		quoteRupees: undefined,
	};
	const guest = { ...answer("Host"), interests: { Dessert: "yes" } };
	let g = await host("create", undefined, undefined, outing);
	g = await host("save", g.id, g.rev, { ...guest, budget: 250, max: 250 });
	assert.equal(g.plans.length, 0);
	g = await host("save", g.id, g.rev, guest);
	assert.equal(g.plans[0].total, 29000);
	assert.equal(g.plans[0].stops[0].item, "Chocolate Oreo swirl");
	g = await host("setup", g.id, g.rev, { ...outing, itemIndex: 0 });
	assert.equal(g.plans[0].total, 22000);
	g = await host("setup", g.id, g.rev, {
		...outing,
		itemIndex: 0,
		quoteRupees: 251.75,
	});
	assert.equal(g.plans[0].total, 25175);
	assert.equal(g.plans[0].stops[0].source, "group");
});

test("editing a dinner quote keeps a manual dessert order and respects its own quote", async () => {
	const host = browser();
	const outing = { ...setup, expected: 1, optional: ["Dessert"] };
	let g = await host("create", undefined, undefined, outing);
	g = await host("save", g.id, g.rev, {
		...answer("Host"),
		windows: [{ date, start: 1080, end: 1410 }],
		interests: { Dinner: "yes", Dessert: "yes" },
	});
	g = await host("stop", g.id, g.rev, {
		activity: "Dessert",
		venueId: "soft-swirl-dha",
		itemIndex: 0,
	});
	assert.equal(g.plans[0].total, 142000);
	g = await host("setup", g.id, g.rev, { ...outing, quoteRupees: 1300 });
	assert.equal(g.plans[0].stops[1].item, "Chocolate swirl");
	assert.equal(g.plans[0].total, 152000);
	g = await host("setup", g.id, g.rev, {
		...outing,
		additionalQuotes: [{ branchId: "soft-swirl-dha", quoteRupees: 321 }],
	});
	assert.equal(g.plans[0].total, 152100);
});

test("demo isolation and real server recomputation", async () => {
	const a = browser(),
		b = browser();
	const g = await a("demo"),
		h = await b("demo");
	assert.notEqual(h.id, g.id);
	await b("read", g.id, undefined, null, 403);
	const p = await a("save", g.id, g.rev, {
		...answer("Judge", 2600),
		windows: [{ date, start: 1080, end: 1410 }],
		interests: { Dinner: "yes", Dessert: "yes", Gaming: "yes" },
	});
	assert.equal(p.plans[0].mine.total, 149120);
	assert.equal(p.plans[0].mine.full, 172900);
	assert.deepEqual(p.plans[0].mine.byStop, [95120, 25000, 29000]);
	assert.equal(p.plans[0].stops[2].item, "Chocolate Oreo swirl");
	assert.equal(p.plans[0].stops[1].count, 3);
	assert.deepEqual(
		p.plans[0].stops.map((s: { venue: { id: string } }) => s.venue.id),
		["kababjees-do-darya", "panda-dha", "soft-swirl-dha"],
	);
	assert.equal((await a("approve", g.id, p.rev, approve)).locked.total, 695600);
	const prev = await a("read", g.id);
	const changed = await a("save", g.id, prev.rev, {
		...answer("Judge", 2600),
		windows: [{ date, start: 1080, end: 1410 }],
		interests: { Dinner: "yes", Dessert: "yes", Gaming: "skip" },
	});
	assert.equal(changed.locked.total, 670600);
	assert.equal(changed.plans[0].mine.total, 124120);
	assert.equal(changed.plans[0].total, 670600);
	assert.equal(
		(await a("approve", g.id, changed.rev, approve)).locked.total,
		670600,
	);
	assert.equal((await b("read", h.id)).names.length, 4);
});
test("changing one stop preserves the others and reapplies default approval", async () => {
	const host = browser(),
		guest = browser();
	let g = await host("demo");
	g = await host("save", g.id, g.rev, {
		...answer("Guest", 4000),
		windows: [{ date, start: 1080, end: 1410 }],
		interests: { Dinner: "yes", Gaming: "yes", Dessert: "yes" },
	});
	const before = g.plans[0];
	const dessert = before.stops.find(
		(s: { venue: { activity: string } }) => s.venue.activity === "Dessert",
	);
	const alternative = dessert.alternatives.find(
		(v: { id: string; area: string }) => v.area === "DHA",
	);
	assert.ok(alternative);
	await guest(
		"stop",
		g.id,
		g.rev,
		{ activity: "Dessert", venueId: alternative.id },
		403,
	);
	g = await host("approve", g.id, g.rev, approve);
	g = await host("stop", g.id, g.rev, {
		activity: "Dessert",
		venueId: alternative.id,
		itemIndex: 0,
	});
	assert.equal(
		g.plans[0].stops.find(
			(s: { venue: { activity: string } }) => s.venue.activity === "Dessert",
		).venue.id,
		alternative.id,
	);
	assert.deepEqual(
		g.plans[0].stops
			.slice(0, 2)
			.map((s: { venue: { id: string } }) => s.venue.id),
		before.stops.slice(0, 2).map((s: { venue: { id: string } }) => s.venue.id),
	);
	assert.equal(g.approved, true);
	assert.equal(g.lockedVersion, g.version);
	const dessertMenu = dessert.alternatives.find(
		(v: { area: string; items: unknown[] }) =>
			v.area === "DHA" && v.items.length > 1,
	);
	assert.ok(dessertMenu);
	g = await host("stop", g.id, g.rev, {
		activity: "Dessert",
		venueId: dessertMenu.id,
		itemIndex: 1,
	});
	assert.equal(
		g.plans[0].stops.find(
			(s: { venue: { activity: string } }) => s.venue.activity === "Dessert",
		).item,
		dessertMenu.items[1].name,
	);
	await host(
		"stop",
		g.id,
		g.rev,
		{ activity: "Dessert", venueId: "missing" },
		400,
	);
	assert.equal((await host("read", g.id)).rev, g.rev);
});
test("reject cross-origin writes, sensitive strings and malformed inputs", async () => {
	assert.equal(
		(
			await api(
				new Request("http://localhost/api", {
					method: "POST",
					headers: {
						origin: "https://example.org",
						"x-sceneon": "1",
						"content-type": "application/json",
					},
				}),
				DB,
				"test",
			)
		).status,
		403,
	);
	const a = browser(),
		g = await a("demo");
	await a("save", g.id, g.rev, answer("1234567891234567"), 400);
	await a("save", g.id, g.rev, answer("A", -50), 400);
	await a("save", g.id, g.rev, { ...answer("A"), max: 100 }, 400);
});
