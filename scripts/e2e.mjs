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
	assert.match(await p.locator(".ticket").innerText(), /Rs 1,729/);
	assert.match(await p.locator(".ticket").innerText(), /Rs 290/);
	await snap(p, "desktop");
	await click(p, "demo");
	await click(p, "save");
	await cost(p, "1,491.20");
	await p.getByText("Rs 6,956", { exact: true }).first().waitFor();
	await snap(p, "submission");
	const demoShares = await p
		.getByTestId("example-split")
		.locator(".share-row strong")
		.allTextContents();
	assert.deepEqual(demoShares.sort(), [
		"Rs 1,241.20",
		"Rs 1,241.20",
		"Rs 1,491.20",
		"Rs 1,491.20",
		"Rs 1,491.20",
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
	assert.equal(await bills.last().inputValue(), "1800");
	assert.deepEqual(
		await receipt.locator(".share-row strong").allTextContents(),
		["Rs 1,450", "Rs 1,450", "Rs 2,350", "Rs 2,350", "Rs 1,450"],
	);
	await split.getByLabel("Number of people").fill("4");
	assert.equal(await bills.first().inputValue(), "7250");
	assert.equal(await bills.last().inputValue(), "1800");
	assert.match(await receipt.innerText(), /9,050/);
	await split.setViewportSize({ width: 320, height: 690 });
	await snap(split, "split-small");
	await split.goto(url + "/venues");
	await split.getByRole("searchbox").fill("Kababjees Do Darya");
	await split.getByText("1 matching place", { exact: true }).waitFor();
	await split.getByRole("searchbox").fill("Darya,  Kababjees · DO");
	const place = split
		.locator(".place-card")
		.filter({ hasText: "Kababjees" })
		.first();
	await place.locator("summary").first().click();
	assert.match(await place.locator(".price-tag").innerText(), /1,189/);
	assert.doesNotMatch(await place.innerText(), /\b0% up to/);
	await place.getByLabel("Listed order").selectOption("1");
	assert.match(await place.locator(".price-tag").innerText(), /985/);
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
	await cost(p, "1,729");
	await click(p, "offer");
	await cost(p, "1,491.20");
	await click(p, "gaming");
	await cost(p, "1,241.20");
	await p
		.locator(".bill-row")
		.filter({ hasText: "Gaming" })
		.filter({ hasText: "2 joining" })
		.waitFor();
	await click(p, "offer");
	await cost(p, "1,479");
	await p.getByText("Rs 7,895", { exact: true }).first().waitFor();
	await click(p, "offer");
	await cost(p, "1,241.20");
	await p.getByRole("button", { name: "Itinerary", exact: true }).click();
	const demoDessert = p
		.locator("article.stop")
		.filter({ hasText: "Soft Swirl" });
	await demoDessert.getByText("Menu & directions").click();
	assert.match(
		await demoDessert
			.getByLabel("Listed order")
			.locator("option:checked")
			.innerText(),
		/Chocolate Oreo swirl · Rs 290/,
	);
	await click(p, "why");
	await click(p, "route");
	const directions = new URL(await p.locator(".map a").getAttribute("href"));
	assert.match(directions.searchParams.get("origin"), /Kababjees/);
	assert.match(directions.searchParams.get("waypoints"), /Panda Gaming/);
	assert.match(directions.searchParams.get("destination"), /Soft Swirl/);
	await p.getByRole("button", { name: "Bill", exact: true }).click();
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
	assert.match(summary, /Group estimate · Rs 6,706/);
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
	await cost(p, "1,241.20");
	const before = p.url();
	await p.getByText("Reset demo").click();
	await p.getByTestId("save").waitFor();
	assert.notEqual(p.url(), before);
	await click(p, "save");
	await cost(p, "1,491.20");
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
	const activity = host.getByLabel("Main activity");
	await activity.selectOption("Dessert");
	await host.getByText("Choose a branch or add a quote").click();
	const mainBranch = host.getByRole("combobox", { name: "Branch", exact: true });
	await mainBranch.selectOption("soft-swirl-dha");
	const listedChoice = host.getByLabel("Listed choice");
	assert.equal(await listedChoice.inputValue(), "1");
	await listedChoice.selectOption("0");
	assert.equal(await listedChoice.inputValue(), "0");
	await activity.selectOption("Dinner");
	const first = host.getByLabel("First date");
	const last = host.getByLabel("Last date");
	const original = await first.inputValue();
	const limit = await first.getAttribute("max");
	await first.fill(limit);
	assert.equal(await last.getAttribute("max"), limit);
	await first.fill(original);
	const area = host.getByRole("combobox", { name: "Area", exact: true });
	await area.fill("Hawksbay");
	await area.press("Enter");
	await host.getByRole("alert").filter({ hasText: "another area" }).waitFor();
	assert.ok(await host.getByTestId("create-submit").isDisabled());
	await host.getByText("Describe your plan instead").click();
	await host
		.getByLabel("Describe your plan")
		.fill("Five friends, dinner and gaming in North Nazimabad");
	await host.getByText("Fill in what matches").click();
	assert.equal(await area.inputValue(), "North Nazimabad");
	assert.ok(await host.getByTestId("create-submit").isEnabled());
	await area.click();
	await host.getByRole("option", { name: "All Karachi" }).click();
	await host.getByText("Optional · gaming quote").click();
	const venue = host.getByLabel("Confirmed venue");
	await venue.selectOption("zaib-gaming");
	const amount = host.getByLabel("All-in quote per person");
	await amount.fill("625.50");
	const dessert = host.getByRole("button", { name: "Dessert", exact: true });
	await dessert.click();
	assert.equal(await amount.inputValue(), "625.50");
	await dessert.click();
	assert.equal(await amount.inputValue(), "625.50");
	const gamingChip = host.getByRole("button", { name: "Gaming", exact: true });
	await gamingChip.click();
	await gamingChip.click();
	await host.getByText("Optional · gaming quote").click();
	assert.equal(await amount.inputValue(), "625.5");
	await gamingChip.click();
	const nextDay = new Date(Date.parse(await first.inputValue()) + 86400000);
	await last.fill(nextDay.toISOString().slice(0, 10));
	await click(host, "create-submit");
	await click(host, "copy-invite");
	const message = (await clip(host)).replaceAll("\r\n", "\n");
	const invite = message.split("\n").at(-1);
	const dates = message.match(/\d{2} [A-Z][a-z]{2} '\d{2}/g);
	assert.equal(dates?.length, 2);
	await host.getByText("Karachi · " + dates.join(" / ")).waitFor();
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
	await friend.getByRole("button", { name: dates[0] }).click();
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
		await quotes.getByText("Any card discounts we can use?").click();
		await quotes.getByText("Add a card type").click();
		await quotes
			.getByLabel("Product and tier")
			.selectOption("Visa Platinum Debit");
		await quotes.getByLabel("I could cover").check();
		await quotes.getByText(/No confirmed discount/).waitFor();
		assert.equal(await quotes.getByLabel(/I confirmed this offer/).count(), 0);
		await quotes
			.locator("details")
			.filter({ hasText: "Any card discounts" })
			.getByRole("button", { name: "Skip", exact: true })
			.click();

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
		await quotes
			.getByRole("button", { name: "Itinerary", exact: true })
			.click();
		const stop = quotes.locator("article.stop").first();
		await stop.getByText("Change this stop").click();
		const nearby = stop.getByLabel("Nearby venue");
		await nearby.selectOption("nandos-dha-dinner");
		const travel = await stop.getByText(/From current venue/).innerText();
		assert.doesNotMatch(travel, /previous stop/);
		assert.match(travel, /next stop/);
		const order = stop.getByLabel("Menu and price per person");
		assert.match(
			await order.locator("option:checked").innerText(),
			/Chicken pita · Rs 850/,
		);
		await stop.getByText("Apply stop change").click();
		await cost(quotes, "1,550");
		await quotes
			.getByRole("button", { name: "Itinerary", exact: true })
			.click();
		await stop.locator(".stop-head").filter({ hasText: "Nando" }).waitFor();
		await stop.getByText("Change this stop").click();
		await nearby.selectOption("kababjees-do-darya");
		assert.match(
			await nearby.locator("option:checked").innerText(),
			/Est\. Rs 1,189\/person/,
		);
		assert.match(
			await order.locator("option:checked").innerText(),
			/Zinger burger.*Rs 1,189/,
		);
		await stop.getByText("Apply stop change").click();
		await cost(quotes, "1,889");
		await quotes.reload();
		await cost(quotes, "1,889");
		await quotes
			.getByRole("button", { name: "Itinerary", exact: true })
			.click();
		await stop.getByText("Change this stop").click();
		await nearby.selectOption("kababjees-do-darya");
		await order.selectOption("1");
		await stop.getByText("Apply stop change").click();
		await cost(quotes, "1,685");
		await quotes.getByText("Approved by default").waitFor();
		await quotes.getByText("Edit my reply").click();
		await quotes.locator("#budget").fill("1500");
		await click(quotes, "save");
		await quotes.getByLabel(/I accept going over/).check();
		await click(quotes, "approve");
		await quotes.getByText("You approved this plan").waitFor();
		assert.equal(await quotes.getByText("Approved by default").count(), 0);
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
			"five shares, menu estimate, receipt retention, attendance, resizing and copy",
			"venue search, area limits, optional quote retention and date bounds",
			"30th percentile orders, tied prices, reload and manual overrides",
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
