export type Activity = "Dinner" | "Gaming" | "Dessert" | "Coffee" | "Activity";
export type Interest = "yes" | "maybe" | "skip";
export type Window = { date: string; start: number; end: number };
export type Reply = {
	id: string;
	name: string;
	windows: Window[];
	budget: number; // Rs
	max?: number; // Rs. Absent means open with private consent
	interests: Partial<Record<Activity, Interest>>;
	homeBy?: number;
	homeMinutes?: number;
	transferMinutes?: number;
	origin?: string;
	needs?: string;
	card?: {
		bank: string;
		product: string;
		willing: boolean;
		confirmed?: boolean;
	};
};
export type Venue = {
	siteId?: string;
	locationUrl?: string;
	id: string;
	name: string;
	area: string;
	address: string;
	url: string;
	activity: Activity;
	minutes: number;
	checkedAt: string;
	items: {
		name: string;
		rupees: number;
		lines?: { name: string; paisa: number }[];
	}[];
	rates?: { name: string; paisa: number }[];
	taxBps?: { cash: number; card: number };
	section?: string;
	channel?: string;
	menuUrl?: string;
	contact?: string;
	chargesIncluded: boolean;
	hours?: number[];
	notes: string;
	exceptions?: Record<string, number[] | null>;
};
export type Input = {
	dates: string[];
	expected: number;
	anchor: Activity;
	optional: Activity[];
	replies: Reply[];
	venues: Venue[];
	branchId?: string;
	quoteRupees?: number;
	quoteHours?: number[];
	additionalQuotes?: {
		branchId: string;
		quoteRupees: number;
		quoteHours?: number[];
	}[];
	disableOffer?: boolean;
	simulation?: boolean;
	start?: number; // preferred anchor start
	itemIndex?: number;
	choices?: Partial<Record<Activity, string>>;
	choiceItems?: Partial<Record<Activity, number>>;
	travel?: Record<string, number>; // directed minutes keyed by 'fromId:toId'
	now?: number; // epoch milliseconds, test clock
};
// Money below is integer paisa. Do not send these objects over the wire verbatim.
export type Stop = {
	venue: Venue;
	start: number;
	end: number;
	ids: string[];
	transfer: number | null;
	item: string;
	source: "example" | "catalogue" | "group" | "unknown";
	total: number | null;
	full: number | null;
	saved: number;
	hoursKnown: boolean;
};
export type Share = {
	total: number | null;
	full: number | null;
	high: number | null;
	transfers: (number | null)[];
	byStop: (number | null)[];
	over: boolean;
	tentative: boolean;
	advance?: number;
};
export type Plan = {
	date: string;
	stops: Stop[];
	total: number | null;
	full: number | null;
	saved: number;
	shares: Record<string, Share>;
	payer?: string;
	complete: boolean; // all prices bounded
	lockable: boolean; // also checks hours, travel, and private requirements
	warnings: string[];
	why: string;
	score: number;
};
