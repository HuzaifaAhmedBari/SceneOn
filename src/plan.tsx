import { MapLink } from "./controls.tsx";
import { useEffect, useRef, useState } from "react";
import {
	BadgePercent,
	IceCreamBowl,
	Coffee,
	Ticket,
	Check,
	MapPinned,
	CalendarPlus,
	MessageCircle,
	Copy,
	Share2,
	Utensils,
	Gamepad2,
	MapPin,
	CircleMinus,
	TriangleAlert,
	Clock3,
} from "lucide-react";
import { dateText, human, money, type State, type SafePlan } from "./types.ts";
import type { Venue } from "../core/types.ts";
import { defaultItemIndex } from "../core/venues.ts";
import { BankListings, MenuChooser, eligibleOffers } from "./prices.tsx";
import { planShareText } from "./share.ts";
function DeclineDialog({
	onClose,
	onConfirm,
}: {
	onClose: () => void;
	onConfirm: () => void;
}) {
	const ref = useRef<HTMLDialogElement>(null);
	useEffect(() => {
		const dialog = ref.current;
		dialog?.showModal();
		return () => {
			if (dialog?.open) dialog.close();
		};
	}, []);
	function finish(remove: boolean) {
		ref.current?.close();
		onClose();
		if (remove) onConfirm();
	}
	return (
		<dialog
			ref={ref}
			className="decision-dialog"
			aria-labelledby="decline-title"
			aria-describedby="decline-description"
			onCancel={(event) => {
				event.preventDefault();
				finish(false);
			}}
		>
			<div className="dialog-icon">
				<CircleMinus />
			</div>
			<h2 id="decline-title">Sit this one out?</h2>
			<p id="decline-description">
				We’ll recalculate the group bill without you. You can still view the
				plan and rejoin later.
			</p>
			<div className="dialog-actions">
				<button type="button" onClick={() => finish(false)}>
					Keep me in
				</button>
				<button type="button" className="opt-out" onClick={() => finish(true)}>
					Count me out
				</button>
			</div>
		</dialog>
	);
}
function ActivityIcon({ activity }: { activity: Venue["activity"] }) {
	const Icon = {
		Dinner: Utensils,
		Gaming: Gamepad2,
		Dessert: IceCreamBowl,
		Coffee,
		Activity: Ticket,
	}[activity];
	return <Icon />;
}
export const route = (v: Venue) =>
	"https://www.google.com/maps/dir/?api=1&destination=" +
	encodeURIComponent(v.name + ", " + v.address);
export const wa = (text: string) =>
	"https://wa.me/?text=" + encodeURIComponent(text);
