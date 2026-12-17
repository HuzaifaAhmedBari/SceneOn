// Opt-in, server-only probe. Keep provider payloads transient.
type Endpoint = "search" | "details" | "matrix";
const endpoints = {
	search: "https://places.googleapis.com/v1/places:searchText",
	details: "https://places.googleapis.com/v1/places/",
	matrix: "https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix",
};
const fields = {
	search: "places.id,places.displayName,places.formattedAddress",
	details:
		"displayName,formattedAddress,location,priceRange,priceLevel,currentOpeningHours,regularOpeningHours,websiteUri,rating",
	matrix:
		"originIndex,destinationIndex,status,condition,distanceMeters,duration",
};
export function matrixElement(x: Record<string, unknown>) {
	const time =
		typeof x.duration === "string" && /^\d+(?:\.\d+)?s$/.test(x.duration)
			? Number(x.duration.slice(0, -1))
			: 0;
	if (
		x.originIndex !== 0 ||
		x.destinationIndex !== 0 ||
		!x.status ||
		typeof x.status !== "object" ||
		("code" in x.status && x.status.code !== 0) ||
		x.condition !== "ROUTE_EXISTS" ||
		typeof x.distanceMeters !== "number" ||
		x.distanceMeters <= 0 ||
		!Number.isFinite(time) ||
		time <= 0
	)
		return null;
	return { meters: x.distanceMeters, minutes: Math.ceil(time / 60) };
}
export function priceStatus(price: unknown) {
	if (price === undefined) return "absent";
	if (!price || typeof price !== "object") return "malformed";
	if (!("startPrice" in price && "endPrice" in price)) return "incomplete";
	const pair = [price.startPrice, price.endPrice] as {
		currencyCode?: string;
		units?: string;
		nanos?: number;
	}[];
	if (
		pair.some(
			(p) => !p || typeof p !== "object" || typeof p.currencyCode !== "string",
		)
	)
		return "malformed";
	if (pair.some((p) => p.currencyCode !== "PKR")) return "mismatched";
	if (
		pair.some(
			(p) =>
				!/^\d+$/.test(p.units ?? "") ||
				!Number.isInteger(p.nanos ?? 0) ||
				(p.nanos ?? 0) < 0 ||
				(p.nanos ?? 0) >= 1e9,
		) ||
		Number(pair[0].units) > Number(pair[1].units)
	)
		return "malformed";
	return "valid";
}
export function probe(key: string, ceiling: number, transport = fetch) {
	if (!key || !Number.isInteger(ceiling) || ceiling < 1 || ceiling > 12)
		throw new Error("Set a restricted key and a request limit from 1 to 12.");
	let used = 0;
	const active = new Map<string, Promise<unknown>>();
	async function run(op: Endpoint, input: string | object) {
		const body = typeof input === "string" ? undefined : JSON.stringify(input);
		for (let i = 0; i <= 1; i++) {
			if (++used > ceiling) throw new Error("Approved request limit reached");
			let res: Response | undefined;
			try {
				res = await transport(
					endpoints[op] +
						(typeof input === "string" ? encodeURIComponent(input) : ""),
					{
						method: body ? "POST" : "GET",
						body,
						headers: {
							"Content-Type": "application/json",
							"X-Goog-Api-Key": key,
							"X-Goog-FieldMask": fields[op],
						},
						signal: AbortSignal.timeout(5500),
					},
				);
			} catch {
				if (i) throw new Error("Provider unreachable");
			}
			if (res?.ok) {
				const result = await res.json().catch(() => null);
				if (!result || typeof result !== "object")
					throw new Error("Invalid provider response");
				return result;
			}
			if (res && res.status !== 429 && res.status < 500)
				throw new Error("Provider HTTP " + res.status);
			if (!i) await new Promise((r) => setTimeout(r, 250));
		}
		throw new Error("Provider busy");
	}
	function call(op: Endpoint, input: string | object) {
		const k = op + JSON.stringify(input);
		const pending = active.get(k);
		if (pending) return pending;
		const request = run(op, input).finally(() => active.delete(k));
		active.set(k, request);
		return request;
	}
	return {
		search: (textQuery: string) =>
			call("search", { textQuery, regionCode: "PK", maxResultCount: 3 }),
		details: (id: string) => call("details", id),
		route: (a: string, b: string) =>
			call("matrix", {
				origins: [{ waypoint: { placeId: a } }],
				destinations: [{ waypoint: { placeId: b } }],
				travelMode: "DRIVE",
			}),
		count: () => used,
	};
}
