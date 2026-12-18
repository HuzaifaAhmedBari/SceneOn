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
	await page.getByTestId("decline").click();
	const dialog = page.getByRole("dialog", {
		name: "Remove yourself from this plan?",
	});
	await dialog.getByRole("button", { name: "Keep me in" }).click();
	await page.getByTestId("decline").click();
	await dialog.getByRole("button", { name: "Yes, remove me" }).click();
	await page
		.getByText("Your costs are excluded. You can still view this plan.")
		.waitFor();
	await page.getByRole("button", { name: "Itinerary", exact: true }).click();
	await page.getByRole("heading", { name: "Itinerary", exact: true }).waitFor();
	await page.getByRole("button", { name: "Bill", exact: true }).click();
	await page.getByRole("button", { name: "Rejoin plan" }).click();
	await page.getByRole("button", { name: "Edit my reply" }).click();
	await back().click();
	await page.getByRole("button", { name: "Edit my reply" }).waitFor();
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
	const update = await page
		.getByRole("button", { name: "Update quote or hours" })
		.boundingBox();
	const decline = await page.getByTestId("decline").boundingBox();
	const actions = await page.locator(".plan-actions").boundingBox();
	const invite = await page.locator("main").getByRole("button", { name: "Invites", exact: true }).boundingBox();
	assert.ok(update && decline && actions && invite);
	assert.ok(
		invite.x >= update.x + update.width - 1 && Math.abs(invite.y - update.y) < 3,
	);
	assert.ok(Math.abs(invite.x + invite.width - actions.x - actions.width) < 3);
	assert.ok(
		Math.abs(decline.x + decline.width - actions.x - actions.width) < 3,
	);
	await page.getByRole("button", { name: "Update quote or hours" }).click();
	await page.getByRole("heading", { name: "Confirm the details" }).waitFor();
	await back().click();
	await page.getByRole("button", { name: "Update quote or hours" }).waitFor();
	await page.locator("main").getByRole("button", { name: "Invites", exact: true }).click();
	await page.getByTestId("copy-invite").waitFor();
	await page.getByTestId("count").waitFor();
	await back().click();
	await page.getByRole("button", { name: "Update quote or hours" }).waitFor();
	await page.goBack();
	await home();
	assert.deepEqual(errors, []);
	console.log(
		"Navigation passed: demo, nested venues, browser Back, editing and saved plans",
	);
} finally {
	await browser.close();
}
