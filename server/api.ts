import { potential } from "./potential.ts";
import { z } from "zod";
import { plan } from "../core/planner.ts";
import { driveMinutes } from "../core/travel.ts";
import { defaultItemIndex, inArea } from "../core/venues.ts";
import { outingDemo } from "../core/outingDemo.ts";
import type { Activity, Plan, Reply, Venue } from "../core/types.ts";
import {
	activities,
	day,
	saturday,
	type SafePlan,
	type Setup,
	type State,
} from "../src/types.ts";
import catalogue from "../data/catalogue.json" with { type: "json" };
const venues: Venue[] = catalogue as Venue[];
type Binding = {
	prepare(sql: string): {
		bind(...v: (string | number)[]): {
			first(): Promise<unknown>;
			run(): Promise<{ meta: { changes: number } }>;
		};
	};
};
type Group = {
	id: string;
	owner: string;
	invite: string;
	setup: Setup;
	demo: boolean;
	offer: boolean;
	version: number;
	members: Record<string, string>;
	replies: Reply[];
	conflicts: string[];
	declined?: string[];
	emptyPlan?: Plan;
	approvals: string[];
	choice: number;
	keys: string[];
	locked?: { version: number; plan: Plan };
	fingerprint?: string;
	choices?: Partial<Record<Activity, string>>;
	choiceItems?: Partial<Record<Activity, number>>;
	choiceDate?: string;
};
const rand = () => crypto.randomUUID().replaceAll("-", "");
const hash = async (s: string) =>
	Array.from(
		new Uint8Array(
			await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
		),
		(n) => n.toString(16).padStart(2, "0"),
	).join("");
const int = (n = 0, m = 1440) => z.number().int().min(n).max(m);
const quotePrice = z
	.number()
	.min(1)
	.max(100000)
	.refine((x) => Math.round(x * 100) / 100 === x);
const date = z.iso.date();
const label = (len: number) =>
	z
		.string()
		.trim()
		.min(1)
		.max(len)
		.refine(
			(s) =>
				![...s].some((c) => c.charCodeAt(0) < 32) && !/(?:\d[ -]?){7}/.test(s),
		);
