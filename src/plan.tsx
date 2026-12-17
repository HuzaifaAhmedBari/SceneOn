import { useState } from "react";
import {
	BadgePercent,
	Check,
	MapPinned,
	CalendarPlus,
	MessageCircle,
	Copy,
	Share2,
	Utensils,
	Gamepad2,
	MapPin,
	Users,
	LockKeyhole,
	Clock3,
} from "lucide-react";
import { dateText, human, money, type State, type SafePlan } from "./types.ts";
import type { Venue } from "../core/types.ts";
import { MenuChooser } from "./prices.tsx";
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
			{v.url && (
				<p>
					{v.hours
						? v.hours[0] === 0 && v.hours[1] === 1440
							? "Open 24 hours"
							: "Planning window · " +
								human(v.hours[0]) +
								" – " +
								human(v.hours[1] + (v.hours[1] < v.hours[0] ? 1440 : 0))
						: "Confirm the hours directly"}{" "}
					· {v.minutes} min planned
				</p>
			)}
			<p>{v.notes}</p>
			{v.url && (
				<>
					<p>
						Source checked {v.checkedAt.slice(0, 10)} ·{" "}
						{v.chargesIncluded ? "Charges included" : "Cost incomplete"}
					</p>
					<div className="chips">
						<a href={v.url} target="_blank" rel="noreferrer">
							Source
						</a>
						<a href={route(v)} rel="noreferrer" target="_blank">
							<MapPin />
							Directions
						</a>
					</div>
				</>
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
function MapView({ p, example }: { p: SafePlan; example: boolean }) {
	const [idx, set] = useState(0),
		v = p.stops[idx]?.venue || p.stops[0].venue;
	return (
		<div className="map">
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
			{example ? (
				<svg
					viewBox="0 0 400 145"
					role="img"
					aria-label="Illustrative connection from Clifton to DHA, not to scale"
				>
					<rect width="400" height="145" rx="16" fill="#ffebe3" />
					<path d="M0 83Q115 110 95 145H0" fill="#d4f376" />
					<path
						d="M30 0L340 145M130 0L370 110M260 0L220 145M30 110L218 0M120 145L400 15M280 145L400 90"
						stroke="white"
						strokeWidth="14"
					/>
					{p.stops.length > 1 && (
						<path
							d="M85 50Q170 10 180 75T315 95"
							stroke="#261832"
							strokeWidth="4"
							strokeDasharray="7 5"
							fill="none"
						/>
					)}
					{p.stops.map((s, i) => (
						<g
							key={s.venue.id}
							transform={i ? "translate(315 95)" : "translate(85 50)"}
						>
							<circle r="19" fill={idx === i ? "#c63b18" : "#261832"} />
							<text y="6" textAnchor="middle" fontSize="18" fill="white">
								{i + 1}
							</text>
						</g>
					))}
				</svg>
			) : (
				<a
					href={
						route(v) +
						(idx > 0 && p.stops[idx - 1]
							? "&origin=" + encodeURIComponent(p.stops[idx - 1].venue.address)
							: "")
					}
					target="_blank"
					rel="noreferrer"
				>
					<MapPinned /> Open {v.name} in Google Maps
				</a>
			)}
			<p>
				{v.address} ·{" "}
				{example
					? "Illustration only, not to scale"
					: "Check traffic before leaving"}
			</p>
		</div>
	);
}
type Act = (a: string, v?: unknown) => Promise<void>;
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
			quoteHours: stop.hoursKnown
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
						<input name="opens" type="time" required />
					</label>
					<label>
						Closes
						<input name="closes" type="time" required />
					</label>
				</div>
			)}
			<label className="check">
				<input type="checkbox" required /> I confirmed this with {venue.name}{" "}
				for {g.setup.dates.length === 1 ? "our date" : "all proposed dates"}.
			</label>
			<p>
				Everyone will see this quote. The plan will update and need fresh
				approval.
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
	const listing = (v: Venue) =>
		v.items[v.id === g.setup.branchId ? (g.setup.itemIndex ?? 0) : 0];
	const summary =
		(g.demo ? "Simulated group and example offer · " : "") +
		"SceneOn · " +
		(locked ? "Agreed" : "Proposed") +
		" · " +
		dateText(p.date) +
		" PKT\n" +
		p.stops
			.map(
				(s) =>
					s.venue.name +
					" · " +
					human(s.start) +
					"–" +
					human(s.end) +
					" · " +
					s.count +
					" going" +
					(g.demo ? "" : "\n" + s.venue.address),
			)
			.join("\n") +
		"\nGroup estimate · " +
		money(p.total) +
		" · Booking unconfirmed";
	const toggle = (activity: string) => {
		const { id, ...safe } = reply;
		act("save", {
			...safe,
			interests: {
				...safe.interests,
				[activity]:
					reply.interests[activity as keyof typeof reply.interests] === "skip"
						? "yes"
						: "skip",
			},
		});
	};
	return (
		<div className="plan-layout">
			<div className="stack">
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
									const item = listing(s.venue);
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
										? "Confirm the missing prices below."
										: "Ask the host for an all-in quote."}
								</p>
							</div>
						)}
						{mine && mine.total != null && (
							<div>
								{p.stops
									.map((s, i) =>
										s.going
											? s.venue.activity + " " + money(mine.byStop[i])
											: "",
									)
									.filter(Boolean)
									.join(" + ")}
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
					<div className="line">
						<div className="row">
							<strong>
								<Users /> Group estimate
							</strong>
							<b>{money(p.total)}</b>
						</div>
						<p>{p.why}</p>
					</div>
					{p.potential && (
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
								Checked {p.potential.checked} · listed through{" "}
								{p.potential.through}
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
					{g.demo && (
						<button
							type="button"
							className="switch"
							role="switch"
							aria-checked={g.offer}
							data-testid="offer"
							onClick={() => act("offer", !g.offer)}
						>
							<span>
								<BadgePercent /> 30% off · Rs 2,500 cap
							</span>
							<i />
						</button>
					)}
					{g.setup.optional.map((a) => (
						<button
							type="button"
							key={a}
							className="switch"
							data-testid={a.toLowerCase()}
							role="switch"
							aria-checked={reply.interests[a] !== "skip"}
							onClick={() => toggle(a)}
						>
							<span>
								<Gamepad2 /> Join {a.toLowerCase()}
							</span>
							<i />
						</button>
					))}
					<details>
						<summary>Bill breakdown</summary>
						{p.stops.map((s) => (
							<div className="line" key={s.venue.id}>
								<b>{s.venue.name}</b>
								<p>
									{s.item} × {s.count} · {money(s.full)}
								</p>
								{s.saved > 0 && (
									<p>
										30% of {money(s.full)} is {money(Math.round(s.full! * 0.3))}
										. The per-bill cap limits savings to {money(s.saved)}. Due{" "}
										{money(s.total)}.
									</p>
								)}
								<p>
									{s.source === "group"
										? "All-in quote from your organizer"
										: s.source === "example"
											? "Example · taxes and fees included"
											: s.venue.notes}
								</p>
							</div>
						))}
						<p>
							Group at full price · {money(p.full)}.{" "}
							{p.saved
								? "Conditional group saving · " + money(p.saved) + "."
								: "No eligible offer."}{" "}
							Travel and tips excluded.
						</p>
					</details>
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
						<p>Changes need fresh approval. Recheck any offer.</p>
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
					{!p.complete && !g.demo && (
						<details open={g.owner}>
							<summary>Confirm costs with the venue</summary>
							{p.stops
								.filter((s) => s.total === null)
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
										p.date +
										" at " +
										human(s.start) +
										"? What is the final per-person price for " +
										(listing(v)?.name || v.activity) +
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
							{w}
						</p>
					))}
					{g.conflict && (
						<p>
							Your private conflict is recorded. Edit your reply to clear it.
						</p>
					)}
					{mine?.over && (
						<label className="check">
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
							<button
								type="button"
								className="primary wide"
								data-testid="approve"
								disabled={
									g.approved ||
									!mine ||
									!p.lockable ||
									g.conflict ||
									(mine.over && !over) ||
									(!!mine.advance && !payer) ||
									(mine.tentative && !tentative)
								}
								onClick={() => act("approve", { over, payer, tentative })}
							>
								{g.approved ? "Approved" : "Approve my plan"}
							</button>
							<p>
								{g.confirmed} of {g.required} approved ·{" "}
								{g.setup.expected - g.names.length}{" "}
								{g.setup.expected - g.names.length === 1 ? "reply" : "replies"}{" "}
								pending
							</p>
						</>
					)}
					{tools}
					{!locked && (
						<button
							type="button"
							className="text"
							onClick={() => act("conflict")}
						>
							<LockKeyhole /> Flag a conflict privately
						</button>
					)}
				</section>
			</div>
			<div className="stack">
				<section className="panel stack">
					<div className="row">
						<h2>The evening</h2>
						<small>PKT</small>
					</div>
					{p.stops.map((s, i) => (
						<article key={s.venue.id} className="stop">
							{i > 0 && (
								<p className="transit">
									<Clock3 />{" "}
									{s.transfer == null
										? mine?.transfers[i]
											? mine.transfers[i] + " min · your buffer"
											: "Travel time unverified"
										: s.transfer + " min transfer · example"}
								</p>
							)}
							<div className="stop-head">
								<span className="tile">
									{i === 0 ? <Utensils /> : <Gamepad2 />}
								</span>
								<div>
									<strong>
										{i + 1}. {s.venue.name}
									</strong>
									<p>
										{human(s.start)} – {human(s.end)} · {s.venue.area}
									</p>
								</div>
							</div>
							<div className="row">
								<b>
									{s.venue.activity} · {s.count}/{g.setup.expected}
								</b>
								<strong>{s.going ? money(mine?.byStop[i]) : "Skipping"}</strong>
							</div>
							<p>
								{s.approved} approved ·{" "}
								{s.hoursKnown
									? "Within listed or supplied hours"
									: "Check hours"}
							</p>
							{s.source === "unknown" && listing(s.venue) && (
								<p>
									{listing(s.venue).name} ·{" "}
									{money(Math.round(listing(s.venue).rupees * 100))} before
									unconfirmed charges
								</p>
							)}
							<details>
								<summary>Venue & pricing</summary>
								<VenueInfo
									v={s.venue}
									initial={
										s.venue.id === g.setup.branchId ? g.setup.itemIndex : 0
									}
									count={s.count}
								/>
							</details>
						</article>
					))}
					<details>
						<summary data-testid="why">Why this plan?</summary>
						<p>
							{p.why} We prioritize shared time, then compare cost, interests,
							travel and venue details.{" "}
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
						<MapView p={p} example={g.demo} />
					</details>
					<p>Booking unconfirmed · Check with each venue.</p>
				</section>
				{g.plans.length > 1 && (
					<details className="panel">
						<summary>Other options</summary>
						{g.plans.map((q, i) =>
							i === g.chosen ? null : (
								<div
									className="line"
									key={q.date + q.stops.map((s) => s.venue.id + s.start).join()}
								>
									<strong>
										{dateText(q.date)} · {human(q.stops[0].start)}
									</strong>
									<p>
										{q.why} Your estimate · {money(q.mine?.total)}
									</p>
									{g.owner && (
										<button type="button" onClick={() => act("choose", i)}>
											Choose this option
										</button>
									)}
								</div>
							),
						)}
					</details>
				)}
				<section className="panel stack">
					<h2>{locked ? "Ready to go" : "Share the proposal"}</h2>
					<div className="chips">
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
						<button type="button" onClick={() => calendar(p, g)}>
							<CalendarPlus />
							My calendar
						</button>
					)}
				</section>
			</div>
		</div>
	);
}
