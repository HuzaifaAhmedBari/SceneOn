import { Sun, Moon, IceCreamBowl, TriangleAlert } from "lucide-react";
import { MapLink } from "./controls.tsx";
import { createRoot } from "react-dom/client";
import { useCallback, useState, useEffect, useRef } from "react";
import {
	MapPin,
	LockKeyhole,
	Users,
	Play,
	Copy,
	MessageCircle,
	RotateCcw,
	ReceiptText,
	CalendarCheck,
	Gamepad2,
	Utensils,
	Check,
	Link2,
	Share2,
	ArrowLeft,
} from "lucide-react";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/bricolage-grotesque/index.css";
import "./style.css";
import "./prices.css";
import type { Venue } from "../core/types.ts";
import { defaultItemIndex, venueMatcher } from "../core/venues.ts";
import { type State, type Setup, activities, dateText, day } from "./types.ts";
import { PlanView, VenueInfo, wa } from "./plan.tsx";
import { SetupForm, ResponseForm } from "./forms.tsx";
import { Split } from "./prices.tsx";
import { money } from "./types.ts";
import { PageHistory, type Screen } from "./navigation.ts";
const entryLocation = { pathname: location.pathname, hash: location.hash };
const storedPages = history.state?.sceneonPages as Screen[] | undefined;
const initialScreen: Screen =
	entryLocation.hash || entryLocation.pathname === "/demo"
		? "loading"
		: storedPages && ["start", "privacy"].includes(storedPages.at(-1) || "")
			? storedPages.at(-1)!
			: entryLocation.pathname === "/split"
				? "split"
				: entryLocation.pathname === "/venues"
					? "venues"
					: "home";
const freshKey = () => crypto.randomUUID().replaceAll("-", "");
async function request(
	action: string,
	id?: string,
	rev?: number,
	value: unknown = null,
	key = freshKey(),
): Promise<State & { left?: boolean }> {
	const res = await fetch("/api", {
		method: "POST",
		headers: { "Content-Type": "application/json", "X-SceneOn": "1" },
		body: JSON.stringify({ action, id, rev, value, key }),
		signal: AbortSignal.timeout(12000),
	});
	const body = await res.json();
	if (!res.ok)
		throw Object.assign(
			new Error(body.error || "Could not update. Please retry."),
			{ status: res.status },
		);
	return body;
}
const planKey = "sceneon-plans";
function recent(): string[] {
	try {
		const ids = JSON.parse(localStorage.getItem(planKey) || "[]");
		return Array.from(
			new Set([
				localStorage.getItem("lastGroup"),
				...(Array.isArray(ids) ? ids : []),
			]),
		).filter(
			(id): id is string => typeof id === "string" && /^[a-f0-9]{32}$/.test(id),
		);
	} catch {
		return [];
	}
}
function remember(id: string, remove = false) {
	try {
		const ids = recent().filter((x) => x !== id);
		if (!remove) ids.unshift(id);
		localStorage.setItem(planKey, JSON.stringify(ids));
		localStorage.removeItem("lastGroup");
		return true;
	} catch {
		return false;
	}
}