const activity = z.enum(activities);
const setupSchema = z.strictObject({
	dates: z.array(date).min(1).max(7),
	expected: int(1, 25),
	anchor: activity,
	optional: z.array(activity).max(2),
	start: int(0, 1439),
	area: label(40).optional(),
	branchId: label(90).optional(),
	additionalQuotes: z
		.array(
			z.strictObject({
				branchId: label(90),
				quoteRupees: quotePrice,
				quoteHours: z.tuple([int(), int(1, 2880)]).optional(),
			}),
		)
		.max(2)
		.optional(),
	itemIndex: int(0, 50).optional(),
	quoteRupees: quotePrice.optional(),
	quoteHours: z.tuple([int(), int(1, 2880)]).optional(),
});
const responseSchema = z.strictObject({
	name: z
		.string()
		.trim()
		.regex(/^[a-zA-Z]+$/),
	budget: int(1, 100000),
	max: int(1, 200000).optional(),
	windows: z
		.array(z.strictObject({ date, start: int(), end: int(1, 1800) }))
		.max(14),
	interests: z.partialRecord(activity, z.enum(["yes", "maybe", "skip"])),
	homeBy: int(1, 1800).optional(),
	homeMinutes: int(0, 180).optional(),
	transferMinutes: int(0, 180).optional(),
	origin: label(50).optional(),
	needs: label(160).optional(),
	card: z
		.strictObject({
			bank: label(40),
			product: label(40).refine((v) => !/[0-9]/.test(v)),
			willing: z.boolean(),
			confirmed: z.boolean().optional(),
		})
		.optional(),
});
class Problem extends Error {
	status: number;
	constructor(message: string, status = 400) {
		super(message);
		this.status = status;
	}
}
function check(
	ok: unknown,
	message = "Invalid details. Check your inputs.",
	status = 400,
): asserts ok {
	if (!ok) throw new Problem(message, status);
}
function setup(value: unknown): Setup {
	const size = (value as Setup)?.expected;
	check(
		Number.isInteger(size) && size >= 1 && size <= 25,
		"Enter a whole number from 1 to 25.",
	);
	const s = setupSchema.parse(value);
	check(
		s.dates.every((d) => d >= day() && d <= day(60)),
		"Choose dates within the next 60 days.",
	);
	check(new Set([s.anchor, ...s.optional]).size === 1 + s.optional.length);
	const v = venues.find((v) => v.id === s.branchId && v.activity === s.anchor);
	check(!s.branchId || v, "Pick a branch for this activity.");
	check(
		!s.area ||
			(v
				? inArea(v, s.area)
				: venues.some((b) => b.activity === s.anchor && inArea(b, s.area))),
		"No matching venue here. Choose another area or All Karachi.",
	);
	check(
		s.itemIndex === undefined || !!v?.items[s.itemIndex],
		"Pick a current menu item for this branch.",
	);
	check(
		!(s.quoteRupees || s.quoteHours) || v,
		"Choose a specific branch for your quote.",
	);
	check(!s.quoteHours || s.quoteHours[0] !== s.quoteHours[1]);
	const seen = new Set();
	for (const q of s.additionalQuotes || []) {
		const a = venues.find((v) => v.id === q.branchId)?.activity;
		check(
			a &&
				s.optional.includes(a) &&
				!seen.has(a) &&
				(!q.quoteHours || q.quoteHours[0] !== q.quoteHours[1]),
			"Review your optional quotes.",
		);
		seen.add(a);
	}
	return s;
}
function calculate(g: Group) {
	if (g.replies.length && g.replies.every((r) => g.declined?.includes(r.id)))
		return g.emptyPlan ? [g.emptyPlan] : [];
	const input = g.demo
		? {
				venues: g.choices
					? venues
					: outingDemo(g.setup.dates[0], venues).venues,
			}
		: {
				venues: venues.filter((v) => {
					if (
						v.id === g.setup.branchId ||
						g.setup.additionalQuotes?.some((q) => q.branchId === v.id)
					)
						return true;
					if (v.id === "cheese-oclock") return false;
					// Area constrains the main stop. Search nearby districts for subsequent stops.
					return v.activity !== g.setup.anchor || inArea(v, g.setup.area);
				}),
			};
	return plan({
		...input,
		...g.setup,
		expected: Math.max(1, g.setup.expected - (g.declined?.length || 0)),
		dates: g.choiceDate ? [g.choiceDate] : g.setup.dates,
		optional:
			g.choices && g.choiceDate
				? g.setup.optional.filter((a) => !!g.choices?.[a])
				: g.setup.optional,
		choices: g.choices,
		choiceItems: g.choiceItems,
		replies: g.replies.filter((r) => !g.declined?.includes(r.id)),
		disableOffer: g.demo && !g.offer,
	}).slice(0, 1);
}
// Ordinary replies opt in to a fitting plan. Spending overruns, tentative
// stops and card advances still need the participant's explicit consent.
function applyDefaults(g: Group, p?: Plan) {
	if (!p?.lockable) return;
	for (const [id, share] of Object.entries(p.shares)) {
		if (
			!share.over &&
			!share.tentative &&
			!share.advance &&
			!g.approvals.includes(id)
		)
			g.approvals.push(id);
	}
	if (
		g.replies.length === g.setup.expected &&
		Object.keys(p.shares).length &&
		Object.keys(p.shares).every((id) => g.approvals.includes(id))
	)
		g.locked = { version: g.version, plan: p };
}
function safe(p: Plan, id: string, approved: string[]): SafePlan {
	return {
		date: p.date,
		why: p.why,
		warnings: p.warnings,
		complete: p.complete,
		lockable: p.lockable,
		total: p.total,
		full: p.full,
		saved: p.saved,
		mine: p.shares[id],
		stops: p.stops.map(({ ids, ...s }, index) => ({
			...s,
			count: ids.length,
			going: ids.includes(id),
			approved: ids.filter((i) => approved.includes(i)).length,
			alternatives: venues
				.filter(
					(v) =>
						v.activity === s.venue.activity &&
						v.id !== s.venue.id &&
						v.items.length,
				)
				.map((v) => {
					const itemIndex = defaultItemIndex(v.items);
					const order = v.items[itemIndex];
					return {
						id: v.id,
						name: v.name,
						area: v.area,
						itemIndex,
						item: order.name,
						price: Math.round(order.rupees * 100),
						items: v.items.map((i) => ({
							name: i.name,
							price: Math.round(i.rupees * 100),
						})),
						near: driveMinutes(s.venue, v),
						from: index ? driveMinutes(p.stops[index - 1].venue, v) : 0,
						to:
							index + 1 < p.stops.length
								? driveMinutes(v, p.stops[index + 1].venue)
								: 0,
					};
				})
				.filter((v) => v.from !== null && v.to !== null)
				.sort(
					(a, b) =>
						(a.from ?? 999) +
							(a.to ?? 999) +
							(a.near ?? 999) -
							((b.from ?? 999) + (b.to ?? 999) + (b.near ?? 999)) ||
						a.price - b.price,
				)
				.slice(0, 12),
		})),
	};
}
function view(g: Group, rev: number, session: string, plans: Plan[]): State {
	const id = g.members[session],
		owner = session === g.owner;
	const chosen = plans[g.choice] ? g.choice : 0;
	return {
		id: g.id,
		rev,
		version: g.version,
		owner,
		setup: g.setup,
		demo: g.demo,
		offer: g.offer,
		invite: owner && !g.demo ? g.invite : undefined,
		reply: g.replies.find((r) => r.id === id),
		names: g.replies.map((r) => r.name),
		approved: g.approvals.includes(id),
		declined: !!g.declined?.includes(id),
		planningCount: Math.max(0, g.setup.expected - (g.declined?.length || 0)),
		plans: plans.map((p) => ({
			...safe(p, id, g.approvals),
			exampleSplit: g.demo
				? g.replies.flatMap((r) =>
						p.shares[r.id]
							? [
									{
										name: r.id === id ? "You" : r.name,
										total: p.shares[r.id].total,
										stops: p.stops
											.filter((stop) => stop.ids.includes(r.id))
											.map((stop) => stop.venue.activity),
									},
								]
							: [],
					)
				: undefined,
			potential: g.demo
				? undefined
				: potential(
						p,
						g.replies.find((r) => r.id === id),
					),
		})),
		chosen,
		locked:
			g.locked && safe(g.locked.plan, id, Object.keys(g.locked.plan.shares)),
		lockedVersion: g.locked?.version,
		confirmed: g.approvals.length,
		required: Object.keys(plans[chosen]?.shares || {}).length,
	};
}
const baseHeaders = {
	"Cache-Control": "private, no-store",
	"Referrer-Policy": "no-referrer",
	"X-Content-Type-Options": "nosniff",
};
const json = (data: unknown, status = 200, headers = {}) =>
	Response.json(data, { status, headers: { ...baseHeaders, ...headers } });
