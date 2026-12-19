import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({
	channel: process.env.CHROME_CHANNEL || "chrome",
});
const base = process.env.BASE_URL || "http://localhost:4173";
const errors = [];
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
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
	assert.deepEqual(errors, []);
	console.log(
		"Navigation passed: demo, nested venues, browser Back, editing and saved plans",
	);
} finally {
	await browser.close();
}
