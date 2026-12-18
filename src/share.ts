import type { Venue } from "../core/types.ts";
import { dateText, money } from "./types.ts";

export function mapSearchUrl(v: Pick<Venue, "name" | "area">) {
	const name = v.name.replaceAll(" · ", " ");
	const area = name.toLowerCase().includes(v.area.toLowerCase())
		? ""
		: " " + v.area;
	return (
		"https://maps.google.com/?" +
		new URLSearchParams({ q: name + area + " Karachi" }).toString()
	);
}

export function planShareText(
	plan: {
		date: string;
		total: number | null;
		stops: { venue: Pick<Venue, "name" | "area"> }[];
	},
	locked: boolean,
	demo: boolean,
) {
	return [
		(demo ? "Demo group · " : "") +
			"SceneOn · " +
			(locked ? "Agreed" : "Proposed") +
			" · " +
			dateText(plan.date),
		...plan.stops.map(
			(stop, i) =>
				i + 1 + ". " + stop.venue.name + "\n" + mapSearchUrl(stop.venue),
		),
		"Group estimate · " + money(plan.total),
	].join("\n");
}
