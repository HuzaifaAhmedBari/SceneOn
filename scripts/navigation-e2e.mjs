import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
	channel: process.env.CHROME_CHANNEL || "chrome",
});
const base = process.env.BASE_URL || "http://localhost:4173";
const errors = [];
const page = await browser.newPage({
	viewport: { width: 390, height: 844 },
	timezoneId: "UTC",
});
page.on("pageerror", (error) => errors.push(error.message));
const back = () => page.getByRole("button", { name: "Back", exact: true });
const home = () => page.getByTestId("create").waitFor();

try {
	await page.goto(base + "/demo");
	await page.getByTestId("save").waitFor();
	await back("home").click();
	await home();
	assert.equal(new URL(page.url()).pathname, "/");
	await page.goForward();
	await page.getByTestId("save").waitFor();
	await back("home").click();
	await home();

	await page.getByRole("button", { name: "Karachi venues" }).click();
	await page.getByRole("searchbox").fill("Do Darya");
	await page.getByRole("button", { name: "Plan here" }).first().click();
	await page.getByRole("heading", { name: "Make a plan" }).waitFor();
	await back("venues").click();
	assert.equal(await page.getByRole("searchbox").inputValue(), "Do Darya");
	await page.getByRole("button", { name: "Split bill" }).first().click();
	await page.getByTestId("receipt").waitFor();
	await page.goBack();
	await page.getByRole("searchbox").waitFor();
	await back("home").click();
	await home();

	await page.getByTestId("demo").click();
	await page.getByTestId("save").click();
	const optOut = page.getByRole("button", {
		name: "Count me out of this plan",
		exact: true,
	});
	await optOut.click();
	const dialog = page.getByRole("dialog", {
		name: "Sit this one out?",
	});
	await dialog.getByText(/view the plan and rejoin later/).waitFor();
	await dialog.getByRole("button", { name: "Keep me in" }).click();
	assert.equal(await page.getByTestId("total").innerText(), "Rs 1,491.20");
	await optOut.click();
	await dialog.getByRole("button", { name: "Count me out" }).click();
	await page
		.getByText("Your costs are excluded. You can still view this plan.")
		.waitFor();
	await page.getByRole("button", { name: "Itinerary", exact: true }).click();
	await page.getByRole("heading", { name: "Itinerary", exact: true }).waitFor();
	await page.getByRole("button", { name: "Bill", exact: true }).click();
	await page.getByRole("button", { name: "Rejoin plan" }).click();
	await optOut.waitFor();
	assert.equal(await page.getByTestId("total").innerText(), "Rs 1,491.20");
	await page.getByRole("button", { name: "Edit my reply" }).click();
	await back().click();
	await page.getByRole("button", { name: "Edit my reply" }).waitFor();
	await page.getByRole("button", { name: "Edit my reply" }).click();
	await page.locator("#budget").fill("1200");
	await page.getByRole("button", { name: "Strict" }).click();
	await page.getByTestId("save").click();
	const gaming = page.getByTestId("gaming");
	await gaming.waitFor();
	assert.equal(await gaming.getAttribute("aria-checked"), "false");
	assert.ok(await gaming.isDisabled());
	assert.match(await gaming.innerText(), /Not included/);
	await back().click();
	await home();

	await page.getByTestId("create").click();
	await page.getByTestId("create-submit").click();
	await page.getByTestId("copy-invite").waitFor();
	await page.getByRole("button", { name: "Add my private reply" }).click();
	await back("invites").click();
	await page.getByTestId("copy-invite").waitFor();
	await page.getByRole("button", { name: "Add my private reply" }).click();
	await page.getByTestId("name").fill("Test");
	await page.getByTestId("save").click();
	await page.getByRole("button", { name: "Edit my reply" }).waitFor();
	await page.getByRole("button", { name: "Update quote or hours" }).click();
	await page.getByRole("heading", { name: "Confirm the details" }).waitFor();
	await back().click();
	await page.getByRole("button", { name: "Update quote or hours" }).waitFor();
	await page.goBack();
	await home();
	await page.getByTestId("create").click();
	await page.getByLabel("Number of people").fill("1");
	const outing = await page.getByLabel("First date").inputValue();
	await page.getByText("Choose a branch or add a quote").click();
	await page
		.getByRole("combobox", { name: "Branch", exact: true })
		.selectOption("kababjees-do-darya");
	await page.getByLabel("All-in price per person").fill("1100");
	await page.getByTestId("create-submit").click();
	await page.getByTestId("name").fill("Solo");
	await page.getByTestId("save").click();
	await page.getByText("Everyone included has approved").waitFor();
	await page.getByRole("button", { name: "Edit my reply" }).click();
	await page
		.getByRole("group", { name: "Gaming", exact: true })
		.getByRole("button", { name: "Skip" })
		.click();
	await page.locator("#budget").fill("100");
	await page.getByTestId("save").click();
	await page.getByTestId("approve").waitFor();
	await back().click();
	await home();
	const saved = page.locator(".plan-list button").filter({ hasText: "Solo" });
	await saved.waitFor();
	assert.match(await saved.innerText(), /Proposed/);
	assert.equal(await saved.locator("strong").textContent(), "Dinner");

	// An open home page should roll over at Karachi midnight, even on a device abroad.
	const tomorrow = new Date(Date.parse(outing) + 86400000)
		.toISOString()
		.slice(0, 10);
	await page.getByTestId("create").click();
	await page.getByLabel("First date").fill(outing);
	await page.getByLabel("Last date").fill(tomorrow);
	await page.getByTestId("create-submit").click();
	await page.getByTestId("copy-invite").waitFor();
	const ids = () => page.evaluate(() => localStorage.getItem("sceneon-plans"));
	const originalIds = await ids();
	await page.clock.install({ time: new Date(outing + "T23:59:00+05:00") });
	await page.goto(base + "/");
	await saved.waitFor();
	const pending = page
		.locator(".plan-list button")
		.filter({ hasText: "Collecting replies" });
	await pending.waitFor();
	assert.match(await pending.innerText(), / \/ /);
	await page.clock.fastForward(61000);
	await saved.waitFor({ state: "hidden" });
	assert.doesNotMatch(await pending.innerText(), / \/ /);
	const history = page.locator(".past-plans");
	const summary = history.locator("summary");
	await summary.waitFor();
	assert.equal(await history.getAttribute("open"), null);
	await page.reload();
	await pending.waitFor();
	assert.equal(await saved.count(), 0);
	await page.clock.fastForward(86400000);
	await page.locator(".my-plans").waitFor({ state: "hidden" });
	assert.equal(await ids(), originalIds);
	await summary.click();
	const solo = history.locator("article").filter({ hasText: "Solo" });
	assert.match(await solo.innerText(), /Kababjees/);
	assert.deepEqual(
		await solo.locator(".history-costs strong").allTextContents(),
		["Rs 1,100", "Rs 1,100"],
	);
	assert.match(
		await history.locator("article").first().innerText(),
		/No itinerary/i,
	);
	await page.setViewportSize({ width: 320, height: 780 });
	assert.ok(
		await page.evaluate(
			() => document.documentElement.scrollWidth <= innerWidth,
		),
	);
	await solo.getByText("Plan again").click();
	assert.equal(
		await page
			.getByRole("button", { name: "Gaming", exact: true })
			.getAttribute("aria-pressed"),
		"false",
	);
	assert.equal(await page.getByLabel("Number of people").inputValue(), "1");
	assert.equal(
		await page.getByLabel("First date").inputValue(),
		new Date(Date.parse(outing) + 7 * 86400000).toISOString().slice(0, 10),
	);
	assert.equal(
		await page
			.getByRole("combobox", { name: "Branch", exact: true })
			.inputValue(),
		"kababjees-do-darya",
	);
	assert.equal(
		await page.getByLabel("All-in price per person").inputValue(),
		"",
	);
	assert.equal(await ids(), originalIds);
	await page.getByTestId("create-submit").click();
	await page.getByTestId("name").waitFor();
	assert.equal(await page.getByTestId("name").inputValue(), "");
	const newId = page.url().split("/").at(-1);
	assert.ok(!JSON.parse(originalIds).includes(newId));
	await back().click();
	await home();
	await summary.click();
	await solo.getByText("Remove from history").click();
	await solo.getByText("Keep", { exact: true }).click();
	const beforeRemoval = JSON.parse(await ids());
	await solo.getByText("Remove from history").click();
	await solo.getByText("Remove", { exact: true }).click();
	await solo.waitFor({ state: "detached" });
	const remaining = JSON.parse(await ids());
	assert.equal(remaining.length, beforeRemoval.length - 1);
	assert.ok(remaining.includes(newId));
	await page.reload();
	await summary.waitFor();
	assert.equal(await history.getAttribute("open"), null);
	await summary.click();
	assert.equal(await solo.count(), 0);
	await page.getByTestId("create").click();
	assert.equal(await page.getByLabel("Number of people").inputValue(), "5");
	assert.deepEqual(errors, []);
	console.log(
		"Navigation passed: demo, nested venues, browser Back, editing, saved plans, Plan again and browser history removal",
	);
} finally {
	await browser.close();
}