export function VenueInfo({
	v,
	initial = 0,
	count = 1,
	onOrder,
}: {
	v: Venue;
	initial?: number;
	count?: number;
	onOrder?: (i: number) => void;
}) {
	return (
		<div className="info">
			{v.url ? (
				<MenuChooser
					key={v.id + initial}
					v={v}
					initial={initial}
					count={count}
					onOrder={onOrder}
				/>
			) : (
				<p>
					{v.items[0].name} · {money(v.items[0].rupees * 100)}
				</p>
			)}
			{v.locationUrl && (
				<a href={v.locationUrl} rel="noreferrer" target="_blank">
					Branch details
				</a>
			)}
			<p>{v.address}</p>
			{"contact" in v && typeof v.contact === "string" && (
				<p>
					Contact ·{" "}
					{/^[+\d ()-]+$/.test(v.contact) ? (
						<a href={"tel:" + v.contact.replace(/[^+\d]/g, "")}>{v.contact}</a>
					) : (
						v.contact
					)}
				</p>
			)}
			{v.url && (
				<a href={route(v)} rel="noreferrer" target="_blank">
					<MapPin />
					Directions
				</a>
			)}
		</div>
	);
}
function calendar(p: SafePlan, g: State) {
	const clean = (s: string) =>
		s.replace(/([,;\\])/g, "\\$1").replace(/\r?\n/g, "\\n");
	const utc = (t: number) =>
		new Date(Date.parse(p.date) + (t - 300) * 60000)
			.toISOString()
			.replace(/[-:]/g, "")
			.split(".")[0] + "Z";
	const events = p.stops.flatMap((s, i) =>
		s.going
			? [
					"BEGIN:VEVENT",
					"UID:" + g.id + "-" + s.venue.activity + "@sceneon",
					"SEQUENCE:" + g.version,
					"DTSTAMP:" +
						new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
						"Z",
					"DTSTART:" + utc(s.start),
					"DTEND:" + utc(s.end),
					"SUMMARY:" +
						clean(
							(g.demo ? "Example · " : "") +
								s.venue.activity +
								" at " +
								s.venue.name,
						),
					"LOCATION:" + clean(s.venue.address),
					"DESCRIPTION:" +
						clean("Booking unconfirmed. " + money(p.mine?.byStop[i])),
					"END:VEVENT",
				]
			: [],
	);
	const link = document.createElement("a");
	link.href = URL.createObjectURL(
		new Blob(
			[
				[
					"BEGIN:VCALENDAR",
					"VERSION:2.0",
					"PRODID:-//SceneOn//Karachi//EN",
					...events,
					"END:VCALENDAR",
					"",
				].join("\r\n"),
			],
			{ type: "text/calendar" },
		),
	);
	link.download = "SceneOn.ics";
	link.click();
	setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
function MapView({ p }: { p: SafePlan }) {
	const [idx, set] = useState(0),
		v = p.stops[idx]?.venue || p.stops[0].venue;
	const locations = p.stops.map(
		({ venue }) => venue.name + ", " + venue.address,
	);
	const directions = new URL(route(p.stops[p.stops.length - 1].venue));
	if (locations.length > 1) {
		directions.searchParams.set("origin", locations[0]);
		directions.searchParams.set("travelmode", "driving");
		if (locations.length > 2)
			directions.searchParams.set(
				"waypoints",
				locations.slice(1, -1).join("|"),
			);
	}
	return (
		<div className="map stack">
			<a
				className="button primary wide"
				href={directions.href}
				target="_blank"
				rel="noreferrer"
			>
				<MapPinned /> Open {locations.length > 1 ? "full route" : v.name} in
				Google Maps
			</a>
			<div className="chips">
				{p.stops.map((s, i) => (
					<button
						type="button"
						key={s.venue.id}
						aria-pressed={idx === i}
						onClick={() => set(i)}
					>
						{i + 1}. {s.venue.name}
					</button>
				))}
			</div>
			<p>{v.address} · Check traffic before leaving</p>
		</div>
	);
}
type Act = (a: string, v?: unknown) => Promise<void>;
function ChangeStop({
	stop,
	currentIndex,
	hasPrevious,
	hasNext,
	act,
}: {
	stop: SafePlan["stops"][number];
	currentIndex: number;
	hasPrevious: boolean;
	hasNext: boolean;
	act: Act;
}) {
	const [selected, select] = useState("");
	const [item, setItem] = useState(0);
	const options = stop.alternatives ?? [];
	const current = {
		id: stop.venue.id,
		name: stop.venue.name + " · current",
		area: stop.venue.area,
		items: stop.venue.items.map((i) => ({
			name: i.name,
			price: Math.round(i.rupees * 100),
		})),
		from: stop.transfer,
		to: null,
		near: 0,
	};
	const choice =
		selected === current.id ? current : options.find((v) => v.id === selected);
	return (
		<details className="change-stop">
			<summary>Change this stop</summary>
			<p>
				Choose a venue and menu item. Travel times are estimates from the
				surrounding stops.
			</p>
			<label>
				Nearby venue
				<select
					value={selected}
					onChange={(e) => {
						const id = e.target.value;
						const option = options.find((v) => v.id === id);
						select(id);
						setItem(option?.itemIndex ?? currentIndex);
					}}
				>
					<option value="">Choose an alternative</option>
					<option value={current.id}>{current.name}</option>
					{options.map((v) => (
						<option key={v.id} value={v.id}>
							{v.name} · {v.area} · Est. {money(v.price)}/person · ~
							{v.near ?? "?"} min from current
						</option>
					))}
				</select>
			</label>
			{choice && (
				<div className="stack">
					{selected !== current.id && (
						<p>
							From current venue about {choice.near ?? "unknown"} min
							{hasPrevious && (
								<> · previous stop {choice.from ?? "unknown"} min</>
							)}
							{hasNext && <> · next stop {choice.to ?? "unknown"} min</>}
						</p>
					)}
					<label>
						Menu and price per person
						<select
							value={item}
							onChange={(e) => setItem(Number(e.target.value))}
						>
							{choice.items.map((i, j) => (
								<option key={i.name} value={j}>
									{i.name} · {money(i.price)}
								</option>
							))}
						</select>
					</label>
					<BankListings branch={choice.id} />
					<p>
						Changing this stop updates the itinerary and recalculates everyone’s
						share. Extra charges may apply.
					</p>
					<button
						type="button"
						className="primary"
						disabled={!choice.items.length}
						onClick={() =>
							act("stop", {
								activity: stop.venue.activity,
								venueId: selected,
								itemIndex: item,
							})
						}
					>
						Apply stop change
					</button>
				</div>
			)}
		</details>
	);
}
function QuickQuote({
	g,
	stop,
	act,
}: {
	g: State;
	stop: SafePlan["stops"][number];
	act: Act;
}) {
	const { venue } = stop;
	const anchor = venue.activity === g.setup.anchor;
	const submit = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const fields = new FormData(e.currentTarget);
		const minutes = (field: string) => {
			const [h, m] = String(fields.get(field)).split(":").map(Number);
			return h * 60 + m;
		};
		const quote = {
			branchId: venue.id,
			quoteRupees: Number(fields.get("price")),
			quoteHours:
				stop.hoursKnown || !fields.get("opens") || !fields.get("closes")
					? anchor
						? g.setup.quoteHours
						: undefined
					: [minutes("opens"), minutes("closes") || 1440],
		};
		act(
			"setup",
			anchor
				? { ...g.setup, ...quote }
				: {
						...g.setup,
						additionalQuotes: [...(g.setup.additionalQuotes ?? []), quote],
					},
		);
	};
	return (
		<form
			className="stack line"
			onSubmit={submit}
			data-testid={`quote-${venue.activity}`}
		>
			<label>
				All-in price per person (Rs)
				<input
					name="price"
					type="number"
					inputMode="decimal"
					step="0.01"
					min="1"
					max="100000"
					required
					placeholder="Include tax and service"
				/>
			</label>
			{!stop.hoursKnown && (
				<div className="grid">
					<label>
						Opens
						<input name="opens" type="time" />
					</label>
					<label>
						Closes
						<input name="closes" type="time" />
					</label>
				</div>
			)}
			<label className="check">
				<input type="checkbox" required /> I confirmed this with {venue.name}{" "}
				for {g.setup.dates.length === 1 ? "our date" : "all proposed dates"}.
			</label>
			<p>
				Everyone will see this quote. We’ll use it to recalculate the group
				bill.
			</p>
			<button type="submit" className="primary">
				Apply {venue.activity.toLowerCase()} quote
			</button>
		</form>
	);
}
export function PlanView({
	g,
	act,
	copy,
	edit,
	correct,
}: {
	g: State;
	act: Act;
	copy: (s: string) => void;
	edit: () => void;
	correct: () => void;
}) {
	const [tab, selectTab] = useState("Bill");
	const [declineOpen, setDeclineOpen] = useState(false);
	const [over, accept] = useState(false),
		[payer, pay] = useState(false),
		[tentative, confirm] = useState(false);
	const p = g.plans[g.chosen],
		reply = g.reply!;
	const tools = (
		<div className="chips">
			<button type="button" onClick={edit}>
				Edit my reply
			</button>
			{g.owner && !g.demo && (
				<button type="button" onClick={correct}>
					Update quote or hours
				</button>
			)}
		</div>
	);
	if (g.declined && !p)
		return (
			<section className="panel stack">
				<h1>You’re sitting this one out</h1>
				<p>Your attendance and budget are excluded from the current plan.</p>
				<button type="button" className="primary" onClick={() => act("rejoin")}>
					Rejoin plan
				</button>
				{tools}
			</section>
		);
	if (!p)
		return (
			<section className="panel stack">
				<h1>
					{reply.windows.length
						? "No matching time yet"
						: "Thanks for replying"}
				</h1>
				<p>
					{reply.windows.length
						? "Try a wider evening, a different branch or a shorter outing. Your limits stay in place."
						: "You’re marked unavailable. You can still change your mind."}
				</p>
				{tools}
			</section>
		);
	const mine = p.mine,
		locked = g.lockedVersion === g.version;
	const listedIndex = (stop: SafePlan["stops"][number]) => {
		const v = stop.venue;
		const index = v.items.findIndex((i) => i.name === stop.item);
		if (index >= 0) return index;
		if (v.id === g.setup.branchId && g.setup.itemIndex !== undefined)
			return g.setup.itemIndex;
		return v.items.length ? defaultItemIndex(v.items) : 0;
	};
	const demoOffer =
		g.demo &&
		eligibleOffers.find(
			(o) =>
				o.id === "bahl-kababjees-signature" &&
				o.through >= p.date &&
				o.branches.includes(p.stops[0].venue.id),
		);
	const summary = planShareText(p, locked, g.demo);
	const toggle = (activity: string) => {
		const { id, ...safe } = reply;
		act("save", {
			...safe,
			interests: {
				...safe.interests,
				[activity]:
					(reply.interests[activity as keyof typeof reply.interests] ??
						"skip") === "skip"
						? "yes"
						: "skip",
			},
		});
	};
	return (
		<div className="plan-tabs">
			{declineOpen && (
				<DeclineDialog
					onClose={() => setDeclineOpen(false)}
					onConfirm={() => act("decline")}
				/>
			)}
			<section className="tab-row" aria-label="Plan sections">
				{["Bill", "Itinerary", "Share"].map((t) => (
					<button
						type="button"
						key={t}
						aria-pressed={tab === t}
						onClick={() => selectTab(t)}
					>
						{t}
					</button>
				))}
			</section>
			<div className="stack" hidden={tab !== "Bill"}>
				<section className="panel bill stack">
					<div className="row">
						<small>
							{locked
								? "Agreed plan"
								: g.chosen
									? "Group choice"
									: "Recommended"}
						</small>
						<b>{dateText(p.date)}</b>
					</div>
					<div aria-live="polite">
						<strong>
							{mine ? "Your estimated total" : "You’re sitting this one out"}
						</strong>
						{mine && (
							<h1
								data-testid="total"
								className={mine.total == null ? "unknown" : ""}
							>
								{money(mine.total)}
							</h1>
						)}
						{mine && mine.total == null && (
							<div data-testid="partial-price">
								{p.stops.map((s, i) => {
									if (!s.going) return null;
									const price = mine.byStop[i];
									const item = s.venue.items[listedIndex(s)];
									return (
										<p key={s.venue.id}>
											{s.venue.activity} ·{" "}
											{price != null
												? money(price) +
													(s.source === "group" ? " all-in quote" : "")
												: item
													? money(Math.round(item.rupees * 100)) +
														" listed, charges unconfirmed"
													: "Price needed"}
										</p>
									);
								})}
								<p>
									{g.owner
										? "Add a price below if you have one."
										: "The host can add a quote later."}
								</p>
							</div>
						)}
						{mine &&
							mine.full != null &&
							mine.total != null &&
							mine.full > mine.total && (
								<p className="saving">
									You save {money(mine.full - mine.total)} · Full price{" "}
									{money(mine.full)}
								</p>
							)}
					</div>
					<section className="bill-grid" aria-label="Bill breakdown">
						<b>Activity</b>
						<b>Group</b>
						<b>You</b>
						{p.stops.map((s, i) => (
							<div className="bill-row" key={s.venue.id}>
								<span>
									{s.venue.activity}
									<small>{s.count} joining</small>
									{i > 0 && s.transfer !== null && (
										<small>
											{s.transfer === 0
												? "Same venue"
												: "~" + s.transfer + " min drive"}
										</small>
									)}
								</span>
								<span>{money(s.total)}</span>
								<span>{s.going ? money(mine?.byStop[i]) : "Skipped"}</span>
							</div>
						))}
						<div className="bill-row totals">
							<strong>Total</strong>
							<strong>{money(p.total)}</strong>
							<strong>{mine ? money(mine.total) : "—"}</strong>
						</div>
					</section>
					<p>
						Estimates use listed prices or your group’s quotes. Extra charges
						may apply.
					</p>
					{g.declined ? (
						<div className="opt-out-note">
							<p>Your costs are excluded. You can still view this plan.</p>
							<button
								type="button"
								className="secondary"
								onClick={() => act("rejoin")}
							>
								Rejoin plan
							</button>
						</div>
					) : (
						mine && (
							<button
								type="button"
								className="opt-out"
								data-testid="decline"
								onClick={() => setDeclineOpen(true)}
							>
								<CircleMinus /> Count me out of this plan
							</button>
						)
					)}
					{p.saved > 0 && (
						<p className="saving">
							Group saves {money(p.saved)} · card estimate
						</p>
					)}
					{!p.saved && p.potential && (
						<details open>
							<summary>Potential savings · private</summary>
							<b>
								{p.potential.bank} · {p.potential.product}
							</b>
							<p>
								{p.potential.percent}% off eligible spend, capped at{" "}
								{money(p.potential.cap)}. Excluded from all totals.
							</p>
							{p.potential.advance != null && (
								<p>
									If every rupee qualified, the saving could be up to{" "}
									{money(p.potential.ceiling)}. Be ready to advance{" "}
									{money(p.potential.advance)} at full price.
								</p>
							)}
							<p>
								{p.potential.scope}. {p.potential.issues}
							</p>
							<p>
								Checked {dateText(p.potential.checked)} · listed through{" "}
								{dateText(p.potential.through)}
							</p>
							<a target="_blank" rel="noreferrer" href={p.potential.source}>
								Issuer
							</a>{" "}
							·{" "}
							<a target="_blank" rel="noreferrer" href={p.potential.merchant}>
								Merchant sheet
							</a>
						</details>
					)}
					{demoOffer && (
						<>
							{" "}
							<p>
								Try a Visa Signature Debit discount on dinner. This example
								assumes the branch accepts the card for the entire order.
							</p>
							<button
								type="button"
								className="switch"
								role="switch"
								aria-checked={g.offer}
								data-testid="offer"
								onClick={() => act("offer", !g.offer)}
							>
								<span>
									<BadgePercent /> {demoOffer.bank} ·{" "}
									{Number(demoOffer.issuerBps) / 100}% up to{" "}
									{money(demoOffer.issuerCapPaisa)}
								</span>
								<i />
							</button>
						</>
					)}
					{!g.declined &&
						g.setup.optional.map((a) => {
							const stop = p.stops.find((s) => s.venue.activity === a);
							const interested = (reply.interests[a] ?? "skip") !== "skip";
							const excluded = !!stop && !stop.going && interested;
							return (
								<button
									type="button"
									key={a}
									className="switch"
									data-testid={a.toLowerCase()}
									role="switch"
									aria-checked={stop ? stop.going : interested}
									disabled={excluded}
									onClick={() => toggle(a)}
								>
									<span>
										<ActivityIcon activity={a} />{" "}
										{excluded
											? a + " · Not included"
											: (stop ? "Join " : "Interested in ") + a.toLowerCase()}
									</span>
									<i />
								</button>
							);
						})}
				</section>
				{g.demo && p.exampleSplit && (
					<section
						className="panel stack example-shares"
						data-testid="example-split"
					>
						<div className="row">
							<h2>Who pays what?</h2>
							<small>Example</small>
						</div>
						<div>
							{p.exampleSplit.map((row) => (
								<div key={row.name} className="share-row">
									<div>
										<b>{row.name}</b>
										<p>{row.stops.join(" + ")}</p>
									</div>
									<strong>{money(row.total)}</strong>
								</div>
							))}
						</div>
						<div className="row line">
							<b>All shares</b>
							<strong>{money(p.total)}</strong>
						</div>
						<p>
							Real groups see only their own share. Private budgets stay hidden.
						</p>
					</section>
				)}
				{g.locked && !locked && (
					<details className="panel" open>
						<summary>Previous agreement · revision {g.lockedVersion}</summary>
						{mine?.total != null && g.locked.mine?.total != null && (
							<strong>
								{mine.total === g.locked.mine.total
									? "Your amount is unchanged"
									: "Your share " +
										(mine.total > g.locked.mine.total
											? "increases by "
											: "decreases by ") +
										money(Math.abs(mine.total - g.locked.mine.total))}
							</strong>
						)}
						<p>Check that any card offers still apply to the updated plan.</p>
						<p>
							{g.locked.why} {money(g.locked.mine?.total)}
						</p>
						{g.locked.stops.map((s) => (
							<p key={s.venue.id}>
								{s.venue.name} · {human(s.start)}
							</p>
						))}
					</details>
				)}
				<section className="panel stack">
					{!g.demo && (
						<details>
							<summary>Update estimates · optional</summary>
							{p.stops
								.filter((s) => s.source !== "group")
								.map((s) => {
									const v = s.venue;
									const question =
										"Hi, can you confirm space at " +
										v.name +
										" for " +
										(g.names.length < g.setup.expected
											? "up to " + g.setup.expected + " people"
											: s.count + (s.count === 1 ? " person" : " people")) +
										" on " +
										dateText(p.date) +
										" at " +
										human(s.start) +
										"? What is the final per-person price for " +
										(v.items[listedIndex(s)]?.name || v.activity) +
										" including tax, service and all required charges? Please confirm hours and any card restrictions.";
									return (
										<div key={v.id} className="stack line">
											<strong>
												{v.activity} · {v.name}
											</strong>
											<p>{question}</p>
											<button type="button" onClick={() => copy(question)}>
												Copy question
											</button>
											{"contact" in v && typeof v.contact === "string" && (
												<strong>Contact · {v.contact}</strong>
											)}
											{g.owner && <QuickQuote g={g} stop={s} act={act} />}
										</div>
									);
								})}
						</details>
					)}
					{p.warnings.map((w) => (
						<p className="warning" key={w}>
							<TriangleAlert /> {w}
						</p>
					))}
					{mine?.over && (
						<label className="check warning">
							<input
								type="checkbox"
								checked={over}
								onChange={(e) => accept(e.target.checked)}
							/>
							I accept going over my preferred spend of{" "}
							{money(reply.budget * 100)}.
						</label>
					)}
					{mine?.tentative && (
						<label className="check">
							<input
								type="checkbox"
								checked={tentative}
								onChange={(e) => confirm(e.target.checked)}
							/>
							Count me in for my tentative stops.
						</label>
					)}
					{mine?.advance && (
						<label className="check">
							<input
								type="checkbox"
								checked={payer}
								onChange={(e) => pay(e.target.checked)}
							/>
							I can advance {money(mine.advance)} for this bill.
						</label>
					)}
					{locked ? (
						<strong>
							<Check /> Everyone included has approved
						</strong>
					) : (
						<>
							{mine &&
								!g.approved &&
								(mine.over || mine.tentative || !!mine.advance) && (
									<button
										type="button"
										className="primary wide"
										data-testid="approve"
										disabled={
											g.approved ||
											!mine ||
											!p.lockable ||
											(mine.over && !over) ||
											(!!mine.advance && !payer) ||
											(mine.tentative && !tentative)
										}
										onClick={() => act("approve", { over, payer, tentative })}
									>
										Confirm details
									</button>
								)}
							{g.approved && (
								<strong>
									<Check />{" "}
									{mine?.over || mine?.tentative || mine?.advance
										? "You approved this plan"
										: "Approved by default"}
								</strong>
							)}
							<p>
								{g.confirmed} of {g.required} approved ·{" "}
								{g.setup.expected - g.names.length}{" "}
								{g.setup.expected - g.names.length === 1 ? "reply" : "replies"}{" "}
								pending
							</p>
						</>
					)}
					{tools}
				</section>
			</div>
			<div className="stack" hidden={tab !== "Itinerary"}>
				<section className="panel stack">
					<div className="row">
						<h2>Itinerary</h2>
						<small>PKT</small>
					</div>
					{p.warnings
						.filter((w) => w.includes(" left out · "))
						.map((w) => (
							<p key={w} className="warning">
								{w}
							</p>
						))}
					{p.stops.map((s, i) => {
						const index = listedIndex(s);
						const listing = s.venue.items[index];
						return (
							<article key={s.venue.id} className="stop">
								{i > 0 && (
									<p className="transit">
										<Clock3 />{" "}
										{s.transfer === 0
											? "Same venue"
											: s.transfer == null
												? "Allow 30 min · route unknown"
												: "About " + s.transfer + " min drive"}
										{s.transfer !== 0 && (
											<a
												target="_blank"
												rel="noreferrer"
												href={
													route(s.venue) +
													"&travelmode=driving&origin=" +
													encodeURIComponent(
														p.stops[i - 1].venue.name +
															", " +
															p.stops[i - 1].venue.address,
													)
												}
											>
												Check traffic
											</a>
										)}
									</p>
								)}
								<div className="stop-head">
									<span className="tile">
										<ActivityIcon activity={s.venue.activity} />
									</span>
									<div>
										<strong>
											{i + 1}. {s.venue.name}
										</strong>{" "}
										<MapLink v={s.venue} />
										<p>
											{human(s.start)} – {human(s.end)} · {s.venue.area}
										</p>
									</div>
								</div>
								<div className="row">
									<b>
										{s.venue.activity} · {s.count}/{g.planningCount}
									</b>
									<strong>
										{s.going ? money(mine?.byStop[i]) : "Skipping"}
									</strong>
								</div>
								<p>
									{s.approved} approved ·{" "}
									{s.hoursKnown
										? "Within listed or supplied hours"
										: "Check hours"}
								</p>
								{s.source === "unknown" && listing && (
									<p>
										{listing.name} · {money(Math.round(listing.rupees * 100))}{" "}
										before unconfirmed charges
									</p>
								)}
								<details>
									<summary>Menu & directions</summary>
									<VenueInfo v={s.venue} initial={index} count={s.count} />
								</details>
								{g.owner && (
									<ChangeStop
										key={s.venue.id + g.version}
										stop={s}
										currentIndex={index}
										hasPrevious={i > 0}
										hasNext={i + 1 < p.stops.length}
										act={act}
									/>
								)}
							</article>
						);
					})}
					<details>
						<summary data-testid="why">Why this plan?</summary>
						<p>
							{p.why} We prioritize attendance at the main stop, then fit as
							many chosen activities as possible. We also compare cost,
							interests, travel and venue details. Driving times use approximate
							neighbourhood distances, a road allowance and five minutes for
							parking. Traffic can change them.{" "}
							{p.saved > 0
								? "The dinner discount is limited to " +
									money(p.saved) +
									" for the table."
								: ""}{" "}
							Only people joining a stop share its cost.
						</p>
					</details>
					<details>
						<summary data-testid="route">
							<MapPinned /> View route
						</summary>
						<MapView p={p} />
					</details>
					<p>Booking unconfirmed · Check with each venue.</p>
				</section>
			</div>
			<div hidden={tab !== "Share"}>
				<section className="panel stack">
					<h2>{locked ? "Plan agreed" : "Share the proposal"}</h2>
					<div className="chips share-actions">
						<button
							type="button"
							data-testid="copy-plan"
							onClick={() => copy(summary)}
						>
							<Copy />
							Copy plan
						</button>
						<a
							className="button"
							href={wa(summary)}
							target="_blank"
							rel="noreferrer"
						>
							<MessageCircle />
							WhatsApp
						</a>
						{!!navigator.share && (
							<button
								type="button"
								onClick={() =>
									navigator.share({ text: summary }).catch(() => {})
								}
							>
								<Share2 />
								Share
							</button>
						)}
					</div>
					{mine && (
						<button
							type="button"
							className="calendar-action"
							onClick={() => calendar(p, g)}
						>
							<CalendarPlus />
							My calendar
						</button>
					)}
				</section>
			</div>
		</div>
	);
}
