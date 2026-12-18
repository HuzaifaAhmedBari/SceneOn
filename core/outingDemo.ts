import type { Reply, Venue } from "./types.ts";

// Only the participants, attendance and card confirmation are simulated.
// Menu lines, addresses, route timing and discount validation use the live planner.
export function outingDemo(date: string, catalogue: Venue[]) {
	const participant = (id: string, name: string, gaming: boolean): Reply => ({
		id,
		name,
		budget: 2000,
		windows: [{ date, start: 1080, end: 1410 }],
		interests: {
			Dinner: "yes",
			Gaming: gaming ? "yes" : "skip",
			Dessert: "yes",
		},
	});
	const replies = [
		participant("a", "Ayesha", false),
		participant("b", "Bilal", false),
		{
			...participant("h", "Hira", true),
			card: {
				bank: "Bank AL Habib",
				product: "Visa Signature Debit",
				willing: true,
				confirmed: true,
			},
		},
		participant("o", "Omar", true),
	];
	return {
		dates: [date],
		replies,
		venues: catalogue.filter((v) =>
			["kababjees-do-darya", "panda-dha", "soft-swirl-dha"].includes(v.id),
		),
	};
}
