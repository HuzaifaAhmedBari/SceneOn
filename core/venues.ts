import type { Venue } from "./types.ts";

// Nearest-rank P30 picks a real order. Stable sorting keeps ties in menu order.
export function alternativeItemIndex(items: Venue["items"]) {
	if (!items.length)
		throw new RangeError("An alternative needs a priced order.");
	const ranked = items
		.map((_, i) => i)
		.sort((a, b) => items[a].rupees - items[b].rupees);
	return ranked[Math.ceil((3 * ranked.length) / 10) - 1];
}

function words(text: string) {
	return (
		text
			.normalize("NFKC")
			.toLowerCase()
			.replace(/['’]/g, "")
			.match(/[\p{L}\p{N}]+/gu) ?? []
	);
}

export function venueMatcher(query: string) {
	const terms = words(query);
	return (v: Venue) => {
		if (!terms.length) return !query.trim();
		const fields = [
			v.name,
			v.area,
			v.address,
			...v.items.map((i) => i.name),
			...(v.rates ?? []).map((r) => r.name),
		].map((field) => words(field).join(""));
		return terms.every((term) => fields.some((field) => field.includes(term)));
	};
}

export function inArea(v: Venue, area?: string) {
	if (!area) return true;
	const key = words(area).join("");
	return (
		!!key &&
		[v.area, ...v.name.split(" · ").slice(1)].some(
			(part) => words(part).join("") === key,
		)
	);
}
