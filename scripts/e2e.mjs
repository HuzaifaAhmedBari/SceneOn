import { chromium } from "playwright";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
const url = process.env.BASE_URL || "http://localhost:4173";
const sha = execFileSync("git", ["rev-parse", "HEAD"], {
	encoding: "utf8",
}).trim();
mkdirSync(".tmp", { recursive: true });
const browser = await chromium.launch({
	channel: process.env.CHROME_CHANNEL || "chrome",
});
const errors = [];
const open = async (width, height) => {
	const p = await browser.newPage({
		viewport: { width, height },
		permissions: ["clipboard-read", "clipboard-write"],
		reducedMotion: "reduce",
	});
	p.on("pageerror", (e) => errors.push(e.message));
	p.setDefaultTimeout(15000);
	return p;
};
const snap = async (p, s) => {
	await p.evaluate(() => document.fonts.ready);
	assert(
		await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
		s + " horizontal overflow",
	);
	await p.screenshot({ path: ".tmp/" + s + ".png", fullPage: true });
};
const click = (p, id) => p.getByTestId(id).click();
const cost = async (p, v) =>
	p.getByTestId("total").filter({ hasText: v }).waitFor();
const clip = (p) => p.evaluate(() => navigator.clipboard.readText());
const clean = async (p) => {
	if (!p.url().includes("#plan/")) return;
	const id = p.url().split("/").pop();
	const post = async (action, rev) =>
		p.request.post(url + "/api", {
			headers: { "x-sceneon": "1" },
			data: {
				action,
				id,
				rev,
				value: null,
				key: crypto.randomUUID().replaceAll("-", ""),
			},
		});
	const g = await (await post("read")).json();
	if (g.owner) assert.ok((await post("leave", g.rev)).ok());
};
try {
	const p = await open(1440, 900);
	const health = await (await p.request.get(url + "/api/health")).json();
	assert.equal(health.revision, sha);
	const outage = await open(390, 844);
	await outage.route("**/api/catalogue", (route) =>
		route.fulfill({ status: 503, json: { error: "Unavailable" } }),
	);
	await outage.goto(url);
	await outage
		.getByText("Using saved menu prices.", { exact: false })
		.waitFor();
	await outage.getByTestId("create").waitFor();
	await outage.goto(url + "/split");
	await outage.getByTestId("receipt").filter({ hasText: "6,695" }).waitFor();
	await outage.close();
	await p.goto(url);
	await p.getByTestId("create").waitFor();
	await p.getByRole("button", { name: "SceneOn", exact: true }).waitFor();
	await snap(p, "desktop");
	await click(p, "demo");
	await click(p, "save");
	await cost(p, "1,421.20");
	await snap(p, "submission");
	const demoShares = await p
		.getByTestId("example-split")
		.locator(".share-row strong")
		.allTextContents();
	assert.deepEqual(demoShares.sort(), [
		"Rs 1,171.20",
		"Rs 1,171.20",
		"Rs 1,421.20",
		"Rs 1,421.20",
		"Rs 1,421.20",
	]);
	const split = await open(390, 844);
	await split.goto(url + "/split");
	const receipt = split.getByTestId("receipt");
	await receipt.filter({ hasText: "6,695" }).waitFor();
	assert.deepEqual(
		await receipt.locator(".share-row strong").allTextContents(),
		["Rs 1,189", "Rs 1,189", "Rs 1,439", "Rs 1,439", "Rs 1,439"],
	);
	await snap(split, "split");
	const seat5 = split
		.getByTestId("entry-1")
		.getByRole("button", { name: "Friend 5" });
	await seat5.click();
	await receipt.filter({ hasText: "6,595" }).waitFor();
	assert.match(await receipt.innerText(), /1,514/);
	await seat5.click();
	const bills = split.getByLabel("Final bill for this stop");
	await bills.first().fill("7250");
	await bills.last().fill("1800");
	await receipt.filter({ hasText: "9,050" }).waitFor();
	assert.deepEqual(
		(await receipt.locator(".share-row strong").allTextContents()).sort(),
		["Rs 1,450", "Rs 1,450", "Rs 2,050", "Rs 2,050", "Rs 2,050"],
	);
	await receipt.getByText("Copy split").click();
	assert.match(await clip(split), /Bill total · Rs 9,050/);
	await seat5.click();
	assert.equal(await bills.last().inputValue(), "");
	await split.setViewportSize({ width: 320, height: 690 });
	await snap(split, "split-small");
	await split.goto(url + "/venues");
	await split.getByRole("searchbox").fill("Do Darya");
	const place = split
		.locator(".place-card")
		.filter({ hasText: "Kababjees" })
		.first();
	await place.locator("summary").first().click();
	await place.getByLabel("Listed order").selectOption("1");
	await snap(split, "search");
	await place.getByText("Split bill").click();
	await receipt.filter({ hasText: "4,925" }).waitFor();
	await split.getByText("Start blank").click();
	await bills.first().fill("123.42");
	assert.deepEqual(
		await receipt.locator(".share-row strong").allTextContents(),
		["Rs 24.69", "Rs 24.69", "Rs 24.68", "Rs 24.68", "Rs 24.68"],
	);
	await p.screenshot({
		path: ".tmp/train.png",
		clip: { x: 0, y: 0, width: 1440, height: 900 },
	});
	await click(p, "offer");
	await cost(p, "1,659");
	await click(p, "offer");
	await cost(p, "1,421.20");
	await click(p, "gaming");
	await cost(p, "1,171.20");
	await p
		.locator(".bill-row")
		.filter({ hasText: "Gaming" })
		.filter({ hasText: "2 joining" })
		.waitFor();
	await click(p, "offer");
	await cost(p, "1,409");
	await p.getByText("Rs 7,545", { exact: true }).first().waitFor();
	await click(p, "offer");
	await cost(p, "1,171.20");
	await p.getByRole("button", { name: "Itinerary", exact: true }).click();
	await click(p, "why");
	await click(p, "route");
	await p.getByRole("button", { name: "Bill", exact: true }).click();
	await click(p, "approve");
	await p.getByText("Everyone included has approved").waitFor();
	await p.getByRole("button", { name: "Share", exact: true }).first().click();
	await click(p, "copy-plan");
	const summary = await clip(p);
	assert(
		!/budget|Judge|#join|2,600/.test(summary) && summary.includes("Agreed"),
	);
	const whatsapp = await p
		.getByRole("link", { name: "WhatsApp", exact: true })
		.getAttribute("href");
	assert.equal(
		new URL(whatsapp).searchParams.get("text"),
		summary.replaceAll("\r\n", "\n"),
	);
	assert.match(summary, /https:\/\/maps\.google\.com\/\?q=/);
	assert.match(summary, /\d{1,2}:\d{2}\s*[AP]M/);
	assert.match(summary, /\d+ going/);
	assert.doesNotMatch(summary, /Booking (unconfirmed|confirmed)/i);
	const saving = p.waitForEvent("download");
	await p.getByText("My calendar").click();
	const contents = readFileSync(await (await saving).path(), "utf8");
	assert(
		contents.includes("T140000Z") &&
			!contents.includes("Panda Gaming Zone") &&
			contents.includes("Soft Swirl"),
	);
	await p.reload();
	await cost(p, "1,171.20");
	const before = p.url();
	await p.getByText("Reset demo").click();
	await p.getByTestId("save").waitFor();
	assert.notEqual(p.url(), before);
	await clean(p);
	const host = await open(390, 844),
		friend = await open(320, 680);
	await host.goto(url);
	await snap(host, "mobile");
	await click(host, "create");
	const selected = host.locator('[aria-pressed="true"]').first();
	const inactive = host.locator('[aria-pressed="false"]').first();
	assert.notEqual(
		await selected.evaluate((el) => getComputedStyle(el).backgroundColor),
		await inactive.evaluate((el) => getComputedStyle(el).backgroundColor),
	);
	await snap(host, "create");
	await click(host, "create-submit");
	await click(host, "copy-invite");
	const message = (await clip(host)).replaceAll("\r\n", "\n");
	const invite = message.split("\n").at(-1);
	assert.equal(
		new URL(
			await host.locator(".share-actions a").getAttribute("href"),
		).searchParams.get("text"),
		message,
	);
	assert(invite.startsWith(url + "/#j/"));
	const payload = [];
	host.on("response", async (r) => {
		if (r.url().endsWith("/api")) payload.push(await r.text().catch(() => ""));
	});
	await friend.goto(invite);
	await friend.getByTestId("name").fill("Sana");
	await friend.locator("#budget").fill("3781");
	await snap(friend, "small-answer");
	await friend.context().setOffline(true);
	await click(friend, "save");
	await friend.getByRole("alert").waitFor();
	await friend.context().setOffline(false);
	assert.equal(await friend.locator("#budget").inputValue(), "3781");
	await click(friend, "save");
	await host.getByTestId("count").filter({ hasText: "1 of 5" }).waitFor();
	await snap(host, "updated");
	await snap(friend, "small-plan");
	assert(payload.length > 0 && !payload.some((s) => s.includes("3781")));
	await host.reload();
	await host.getByTestId("count").filter({ hasText: "1 of 5" }).waitFor();
	await clean(host);
	// Synthetic amounts in an isolated real-mode group. Never promote to venue data.
	const quotes = await open(360, 740);
	await quotes.goto(url);
	await click(quotes, "create");
	await quotes.getByText("Choose a branch or add a quote").click();
	const branch = quotes
		.locator('select:has(option[value="kababjees-do-darya"])')
		.first();
	await branch.selectOption("kababjees-do-darya");
	await click(quotes, "create-submit");
	await quotes.getByText("Add my private reply").click();
	try {
		await quotes.getByTestId("name").fill("Test");

		await click(quotes, "save");
		await quotes.getByText("Update estimates · optional").click();
		const gaming = quotes.getByTestId("quote-Gaming");
		await gaming.getByLabel("All-in price").fill("700");
		if (await gaming.getByLabel("Opens").isVisible()) {
			await gaming.getByLabel("Opens").fill("16:00");
			await gaming.getByLabel("Closes").fill("23:45");
		}
		await gaming.getByRole("checkbox").check();
		await gaming.getByRole("button").click();
		await cost(quotes, "1,889");
		await quotes.getByText("Update estimates · optional").click();
		const dinner = quotes.getByTestId("quote-Dinner");
		await dinner.getByLabel("All-in price").fill("1200.19");
		await dinner.getByRole("checkbox").check();
		await dinner.getByRole("button").click();
		await cost(quotes, "1,900.19");
		await quotes.reload();
		await cost(quotes, "1,900.19");
	} finally {
		await clean(quotes);
	}
	assert.deepEqual(errors, []);
	const report = {
		sha,
		passed: true,
		completedAt: new Date().toISOString(),
		url,
		checks: [
			"homepage and bill splitting remain usable during a catalogue 503",
			"five shares, menu estimate, attendance, receipt overrides, copy and invalidation",
			"desktop, mobile and 320px overflow",
			"DHA demo, dinner discount, attendance, payer withdrawal, approval",
			"sanitized summary, personal ICS UTC and reset",
			"two browsers, invitation, offline retry, privacy sentinel and persistence",
			"partial prices, host-supplied hours, two all-in quotes and recalculation after reload",
		],
	};
	writeFileSync(".tmp/e2e.json", JSON.stringify(report, null, 2));
	console.log(report);
} finally {
	await browser.close();
}