const uuid = z.string().regex(/^[0-9a-f]{32}$/);
export async function api(req: Request, db: Binding, revision: string) {
	try {
		const url = new URL(req.url);
		if (url.pathname === "/api/health") return json({ revision });
		if (url.pathname === "/api/catalogue") return json({ venues });
		check(
			url.pathname === "/api" && req.method === "POST",
			"Unknown request",
			404,
		);
		check(
			req.headers.get("content-type") === "application/json" &&
				req.headers.get("x-sceneon") === "1" &&
				(!req.headers.get("origin") ||
					req.headers.get("origin") === url.origin),
			"Request refused",
			403,
		);
		check(
			Number(req.headers.get("content-length") || 0) < 50000,
			"Request too large",
			413,
		);
		const text = await req.text();
		check(text.length <= 12000, "Request too large", 413);
		const data = z
			.object({
				action: z.string(),
				key: uuid,
				id: uuid.optional(),
				rev: int(1, 10000000).optional(),
				value: z.unknown(),
			})
			.parse(JSON.parse(text));
		const { action, key, value } = data;
		const cookie = req.headers
			.get("cookie")
			?.match(/(?:^|; )gs=([a-f0-9]{32})(?:;|$)/)?.[1];
		const token = cookie || rand(),
			session = await hash(token);
		const headers = cookie
			? {}
			: {
					"Set-Cookie":
						"gs=" +
						token +
						"; HttpOnly; SameSite=Lax; Path=/; Max-Age=5616000" +
						(url.protocol === "https:" ? "; Secure" : ""),
				};
		const now = Date.now();
		const sql = (q: string, ...args: (string | number)[]) =>
			db.prepare(q).bind(...args);
		if (action !== "read") {
			const k = await hash(
				(req.headers.get("cf-connecting-ip") || "local") +
					Math.floor(now / 60000) +
					(["create", "demo", "join", "rotate"].includes(action)
						? "entry"
						: "edit"),
			);
			const limit = (await sql(
				"INSERT INTO limits VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET count=count+1 RETURNING count",
				k,
				now + 120000,
			).first()) as { count: number };
			check(limit.count <= 90, "Too many changes. Try again in a minute.", 429);
		}
		if (["create", "demo"].includes(action) || Math.random() < 0.01) {
			await sql("DELETE FROM outings WHERE expires < ?", now).run();
			await sql("DELETE FROM limits WHERE expires < ?", now).run();
		}
		const fresh = action === "create" || action === "demo";
		const compact = action === "join" && !data.id;
		const code = compact ? uuid.parse(value) : undefined;
		const found = code
			? ((await sql(
					"SELECT id FROM outings WHERE json_extract(payload,'$.invite')=? AND expires>?",
					code,
					now,
				).first()) as { id: string } | undefined)
			: undefined;
		if (compact)
			check(found, "This invitation has expired or been replaced.", 403);
		const gid = fresh
			? (await hash(session + key)).slice(0, 32)
			: (found?.id ?? uuid.parse(data.id));
		const row = (await sql(
			"SELECT rev,payload FROM outings WHERE id=? AND expires>?",
			gid,
			now,
		).first()) as { rev: number; payload: string } | null;
		let g: Group,
			rev = row?.rev || 0;
		if (fresh && !row) {
			const example = outingDemo(saturday(), venues);
			const sim = action === "demo";
			g = {
				id: gid,
				owner: session,
				members: { [session]: sim ? "judge" : rand() },
				invite: rand(),
				demo: sim,
				version: 1,
				choice: 0,
				keys: [],
				offer: sim,
				setup: sim
					? {
							dates: example.dates,
							anchor: "Dinner",
							branchId: "kababjees-do-darya",
							area: "DHA",
							optional: ["Gaming", "Dessert"],
							expected: 5,
							start: 1140,
						}
					: setup(value),
				replies: sim ? example.replies.filter((r) => r.id !== "judge") : [],
				conflicts: [],
				approvals: [],
			};
		} else {
			check(row, "This plan has expired or no longer exists.", 404);
			g = JSON.parse(row.payload);
			// Retire legacy private conflict flags when reading older groups.
			g.conflicts = [];
		}
		g.choice = 0;
		const id = g.members[session];
		const duplicate = g.keys.includes(session + key);
		if (action === "join" && !id) {
			check(
				!g.demo && g.invite === value,
				"Invite expired. Ask the host for a new link.",
				403,
			);
			check(
				Object.keys(g.members).length < g.setup.expected,
				"This group is full.",
				409,
			);
			g.members[session] = rand();
		} else {
			check(id, "Open your invitation on this device first.", 403);
			if (
				duplicate ||
				action === "read" ||
				action === "join" ||
				(fresh && row)
			) {
				const current = calculate(g);
				const expected = await hash(JSON.stringify(current[g.choice] || null));
				if (g.fingerprint && g.fingerprint !== expected) {
					g.approvals = [];
					g.version += 1;
					for (const p of current) {
						p.lockable = false;
						p.warnings.unshift(
							"Hours, costs or available times changed. Save your reply again to refresh this proposal.",
						);
					}
				} else applyDefaults(g, current[g.choice]);
				return json(view(g, rev, session, current), 200, headers);
			}
			if (!fresh)
				check(
					data.rev === rev,
					"The group changed. Review the latest plan and retry.",
					409,
				);
			if (action === "rotate") {
				check(g.owner === session && !g.demo, "Host only", 403);
				g.invite = rand();
			} else if (action === "leave") {
				if (g.owner === session) {
					check(
						(
							await sql(
								"DELETE FROM outings WHERE id=? AND rev=?",
								gid,
								rev,
							).run()
						).meta.changes === 1,
						"Plan changed. Review before deleting.",
						409,
					);
					return json({ left: true });
				}
				delete g.members[session];
				g.replies = g.replies.filter((r) => r.id !== id);
				g.declined = (g.declined || []).filter((x) => x !== id);
				g.locked = undefined;
			} else if (action === "save") {
				const nickname = (value as { name?: unknown })?.name;
				check(
					typeof nickname === "string" && nickname.trim(),
					"Enter your nickname.",
				);
				check(
					/^[A-Za-z]+$/.test(nickname.trim()),
					"Use letters A–Z only, without spaces, numbers or symbols.",
				);
				const reply = responseSchema.parse(value);
				check(
					reply.windows.every(
						(w) => g.setup.dates.includes(w.date) && w.end > w.start,
					),
					"Check your arrival and departure times.",
				);
				check(
					!reply.max || reply.max >= reply.budget,
					"Maximum must be at least your preferred spend.",
				);
				g.replies = [...g.replies.filter((r) => r.id !== id), { ...reply, id }];
			} else if (action === "setup") {
				check(g.owner === session && !g.demo, "Host only", 403);
				const next = setup(value);
				check(
					next.expected === g.setup.expected &&
						next.anchor === g.setup.anchor &&
						String(next.dates) === String(g.setup.dates) &&
						String(next.optional) === String(g.setup.optional),
				);
				// Editing one quote must not reset orders selected at other stops.
				// The main order lives in setup. Only keep explicit optional choices.
				const pinned: Partial<Record<Activity, string>> = {};
				const orders: Partial<Record<Activity, number>> = {};
				for (const activity of next.optional) {
					const branch = g.choices?.[activity];
					const index = g.choiceItems?.[activity];
					if (!branch || index === undefined) continue;
					const quote = next.additionalQuotes?.find((q) =>
						venues.some((v) => v.id === q.branchId && v.activity === activity),
					);
					if (quote && quote.branchId !== branch) continue;
					pinned[activity] = branch;
					orders[activity] = index;
				}
				g.setup = next;
				g.choices = Object.keys(pinned).length ? pinned : undefined;
				g.choiceItems = g.choices ? orders : undefined;
				g.choiceDate = undefined;
			} else if (action === "stop") {
				check(g.owner === session, "Only the host can change stops.", 403);
				const selection = z
					.strictObject({
						activity,
						venueId: label(90),
						itemIndex: int(0, 50).optional(),
					})
					.parse(value);
				const current = calculate(g)[0];
				check(
					current &&
						current.stops.some((s) => s.venue.activity === selection.activity),
					"This stop is no longer in the plan.",
					409,
				);
				const venue = venues.find(
					(v) =>
						v.id === selection.venueId &&
						v.activity === selection.activity &&
						v.items.length,
				);
				check(venue, "Choose a listed venue for this activity.");
				const itemIndex = selection.itemIndex ?? defaultItemIndex(venue.items);
				check(venue.items[itemIndex], "Choose a listed menu item.");
				const choices = Object.fromEntries(
					current.stops.map((s) => [s.venue.activity, s.venue.id]),
				) as Partial<Record<Activity, string>>;
				const choiceItems = { ...g.choiceItems };
				if (
					g.setup.anchor === current.stops[0].venue.activity &&
					g.setup.itemIndex !== undefined
				)
					choiceItems[g.setup.anchor] = g.setup.itemIndex;
				choices[selection.activity] = venue.id;
				choiceItems[selection.activity] = itemIndex;
				g.choices = choices;
				g.choiceItems = choiceItems;
				g.choiceDate = current.date;
				if (selection.activity === g.setup.anchor) {
					g.setup = {
						...g.setup,
						branchId: venue.id,
						area: inArea(venue, g.setup.area) ? g.setup.area : venue.area,
						itemIndex,
						quoteRupees: undefined,
						quoteHours: undefined,
					};
				} else {
					g.setup.additionalQuotes = g.setup.additionalQuotes?.filter(
						(q) =>
							!venues.some(
								(v) => v.id === q.branchId && v.activity === selection.activity,
							),
					);
				}
				const revised = calculate(g)[0];
				check(
					revised &&
						Object.entries(choices).every(([a, id]) =>
							revised.stops.some(
								(s) => s.venue.activity === a && s.venue.id === id,
							),
						),
					"That stop does not fit the current time or spending limits. Choose another venue.",
				);
			} else if (action === "offer") {
				check(g.demo);
				g.offer = z.boolean().parse(value);
			} else if (action === "choose") {
				check(g.owner === session, "Host only", 403);
				g.choice = int(0, 0).parse(value);
			} else if (action === "decline" || action === "rejoin") {
				check(g.replies.some((r) => r.id === id));
				if (action === "decline") {
					const previous = calculate(g)[0];
					if (previous)
						g.emptyPlan = {
							...previous,
							total: 0,
							full: 0,
							saved: 0,
							shares: {},
							payer: undefined,
							lockable: false,
							warnings: [],
							why: "No participants currently included.",
							stops: previous.stops.map((s) => ({
								...s,
								ids: [],
								total: 0,
								full: 0,
								saved: 0,
							})),
						};
				}
				g.declined = (g.declined || []).filter((x) => x !== id);
				if (action === "decline") {
					g.declined.push(id);
					g.locked = undefined;
				}
			} else check(fresh || action === "approve", "Unknown action");
		}
		const plans = calculate(g);
		if (["offer", "setup", "save", "leave"].includes(action)) g.choice = 0;
		const p = plans[g.choice];
		if (action === "choose") check(p);
		const digest = await hash(JSON.stringify(p || null));
		if (action === "approve") {
			check(
				digest === g.fingerprint,
				"Information changed. Save a new reply before approving.",
				409,
			);
			check(
				p?.shares[id] && p.lockable,
				"Resolve outstanding details before approval.",
			);
			const consent = z
				.object({
					over: z.boolean(),
					payer: z.boolean(),
					tentative: z.boolean(),
				})
				.parse(value);
			check(
				!p.shares[id].over || consent.over,
				"Confirm the overrun privately.",
			);
			check(
				!p.shares[id].tentative || consent.tentative,
				"Confirm your tentative attendance.",
			);
			check(p.payer !== id || consent.payer, "Confirm the card payment.");
			if (!g.approvals.includes(id)) g.approvals.push(id);
			if (
				g.replies.length === g.setup.expected &&
				Object.keys(p.shares).every((i) => g.approvals.includes(i))
			)
				g.locked = { version: g.version, plan: p };
		} else if (!["rotate", "join"].includes(action)) {
			g.version += fresh ? 0 : 1;
			g.fingerprint = digest;
			g.approvals = g.demo
				? Object.keys(p?.shares || {}).filter((i) => i !== "judge")
				: [];
		}
		if (!["rotate", "join"].includes(action)) applyDefaults(g, p);
		g.keys = [...g.keys.slice(-39), session + key];
		const payload = JSON.stringify(g);
		const saved = row
			? await sql(
					"UPDATE outings SET payload=?,rev=rev+1 WHERE id=? AND rev=?",
					payload,
					gid,
					rev,
				).run()
			: await sql(
					"INSERT OR IGNORE INTO outings VALUES (?,1,?,?)",
					gid,
					payload,
					now + (g.demo ? 7200000 : 65 * 86400000),
				).run();
		check(saved.meta.changes === 1, "The group changed. Please retry.", 409);
		return json(
			action === "leave" ? { left: true } : view(g, rev + 1, session, plans),
			200,
			headers,
		);
	} catch (err) {
		if (err instanceof Problem) return json({ error: err.message }, err.status);
		if (err instanceof z.ZodError || err instanceof SyntaxError)
			return json(
				{
					error:
						"Check your answers. Use nicknames only and leave out card numbers.",
				},
				400,
			);
		return json(
			{ error: "Could not reach the plan store. Please retry." },
			503,
		);
	}
}
