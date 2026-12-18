import type { Venue } from "./types.ts";

// Coarse neighbourhood centres for scheduling only. These are approximate
// planning points, never venue pins or measurements of live road conditions.
type Point = [number, number];
const centres: Record<string, Point> = {
	DHA: [24.8, 67.06],
	Clifton: [24.82, 67.03],
	MACHS: [24.87, 67.08],
	Karsaz: [24.89, 67.09],
	"Shaheed-e-Millat": [24.88, 67.07],
	SMCHS: [24.86, 67.06],
	"Scheme 33": [24.99, 67.13],
	"City Centre": [24.85, 67.0],
	Malir: [24.94, 67.18],
	Bahadurabad: [24.88, 67.07],
	"Gulshan-e-Iqbal": [24.93, 67.09],
	"Tipu Sultan": [24.87, 67.07],
	"Bahria Town": [25.03, 67.3],
	"North Nazimabad": [24.94, 67.04],
	"Rashid Minhas": [24.93, 67.09],
	PECHS: [24.87, 67.06],
	"Gadap Town": [25.01, 67.17],
	"Jamshed Quarters": [24.88, 67.04],
	"Surjani Town": [25.02, 67.07],
	"North Karachi": [24.97, 67.06],
	"Malir Cantt": [24.94, 67.2],
	"Gulistan-e-Johar": [24.91, 67.13],
	"Garden East": [24.88, 67.03],
	"Federal B Area": [24.93, 67.07],
	Sharfabad: [24.89, 67.07],
	"Shah Faisal Colony": [24.88, 67.15],
	"Burns Road": [24.86, 67.02],
	"Gulshan-e-Hadeed": [24.87, 67.36],
	"Teen Hatti": [24.89, 67.04],
	"Stadium Road": [24.9, 67.08],
	"Boat Basin": [24.83, 67.02],
};
const localities: Record<string, Point> = {
	"kababjees-do-darya": [24.75, 67.09],
	drivehaus: [24.78, 67.08],
	"loop-phase8": [24.78, 67.08],
	"soft-swirl-dha": [24.79, 67.06],
	"panda-dha": [24.8, 67.05],
	"ideas-shahbaz": [24.8, 67.05],
	"zaib-gaming": [24.82, 67.01],
	"bbq-boat-basin": [24.83, 67.02],
	"coffee-boat-basin": [24.83, 67.02],
	"bbq-dolmen": [24.8, 67.03],
	"ideas-dolmen": [24.8, 67.03],
	arcadium: [24.91, 67.11],
	"cue-play": [24.92, 67.14],
	"cue-simulator": [24.92, 67.14],
};

export function driveMinutes(from: Venue, to: Venue) {
	if (from.id === to.id || (from.siteId && from.siteId === to.siteId)) return 0;
	const a = localities[from.id] ?? centres[from.area];
	const b = localities[to.id] ?? centres[to.area];
	if (!a || !b) return null;
	const km = Math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 101);
	// Allow 30% for indirect roads, 18 km/h and five minutes to park.
	return Math.max(10, Math.ceil((5 + (km * 1.3 * 60) / 18) / 5) * 5);
}
