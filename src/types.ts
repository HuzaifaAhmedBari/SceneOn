import type { Activity, Plan, Share, Reply, Stop } from "../core/types.ts";
export const activities: Activity[] = [
	"Dinner",
	"Gaming",
	"Dessert",
	"Coffee",
	"Activity",
];
export type Setup = {
	dates: string[];
	expected: number;
	anchor: Activity;
	optional: Activity[];
	branchId?: string;
	quoteRupees?: number;
	quoteHours?: number[];
	area?: string;
	start: number;
	itemIndex?: number;
	additionalQuotes?: {
		branchId: string;
		quoteRupees: number;
		quoteHours?: number[];
	}[];
};
export type SafePlan = Pick<
	Plan,
	| "total"
	| "full"
	| "saved"
	| "date"
	| "why"
	| "lockable"
	| "warnings"
	| "complete"
> & {
	stops: (Omit<Stop, "ids"> & {
		count: number;
		going: boolean;
		approved: number;
		alternatives?: {
			id: string;
			name: string;
			area: string;
			itemIndex: number;
			item: string;
			price: number;
			items: { name: string; price: number }[];
			from: number | null;
			to: number | null;
			near: number | null;
		}[];
	})[];
	mine?: Share;
	exampleSplit?: { name: string; total: number | null; stops: string[] }[];
	potential?: ReturnType<typeof import("../server/potential.ts").potential>;
};
export type State = {
	id: string;
	rev: number;
	version: number;
	setup: Setup;
	owner: boolean;
	demo: boolean;
	invite?: string;
	reply?: Reply;
	approved: boolean;
	declined: boolean;
	planningCount: number;
	names: string[];
	plans: SafePlan[];
	chosen: number;
	offer: boolean;
	locked?: SafePlan;
	lockedVersion?: number;
	confirmed: number;
	required: number;
};
export const day = (offset = 0) =>
	new Date(Date.now() + 5 * 3600000 + offset * 86400000)
		.toISOString()
		.slice(0, 10);
export function saturday() {
	return day(7 - new Date(day()).getUTCDay() - 1 || 7);
}
export const clock = (t: number) =>
	String(Math.floor(t / 60) % 24).padStart(2, "0") +
	":" +
	String(t % 60).padStart(2, "0");
export const human = (t: number) =>
	(Math.floor(t / 60) % 12 || 12) +
	":" +
	clock(t).slice(3) +
	(t % 1440 >= 720 ? " PM" : " AM") +
	(t >= 1440 ? " +1" : "");
export const dateText = (d: string) =>
	d
		? d.slice(8, 10) +
			" " +
			[
				"Jan",
				"Feb",
				"Mar",
				"Apr",
				"May",
				"Jun",
				"Jul",
				"Aug",
				"Sep",
				"Oct",
				"Nov",
				"Dec",
			][Number(d.slice(5, 7)) - 1] +
			" '" +
			d.slice(2, 4)
		: "";
export const money = (x?: number | null) =>
	x == null
		? "Price not listed"
		: "Rs " +
			(x / 100).toLocaleString("en-US", {
				minimumFractionDigits: x % 100 ? 2 : 0,
				maximumFractionDigits: 2,
			});