function MyPlans({
	open,
	repeat,
}: {
	open: (id: string) => void;
	repeat: (g: State) => void;
}) {
	const [plans, setPlans] = useState<State[]>([]);
	const [removing, remove] = useState<string>();
	const [removeError, setRemoveError] = useState(false);
	function forget(id: string) {
		if (!remember(id, true)) {
			setRemoveError(true);
			return;
		}
		setPlans((saved) => saved.filter((g) => g.id !== id));
		remove(undefined);
	}
	const [today, setToday] = useState(() => day());
	const [retry, refresh] = useState(0);
	const [failed, fail] = useState(false);
	useEffect(() => {
		const update = () => setToday(day());
		const midnight = Date.parse(today + "T00:00:00+05:00") + 86400000;
		const timer = window.setTimeout(update, midnight - Date.now());
		document.addEventListener("visibilitychange", update);
		return () => {
			window.clearTimeout(timer);
			document.removeEventListener("visibilitychange", update);
		};
	}, [today]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: retry explicitly reruns the membership checks.
	useEffect(() => {
		let active = true;
		async function load() {
			fail(false);
			const found: State[] = [];
			const ids = recent();
			// Limit concurrent reads, and never display a plan until membership is verified.
			while (active && ids.length) {
				await Promise.all(
					ids.splice(0, 4).map(async (id) => {
						try {
							const plan = await request("read", id);
							if (!plan.demo) found.push(plan);
						} catch (e) {
							if (!active) return;
							if ([403, 404].includes((e as { status: number }).status))
								remember(id, true);
							else fail(true);
						}
					}),
				);
				if (active) {
					// A history entry may have been removed while the next batch loaded.
					const saved = new Set(recent());
					setPlans(found.filter((g) => saved.has(g.id)));
				}
			}
		}
		load();
		return () => {
			active = false;
		};
	}, [retry]);
	const entries = plans.map((g) => {
		const plan = g.plans[g.chosen];
		const allDates = plan ? [plan.date] : g.setup.dates;
		return { g, plan, allDates, dates: allDates.filter((d) => d >= today) };
	});
	const upcoming = entries
		.filter(({ dates }) => dates.length)
		.sort((a, b) => a.dates[0].localeCompare(b.dates[0]));
	const past = entries
		.filter(({ dates }) => !dates.length)
		.sort((a, b) =>
			b.allDates[b.allDates.length - 1].localeCompare(
				a.allDates[a.allDates.length - 1],
			),
		);
	return (
		<>
			{(upcoming.length > 0 || failed) && (
				<section className="my-plans stack">
					<div className="row">
						<h2>Your plans</h2>
						<small>On this browser</small>
					</div>
					<div className="plan-list">
						{upcoming.map(({ g, plan, dates }) => {
							const agreed = plan && g.lockedVersion === g.version;
							const activities = plan
								? plan.stops.map((s) => s.venue.activity)
								: [g.setup.anchor, ...g.setup.optional];
							return (
								<button type="button" key={g.id} onClick={() => open(g.id)}>
									<span>
										<CalendarCheck /> {dates.map(dateText).join(" / ")} ·{" "}
										{agreed
											? "Agreed"
											: plan
												? "Proposed"
												: "Collecting replies"}
									</span>
									<strong>{activities.join(" + ")}</strong>
									<small>
										{[
											plan?.stops[0]?.venue.name || g.setup.area,
											g.names.join(", ") || g.setup.expected + " invited",
										]
											.filter(Boolean)
											.join(" · ")}
									</small>
								</button>
							);
						})}
					</div>
					{failed && (
						<button type="button" onClick={() => refresh(retry + 1)}>
							Couldn’t load all plans · Retry
						</button>
					)}
				</section>
			)}
			{past.length > 0 && (
				<details className="past-plans">
					<summary>
						<RotateCcw /> Past plans ({past.length})
					</summary>
					<p>On this browser · Available for up to 65 days from creation.</p>
					<div className="history-list">
						{past.map(({ g, plan, allDates }) => (
							<article className="panel stack" key={g.id}>
								<small className="history-date">
									<CalendarCheck /> {allDates.map(dateText).join(" / ")} ·{" "}
									{!plan
										? "No itinerary"
										: g.lockedVersion === g.version
											? "Agreed"
											: "Proposed"}
								</small>
								<h3>
									{plan
										? plan.stops.map((s) => s.venue.name).join(" → ")
										: [g.setup.anchor, ...g.setup.optional].join(" + ")}
								</h3>
								<p>
									{plan && <>{g.required} included · </>}
									{g.names.length
										? "Replies from " + g.names.join(", ")
										: "No replies"}
								</p>
								{plan && (
									<div className="history-costs">
										<div>
											<small>Your estimate</small>
											<strong>
												{plan.mine ? money(plan.mine.total) : "Not included"}
											</strong>
										</div>
										<div>
											<small>Group estimate</small>
											<strong>{money(plan.total)}</strong>
										</div>
									</div>
								)}
								{removing === g.id ? (
									<div className="history-actions">
										<p>
											Remove from this browser? The group plan will stay
											available to others.
										</p>
										{removeError && (
											<p role="alert">
												Couldn’t update browser storage. Please retry.
											</p>
										)}
										<div className="chips">
											<button type="button" onClick={() => remove(undefined)}>
												Keep
											</button>
											<button
												type="button"
												className="destructive"
												onClick={() => forget(g.id)}
											>
												Remove
											</button>
										</div>
									</div>
								) : (
									<div className="chips history-actions">
										<button
											type="button"
											className="primary"
											onClick={() => repeat(g)}
										>
											<RotateCcw /> Plan again
										</button>
										<button
											type="button"
											className="destructive"
											onClick={() => {
												setRemoveError(false);
												remove(g.id);
											}}
										>
											Remove from history
										</button>
									</div>
								)}
							</article>
						))}
					</div>
				</details>
			)}
		</>
	);
}
function Theme() {
	const [mode, set] = useState(() => {
		try {
			return localStorage.getItem("sceneon-theme") || "system";
		} catch {
			return "system";
		}
	});
	const [systemDark, update] = useState(
		() => matchMedia("(prefers-color-scheme: dark)").matches,
	);
	useEffect(() => {
		const media = matchMedia("(prefers-color-scheme: dark)");
		const change = () => update(media.matches);
		media.addEventListener("change", change);
		return () => media.removeEventListener("change", change);
	}, []);
	const dark = mode === "dark" || (mode === "system" && systemDark);
	useEffect(() => {
		document.documentElement.dataset.theme = dark ? "dark" : "light";
		document
			.querySelector("meta[name=theme-color]")
			?.setAttribute("content", dark ? "#18131e" : "#fffaf1");
		try {
			localStorage.setItem("sceneon-theme", mode);
		} catch {}
	}, [mode, dark]);
	const next = dark ? "light" : "dark";
	const label = "Switch to " + next + " mode";
	return (
		<button
			className="theme"
			type="button"
			title={label}
			aria-label={label}
			onClick={() => set(next)}
		>
			{dark ? <Sun /> : <Moon />}
		</button>
	);
}
function App() {
	const [navigation] = useState(() => new PageHistory(initialScreen));
	const [screen, setScreen] = useState<Screen>(initialScreen);
	const [draft, setDraft] = useState<Setup>();
	const [g, group] = useState<State>(),
		[venues, store] = useState<Venue[]>([]),
		[initial, pick] = useState<Venue>();
	const [error, warn] = useState(""),
		[message, say] = useState(""),
		[busy, wait] = useState(false),
		[filter, select] = useState("All");
	const running = useRef(false),
		statusTimer = useRef<number>(0);
	const [search, find] = useState("");
	const [orders, setOrders] = useState<Record<string, number>>({});
	const order = initial ? orders[initial.id] : undefined;
	const listedOrder = (v: Venue) =>
		orders[v.id] ?? (v.items.length ? defaultItemIndex(v.items) : 0);
	const matchesSearch = venueMatcher(search);
	const matches = venues.filter(
		(v) => (filter === "All" || v.activity === filter) && matchesSearch(v),
	);
	const notify = useCallback((text: string) => {
		say(text);
		clearTimeout(statusTimer.current);
		statusTimer.current = window.setTimeout(() => say(""), 3000);
	}, []);
	useEffect(
		() =>
			navigation.listen((next) => {
				setScreen(next);
				say("");
				warn("");
				if (next === "home") {
					group(undefined);
					pick(undefined);
				}
				window.scrollTo(0, 0);
			}),
		[navigation],
	);
	function go(next: Screen, planId = g?.id) {
		say("");
		const url =
			next === "split" || next === "venues"
				? "/" + next
				: planId && ["plan", "invite", "answer", "edit"].includes(next)
					? "/#plan/" + planId
					: "/";
		// Saved plans are a new navigation boundary. Editing keeps the plan
		// underneath it so Back returns to the same plan.
		if (next === "plan") navigation.root(next, url);
		else navigation.go(next, url);
	}
	function home() {
		navigation.root("home", "/");
	}
	async function copy(text: string) {
		try {
			await navigator.clipboard.writeText(text);
			notify("Copied to clipboard");
		} catch {
			window.prompt("Copy this text", text);
		}
	}
	async function act(action: string, value?: unknown, id = g?.id) {
		if (running.current) return;
		const origin = navigation.current;
		running.current = true;
		wait(true);
		warn("");
		try {
			const old = g?.plans[g.chosen]?.mine?.total;
			const key = freshKey();
			const next = await request(action, id, g?.rev, value, key).catch(
				async (error) => {
					// A guest taking a seat increments rev without changing the proposal.
					// Never retry an approval or overwrite a different reply.
					if (action !== "save" || error.status !== 409 || !g || !id)
						throw error;
					const latest = await request("read", id);
					group(latest);
					if (
						latest.version !== g.version ||
						JSON.stringify(latest.setup) !== JSON.stringify(g.setup) ||
						JSON.stringify(latest.reply) !== JSON.stringify(g.reply)
					)
						throw error;
					return request(action, id, latest.rev, value, key);
				},
			);
			if (next.left) {
				if (id) remember(id, true);
				home();
				return;
			}
			if (!next.demo) {
				remember(next.id);
			}
			// A browser Back while a request is in flight must keep the user
			// on the page they chose. The saved plan remains in Your plans.
			if (navigation.current !== origin) return;
			group(next);
			if (
				["demo", "join", "read", "create", "setup", "save"].includes(action) &&
				!(action === "save" && navigation.current === "plan")
			) {
				const destination =
					action === "create" && next.setup.expected > 1
						? "invite"
						: next.reply
							? "plan"
							: next.owner && !next.demo && next.setup.expected > 1
								? "invite"
								: "answer";
				navigation.root(destination, "/#plan/" + next.id);
			}
			const cost = next.plans[next.chosen]?.mine?.total;
			if (old != null && cost != null && old !== cost)
				notify(
					"Your estimate " +
						(cost < old ? "fell" : "rose") +
						" by Rs " +
						(Math.abs(cost - old) / 100).toLocaleString("en-US"),
				);
			if (action === "rotate") notify("Old invite revoked");
			if (action === "decline")
				notify("You’re sitting this one out. You can rejoin later.");
			if (action === "rejoin") notify("You’ve rejoined the plan");
			if (action === "approve")
				notify(
					next.lockedVersion === next.version
						? "Plan agreed"
						: "Approval saved",
				);
		} catch (err) {
			warn(
				err instanceof Error && err.name === "Error"
					? err.message
					: "Connection interrupted. Your edits are still here. Please retry.",
			);
			if (!g && !id) home();
		} finally {
			wait(false);
			running.current = false;
		}
	}
	// biome-ignore lint/correctness/useExhaustiveDependencies: Consume the initial invitation only once, before rewriting its fragment.
	useEffect(() => {
		fetch("/api/catalogue")
			.then(async (response) => {
				if (!response.ok) throw new Error("Catalogue unavailable");
				const { venues } = await response.json();
				if (
					!Array.isArray(venues) ||
					!venues.length ||
					!venues.every((venue) => venue && Array.isArray(venue.items))
				)
					throw new Error("Invalid catalogue");
				store(venues);
			})
			.catch(async () => {
				try {
					const snapshot = await import("../data/catalogue.json");
					store(snapshot.default as Venue[]);
					warn("Using saved menu prices. Refresh to check for updates.");
				} catch {
					warn("Catalogue unavailable. Refresh to retry.");
				}
			});
		const [kind, id, code] = entryLocation.hash.slice(1).split("/");
		if (entryLocation.pathname === "/demo") act("demo");
		else if (kind === "j" && id) {
			if (!/^[\w-]{22}$/.test(id)) {
				home();
				warn("Invalid invitation. Ask for a new link.");
				return;
			}
			const token = Array.from(
				atob(id.replaceAll("-", "+").replaceAll("_", "/") + "=="),
				(c) => c.charCodeAt(0).toString(16).padStart(2, "0"),
			).join("");
			act("join", token);
		} else if (kind === "join" && code && id) act("join", code, id);
		else if (kind === "plan" && id) act("read", null, id);
		else if (kind) home();
	}, []);
	// A browser Forward after returning home can revisit a saved plan.
	// Restore its private session before rendering the page.
	// biome-ignore lint/correctness/useExhaustiveDependencies: restore only when the page changes.
	useEffect(() => {
		if (!g && ["plan", "invite", "answer", "edit"].includes(screen)) {
			const id = location.hash.match(/^#plan\/([a-f0-9]{32})$/)?.[1];
			if (id) act("read", null, id);
			else home();
		}
	}, [screen, g]);
	useEffect(() => {
		if (!g || g.demo) return;
		let cancelled = false;
		const poll = async () => {
			if (running.current || document.hidden) return;
			try {
				const next = await request("read", g.id);
				if (
					!cancelled &&
					!running.current &&
					(next.rev > g.rev || next.version !== g.version)
				) {
					group(next);
					notify(
						`Group updated · ${next.names.length} ${next.names.length === 1 ? "reply" : "replies"}`,
					);
				}
			} catch {
				if (!cancelled) notify("Sync paused. Trying again…");
			}
		};
		const timer = setInterval(poll, 3500);
		window.addEventListener("online", poll);
		return () => {
			cancelled = true;
			clearInterval(timer);
			window.removeEventListener("online", poll);
		};
	}, [g, notify]);
	const invite = g?.invite
		? location.origin +
			"/#j/" +
			btoa(
				String.fromCharCode(
					...g.invite.match(/../g)!.map((h) => parseInt(h, 16)),
				),
			)
				.replaceAll("+", "-")
				.replaceAll("/", "_")
				.slice(0, 22)
		: "";
	const inviteDates = g?.setup.dates.map(dateText).join(" / ") ?? "";
	const share =
		"Join our " +
		g?.setup.anchor.toLowerCase() +
		" plan in Karachi" +
		(g && g.setup.dates.length > 1 ? " · " + inviteDates : "") +
		". Reply privately on SceneOn.\n" +
		invite;
	function start(v?: Venue, prefill?: Setup) {
		setDraft(prefill);
		pick(v);
		go("start");
	}
	function repeat(previous: State) {
		const {
			expected,
			anchor,
			optional,
			start: time,
			area,
			branchId,
			itemIndex,
			dates,
		} = previous.setup;
		const plan = previous.plans[previous.chosen];
		const main = plan?.stops.find((stop) => stop.venue.activity === anchor);
		const preferredId = main?.venue.id ?? branchId;
		const venue = venues.find(
			(v) => v.id === preferredId && v.activity === anchor,
		);
		const selectedId = venues.length ? venue?.id : preferredId;
		const weekday = new Date(plan?.date ?? dates[0]).getUTCDay();
		const offset = (weekday - new Date(day()).getUTCDay() + 7) % 7 || 7;
		// Only copy planning preferences. Replies, confirmations and prices belong to the old outing.
		start(undefined, {
			expected,
			anchor,
			optional: plan
				? plan.stops.map((s) => s.venue.activity).filter((a) => a !== anchor)
				: optional,
			start: time,
			area,
			dates: [day(offset)],
			branchId: selectedId,
			itemIndex:
				selectedId &&
				selectedId === branchId &&
				itemIndex !== undefined &&
				(!venue || venue.items[itemIndex])
					? itemIndex
					: undefined,
		});
	}
	return (
		<>
			<header>
				<nav>
					<button type="button" className="brand" onClick={home}>
						<img alt="" src="/mark.svg" />
						SceneOn
					</button>
					{g?.demo ? (
						<button type="button" className="reset" onClick={() => act("demo")}>
							<RotateCcw />
							Reset demo
						</button>
					) : (
						<div className="chips">
							{screen === "home" && (
								<button
									type="button"
									className="text"
									onClick={() => go("venues")}
								>
									<MapPin />
									Karachi venues
								</button>
							)}
							{screen === "plan" && g?.owner && g.setup.expected > 1 && (
								<button
									type="button"
									className="text"
									onClick={() => go("invite")}
								>
									Invites
								</button>
							)}
						</div>
					)}
					<Theme />
				</nav>
			</header>
			{g?.demo && (
				<div className="example">
					Demo · Sample replies, real DHA venues and listed prices
				</div>
			)}
			{busy && <div className="progress" />}
			{message && (
				<div className="toast" role="status">
					{message}
				</div>
			)}
			{error && (
				<div role="alert" className="toast danger">
					<TriangleAlert />
					{error}{" "}
					<button
						type="button"
						className="text"
						aria-label="Dismiss"
						onClick={() => warn("")}
					>
						×
					</button>
				</div>
			)}
			<main
				aria-busy={busy}
				className={
					screen === "home"
						? "home"
						: screen === "plan" || screen === "venues" || screen === "split"
							? "content"
							: "narrow"
				}
			>
				{screen !== "home" && (
					<div className="page-navigation">
						<button
							type="button"
							className="page-back"
							onClick={() => navigation.back()}
						>
							<ArrowLeft /> Back
						</button>
					</div>
				)}
				{screen === "home" && (
					<>
						<section className="hero">
							<div className="pitch">
								<small>
									<MapPin /> Make plans in Karachi
								</small>
								<h1>
									Less debating.
									<br />
									More <span>hanging out.</span>
								</h1>
								<p>
									Send one link. Friends pick a time and set a budget in
									private. See where you can meet and what you’ll each pay.
								</p>
								<div className="actions">
									<button
										type="button"
										className="primary"
										data-testid="create"
										onClick={() => start()}
									>
										<Users />
										Plan with friends
									</button>
									<button
										type="button"
										className="secondary"
										data-testid="demo"
										onClick={() => act("demo")}
									>
										<Play fill="currentColor" />
										Try a 60-second demo
									</button>
								</div>
								<div className="note">
									<LockKeyhole /> No sign-in. Your budget stays private.
								</div>
								<button
									type="button"
									className="text split-link"
									data-testid="split"
									onClick={() => {
										pick(undefined);
										go("split");
									}}
								>
									<ReceiptText />
									Check menu prices & split a bill
								</button>
							</div>
							<div className="art">
								<img
									className="hero-img"
									src="/rooftop.webp"
									alt="Five friends sharing dinner on a Karachi rooftop at sunset"
								/>
								<div className="ticket">
									<div>
										<small>Example · Your share</small>
										<strong>Rs 1,729</strong>
									</div>
									<div className="parts">
										<div>
											<Utensils /> Dinner <b>Rs 1,189</b>
										</div>
										<div>
											<Gamepad2 /> Gaming <b>Rs 250</b>
										</div>
										<div>
											<IceCreamBowl /> Dessert <b>Rs 290</b>
										</div>
									</div>
									<span className="save">
										<Check />3 stops in DHA
									</span>
								</div>
							</div>
						</section>
						<MyPlans open={(id) => act("read", null, id)} repeat={repeat} />
						<section className="how">
							{[
								[
									Link2,
									"Send one invite",
									"Friends pick times and a budget privately.",
								],
								[
									CalendarCheck,
									"Pick a time and place",
									"Compare Karachi spots and optional stops.",
								],
								[
									ReceiptText,
									"Know your share",
									"Check discounts and skip the stops you don’t want.",
								],
							].map(([Icon, title, copy]) => {
								const Badge = Icon as typeof Link2;
								return (
									<div className="feature" key={String(title)}>
										<span className="tile">
											<Badge />
										</span>
										<div>
											<h3>{String(title)}</h3>
											<p>{String(copy)}</p>
										</div>
									</div>
								);
							})}
						</section>
					</>
				)}
				{screen === "loading" && (
					<section className="panel">
						<h2>{error ? "Couldn’t open your link" : "Opening your plan…"}</h2>
						<button type="button" onClick={() => location.reload()}>
							Retry
						</button>
					</section>
				)}
				{(screen === "start" || screen === "edit") && (
					<SetupForm
						initial={initial}
						draft={draft}
						order={order}
						existing={screen === "edit" ? g?.setup : undefined}
						act={act}
						venues={venues}
					/>
				)}
				{g && screen === "invite" && (
					<section className="panel stack">
						<div>
							<small>
								<CalendarCheck />
								Karachi · {inviteDates}
							</small>
							<h1>
								{g.setup.anchor} for {g.setup.expected}
							</h1>
							<p>Send one link. Everyone answers in their own browser.</p>
						</div>
						<div className="replies">
							<strong data-testid="count">
								{g.names.length} of {g.setup.expected} replies
							</strong>
							<div className="dots">
								{Array.from({ length: g.setup.expected }, (_, i) => (
									<span key={g.id + String(i + 1)}>
										{g.names[i]?.slice(0, 1).toUpperCase() || "·"}
									</span>
								))}
							</div>
							<p>{g.names.join(", ") || "Waiting for the first reply"}</p>
						</div>
						<div className="chips share-actions">
							<button
								type="button"
								className="primary"
								data-testid="copy-invite"
								onClick={() => copy(share)}
							>
								<Copy />
								Copy invite
							</button>
							<a
								className="button"
								href={wa(share)}
								rel="noreferrer"
								target="_blank"
							>
								<MessageCircle />
								WhatsApp
							</a>
							{!!navigator.share && (
								<button
									type="button"
									aria-label="Share invite"
									onClick={() =>
										navigator.share({ text: share }).catch(() => {})
									}
								>
									<Share2 /> Share
								</button>
							)}
						</div>
						<button
							type="button"
							className="wide secondary"
							onClick={() => go(g.reply ? "plan" : "answer")}
						>
							{g.reply ? "See my plan" : "Add my private reply"}
						</button>
						<p>
							<LockKeyhole /> Anyone with this link can take an open seat. Share
							only with your group.
						</p>
						<button
							type="button"
							className="destructive"
							onClick={() => act("rotate")}
						>
							Revoke link & create another
						</button>
					</section>
				)}
				{g && screen === "answer" && (
					<ResponseForm key={g.id} g={g} act={act} />
				)}
				{g?.reply && screen === "plan" && (
					<PlanView
						key={g.id + g.version}
						g={g}
						act={act}
						copy={copy}
						edit={() => go("answer")}
						correct={() => go("edit")}
					/>
				)}
				{g && !g.demo && (
					<div className="foot-actions">
						{g.reply && screen !== "plan" && (
							<button type="button" className="text" onClick={() => go("plan")}>
								View saved plan
							</button>
						)}
						<button
							type="button"
							className="destructive"
							onClick={() => {
								if (
									confirm(
										g.owner
											? "Delete this plan and all replies for everyone?"
											: "Leave this plan and delete your reply?",
									)
								)
									act("leave");
							}}
						>
							{g.owner ? "Delete group" : "Leave & delete my reply"}
						</button>
					</div>
				)}
				{screen === "split" &&
					(venues.length ? (
						<Split
							venues={venues}
							initial={initial}
							order={initial ? listedOrder(initial) : undefined}
							copy={copy}
						/>
					) : (
						<p role="status">Loading menu prices…</p>
					))}
				{screen === "venues" && (
					<section className="stack">
						<div>
							<small>Independent catalogue</small>
							<h1>Karachi venues</h1>
							<p>
								{venues.length} listings. Published prices may exclude taxes and
								fees. Check with the branch before booking.
							</p>
						</div>
						<div className="venue-search">
							<input
								type="search"
								aria-label="Search by venue, area or item"
								placeholder="Search for a place, area or item"
								value={search}
								onChange={(e) => find(e.target.value)}
							/>
						</div>
						<div className="chips">
							{["All", ...activities].map((a) => (
								<button
									type="button"
									key={a}
									aria-pressed={a === filter}
									onClick={() => select(a)}
								>
									{a}
								</button>
							))}
						</div>
						<p role="status">
							{matches.length
								? matches.length === 1
									? "1 matching place"
									: matches.length + " matching places"
								: "No matches. Try a different area or activity."}
						</p>
						<div className="cards">
							{matches.map((v) => (
								<article key={v.id} className="panel stack place-card">
									<small>
										{v.activity} · {v.area}
									</small>
									<h2>
										{v.name} <MapLink v={v} />
									</h2>

									<div className="price-tag">
										{v.items.length ? (
											<>
												<b>
													{money(
														Math.round(v.items[listedOrder(v)].rupees * 100),
													)}
												</b>{" "}
												listed per person
											</>
										) : (
											"Price not listed"
										)}
									</div>
									<details>
										<summary>Menu & directions</summary>
										<VenueInfo
											v={v}
											initial={listedOrder(v)}
											onOrder={(index) =>
												setOrders({ ...orders, [v.id]: index })
											}
										/>
									</details>
									<div className="chips">
										<button
											className="primary"
											type="button"
											onClick={() => start(v)}
										>
											Plan here
										</button>
										<button
											type="button"
											onClick={() => {
												pick(v);
												go("split");
											}}
										>
											Split bill
										</button>
									</div>
								</article>
							))}
						</div>
					</section>
				)}
				{screen === "privacy" && (
					<section className="panel stack">
						<h1>Privacy & terms</h1>
						<p>
							Your browser cookie identifies your seat. Keep using the same
							browser. Friends see names, counts, group costs and proposed
							stops. Your own answers and share are returned only to your
							browser. Changes in small groups can still suggest who made a
							choice.
						</p>
						<p>
							We store group replies for up to 65 days and simulated groups for
							two hours. Expired records are inaccessible and removed on
							subsequent use. Leave to delete your reply. The organizer can
							delete the whole plan.
						</p>
						<p>
							Never enter account or card numbers. We don’t book venues, process
							payments or guarantee a discount. Confirm rates, opening hours,
							dietary needs and travel directly. Opening directions sends the
							branch destination to Google Maps. WhatsApp receives only what you
							choose to share.
						</p>
						<button type="button" onClick={home}>
							Back home
						</button>
					</section>
				)}
			</main>
			{!g && (
				<footer>
					<span>SceneOn · Karachi</span>
					<button type="button" className="text" onClick={() => go("privacy")}>
						Privacy & terms
					</button>
				</footer>
			)}
		</>
	);
}
createRoot(document.getElementById("root")!).render(<App />);
