import { allocate } from "./money.ts";

export type Charge = { amount: number; seats: number[] };

// All amounts in paisa. Split each line among the people taking part in it.
// Round residual paisa in seat order. Never charge a non-participant.
export function splitReceipt(count: number, charges: Charge[]) {
	if (!Number.isInteger(count) || count < 1 || count > 25)
		throw new Error("Choose between 1 and 25 people.");
	if (!charges.length) throw new Error("Add a bill first.");
	const totals = Array<number>(count).fill(0);
	const parts = charges.map(({ amount, seats }) => {
		if (!Number.isSafeInteger(amount) || amount < 0 || amount > 100000000)
			throw new Error("Enter a valid amount.");
		if (
			!seats.length ||
			new Set(seats).size !== seats.length ||
			seats.some((i) => !Number.isInteger(i) || i < 0 || i >= count)
		)
			throw new Error("Choose who shares each bill.");
		const row = allocate(
			amount,
			totals.map((_, i) => Number(seats.includes(i))),
		);
		row.forEach((value, i) => {
			totals[i] += value;
		});
		return row;
	});
	const total = charges.reduce((n, c) => n + c.amount, 0);
	if (
		!Number.isSafeInteger(total) ||
		total !== totals.reduce((a, b) => a + b, 0)
	)
		throw new Error("The amounts do not match.");
	return { total, totals, parts };
}

export function paisa(value: string) {
	if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(value)) return null;
	const [whole, fraction = ""] = value.split(".");
	const result = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
	return result <= 100000000 ? result : null;
}
