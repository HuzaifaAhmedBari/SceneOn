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
	await p.goto(url);
	await p.getByTestId("create").waitFor();
	await p.getByRole("button", { name: "SceneOn", exact: true }).waitFor();
	await snap(p, "desktop");
	await click(p, "demo");
	await click(p, "save");
	await cost(p, "2,050");
	await snap(p, "submission");
	await p.screenshot({
		path: ".tmp/train.png",
		clip: { x: 0, y: 0, width: 1440, height: 900 },
	});
	await click(p, "offer");
	await cost(p, "2,550");
	await click(p, "offer");
	await cost(p, "2,050");
	await click(p, "gaming");
	await cost(p, "1,450");
	await p.getByText("Gaming · 2/5").waitFor();
	await click(p, "offer");
	await cost(p, "1,950");
	await p.getByText("Rs 10,950", { exact: true }).first().waitFor();
	await click(p, "offer");
	await cost(p, "1,450");
	await click(p, "why");
	await click(p, "route");
	await click(p, "approve");
	await p.getByText("Everyone included has approved").waitFor();
	await click(p, "copy-plan");
	const summary = await clip(p);
	assert(
		!/budget|Judge|#join|2,600/.test(summary) && summary.includes("Agreed"),
	);
	const saving = p.waitForEvent("download");
	await p.getByText("My calendar").click();
	const contents = readFileSync(await (await saving).path(), "utf8");
	assert(contents.includes("T140000Z") && !contents.includes("Pixel Pier"));
	await p.reload();
	await cost(p, "1,450");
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
	const invite = await clip(host);
	assert(invite.startsWith(url + "/#join/"));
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
	const branch = quotes.locator('select:has(option[value="kababjees-do-darya"])').first();
	await branch.selectOption("kababjees-do-darya");
	await click(quotes, "create-submit");
	await quotes.getByText("Add my private reply").click();
	try {
		await quotes.getByTestId("name").fill("Test");
		await quotes.getByText("Anything we must respect?").click();
		await quotes.getByLabel("Travel buffer between stops").fill("20");
		await click(quotes, "save");
		const gaming = quotes.getByTestId("quote-Gaming");
		await gaming.getByLabel("All-in price").fill("700");
		await gaming.getByLabel("Opens").fill("16:00");
		await gaming.getByLabel("Closes").fill("23:45");
		await gaming.getByRole("checkbox").check();
		await gaming.getByRole("button").click();
		const partial = quotes.getByTestId("partial-price");
		await partial.filter({hasText:"Rs 700 all-in quote"}).waitFor();
		assert.match(await partial.innerText(), /Dinner · Rs 1,189 listed, charges unconfirmed/);
		await snap(quotes, "partial-quote");
		const dinner = quotes.getByTestId("quote-Dinner");
		await dinner.getByLabel("All-in price").fill("1200");
		await dinner.getByRole("checkbox").check();
		await dinner.getByRole("button").click();
		await cost(quotes, "1,900");
		await quotes.reload();
		await cost(quotes, "1,900");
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
			"desktop, mobile and 320px overflow",
			"private demo, offer cap, attendance, payer withdrawal, approval",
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
