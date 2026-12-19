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

// Origin-only neighbourhood and nearby landmark estimates, rounded to ~1 km.
// Adapted from https://github.com/sohaibbinmohsin/pak-geodata (Karachi)
// © OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright
// Long roads use a representative point, not a user's exact location.
const origins: Record<string, Point> = {
	...centres,
	"Abdullah Haroon Road": [24.86, 67.02],
	"Abul Hassan Isphahani Road": [24.94, 67.10],
	"Aga Khan": centres["Stadium Road"],
	Airport: [24.91, 67.16],
	"Akhtar Colony": [24.84, 67.07],
	"Askari 4": [24.90, 67.12],
	Azizabad: [24.92, 67.07],
	"Baldia Town": [24.91, 66.96],
	Banaras: [24.93, 67.01],
	"Bin Qasim": [24.79, 67.33],
	"Buffer Zone": [24.96, 67.07],
	Cantonment: [24.84, 67.05],
	"Defence View": [24.84, 67.07],
	Dhoraji: [24.88, 67.08],
	"Do Darya": localities["kababjees-do-darya"],
	"Faisal Cantonment": [24.90, 67.16],
	"Garden West": [24.89, 67.03],
	Gizri: [24.82, 67.06],
	Gulberg: [24.94, 67.07],
	"Gulshan-e-Maymar": [25.01, 67.14],
	Hawksbay: [24.86, 66.86],
	Hyderi: [24.93, 67.04],
	"I.I. Chundrigar Road": [24.85, 67.01],
	"Jauhar Chowrangi": [24.93, 67.13],
	"KDA Scheme 1": centres.Karsaz,
	Keamari: [24.82, 66.99],
	Kharadar: [24.85, 67.00],
	Khokhrapar: [24.90, 67.20],
	Korangi: [24.81, 67.15],
	Landhi: [24.85, 67.19],
	Liaquatabad: [24.91, 67.05],
	Lyari: [24.87, 67.00],
	Manora: [24.80, 66.97],
	"Memon Goth": [24.92, 67.25],
	Metroville: [24.91, 67.01],
	"Model Colony": [24.91, 67.20],
	"Mohammad Ali Society": centres.MACHS,
	Nazimabad: [24.91, 67.03],
	"New Karachi": [24.98, 67.08],
	"New Town": [24.88, 67.04],
	Nursery: centres.PECHS,
	"Orangi Town": [24.95, 67.01],
	"PIB Colony": [24.89, 67.05],
	"Port Grand": centres["City Centre"],
	"Port Qasim": [24.79, 67.33],
	Qayyumabad: [24.83, 67.08],
	"Railway Quarter": [24.84, 67.05],
	Saddar: [24.86, 67.02],
	Safoora: [24.94, 67.16],
	"Shah Latif Town": [24.85, 67.27],
	"Shahrah-e-Faisal": [24.89, 67.13],
	"Sher Shah": [24.88, 67.00],
	SITE: [24.90, 67.00],
	"Soldier Bazaar": [24.88, 67.03],
	"Steel Town": [24.87, 67.34],
	"Super Highway": [24.95, 67.09],
	"Tariq Road": [24.87, 67.07],
	Tower: [24.85, 67.00],
	"University Road": [24.92, 67.11],
	"Water Pump": [24.93, 67.08],
};

function estimate(a: Point | undefined, to: Venue) {
	const b = localities[to.id] ?? centres[to.area];
	if (!a || !b) return null;
	const km = Math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 101);
	// Allow 30% for indirect roads, 18 km/h and five minutes to park.
	return Math.max(10, Math.ceil((5 + (km * 1.3 * 60) / 18) / 5) * 5);
}

export function driveMinutes(from: Venue, to: Venue) {
	if (from.id === to.id || (from.siteId && from.siteId === to.siteId)) return 0;
	return estimate(localities[from.id] ?? centres[from.area], to);
}

const areaKey = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
const originPoints = new Map(Object.entries(origins).map(([name, point]) => [areaKey(name), point]));

export function approachMinutes(area: string, to: Venue) {
	return estimate(originPoints.get(areaKey(area)), to);
}
