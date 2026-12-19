import offers from "../data/offers.json";
import { People, Area, DateField, areas } from "./controls.tsx";
import { useState } from "react";
import {
	CalendarDays,
	Check,
	LockKeyhole,
	Users,
	MessagesSquare,
	MapPin,
} from "lucide-react";
import type { Activity, Reply, Venue } from "../core/types.ts";
import { defaultItemIndex, inArea } from "../core/venues.ts";
import { MenuLines, BankListings } from "./prices.tsx";
import {
	activities,
	day,
	clock,
	saturday,
	dateText,
	type Setup,
	type State,
} from "./types.ts";

export const numeric = (s: string) =>
	Number(s.split(":")[0]) * 60 + Number(s.split(":")[1]);
export const format = (x: number) => x.toLocaleString("en-US");
type Act = (action: string, value?: unknown) => Promise<void>;
export function parse(text: string, base: Setup) {
	const s = { ...base };
	const t = text.toLowerCase();
	const phrase = (value: string) =>
		" " +
		value
			.toLowerCase()
			.replace(/[^a-z0-9]+/g, " ")
			.trim() +
		" ";
	const description = phrase(t);
	const places = areas.filter((a) => description.includes(phrase(a)));
	const distinct = places.filter(
		(a) => !places.some((b) => a !== b && phrase(b).includes(phrase(a))),
	);
	if (description.includes(" all karachi ") || distinct.length > 1)
		s.area = undefined;
	else if (distinct.length === 1) s.area = distinct[0];
	const names = [
		"zero",
		"one",
		"two",
		"three",
		"four",
		"five",
		"six",
		"seven",
		"eight",
	];
	const n = t
		.replace(/\b(?:askari\s+4|scheme\s+(?:1|33))\b/g, "")
		.match(
			/\b(2[0-5]|1[0-9]|[1-9]|one|two|three|four|five|six|seven|eight)\b(?!\s*(?:[ap]m|:))/,
		);
	if (n) s.expected = Number(n[1]) || names.indexOf(n[1]);
	const weekday = [
		"sunday",
		"monday",
		"tuesday",
		"wednesday",
		"thursday",
		"friday",
		"saturday",
	].findIndex((d) => t.includes(d));
	if (weekday >= 0)
		s.dates = [day((weekday - new Date(day()).getUTCDay() + 7) % 7 || 7)];
	if (t.includes("tomorrow")) s.dates = [day(1)];
	const found = activities
		.filter((a) => t.includes(a.toLowerCase()))
		.sort((a, b) => t.indexOf(a.toLowerCase()) - t.indexOf(b.toLowerCase()));
	if (found.length) {
		s.anchor = found[0];
		s.optional = found.slice(1, 3);
	}
	const time = t.match(/\b(1[0-2]|[1-9])(?::([0-5]\d))?\s*(am|pm)\b/);
	if (time)
		s.start =
			((Number(time[1]) % 12) + (time[3] === "pm" ? 12 : 0)) * 60 +
			Number(time[2] || 0);
	return {
		...s,
		branchId: undefined,
		itemIndex: undefined,
		quoteRupees: undefined,
		quoteHours: undefined,
	};
}
export function SetupForm({
	act,
	venues,
	existing,
	initial,
	order,
}: {
	act: Act;
	venues: Venue[];
	existing?: Setup;
	initial?: Venue;
	order?: number;
}) {
	const [s, set] = useState<Setup>(
		existing || {
			expected: 5,
			anchor: initial?.activity || "Dinner",
			optional: initial ? [] : ["Gaming"],
			start: initial?.id === "sbp-museum" ? 600 : 1140,
			branchId: initial?.id,
			itemIndex: initial?.items.length ? order : undefined,
			dates: [saturday()],
		},
	);
	const [prompt, type] = useState(""),
		[parsed, show] = useState(false);
	const update = (patch: Partial<Setup>) => set({ ...s, ...patch });
	const branch = venues.find((v) => v.id === s.branchId);
	const listedIndex =
		s.itemIndex ?? (branch?.items.length ? defaultItemIndex(branch.items) : 0);
	const branches = venues.filter(
		(v) => v.activity === s.anchor && inArea(v, s.area),
	);
	const unavailable = !!s.area && venues.length > 0 && !branches.length;
	const lastDate = s.dates[0]
		? new Date(
				Math.min(Date.parse(day(60)), Date.parse(s.dates[0]) + 6 * 86400000),
			)
				.toISOString()
				.slice(0, 10)
		: day(60);
	const quoteFor = (activity: Activity) =>
		s.additionalQuotes?.find(
			(q) => venues.find((v) => v.id === q.branchId)?.activity === activity,
		);
	const addQuote = (
		a: Activity,
		q: NonNullable<Setup["additionalQuotes"]>[number],
	) =>
		update({
			additionalQuotes: [
				...(s.additionalQuotes || []).filter((i) => i !== quoteFor(a)),
				...(q.branchId ? [q] : []),
			],
		});
	const opposite = (a: Activity) =>
		s.optional.includes(a)
			? s.optional.filter((v) => v !== a)
			: [...s.optional, a];
	const clear = {
		branchId: undefined,
		quoteRupees: undefined,
		quoteHours: undefined,
		itemIndex: undefined,
	};
	return (
		<form
			className="panel stack"
			onSubmit={(e) => {
				e.preventDefault();
				if (unavailable) return;
				const additionalQuotes = s.optional.flatMap((a) => quoteFor(a) ?? []);
				act(existing ? "setup" : "create", { ...s, additionalQuotes });
			}}
		>
			<div>
				<small>
					<MapPin /> Karachi, Pakistan
				</small>
				<h1>{existing ? "Confirm the details" : "Make a plan"}</h1>
			</div>
			{!existing && (
				<>
					<details>
						<summary>
							<MessagesSquare /> Describe your plan instead
						</summary>
						<textarea
							aria-label="Describe your plan"
							placeholder="Five friends, Saturday dinner in Clifton, maybe gaming after…"
							value={prompt}
							onChange={(e) => type(e.target.value)}
						/>
						<button
							type="button"
							onClick={() => {
								set(parse(prompt, s));
								show(true);
							}}
						>
							Fill in what matches
						</button>
						{parsed && (
							<p>
								Check each choice below. Unrecognized details keep the defaults.
								For two areas, pick either one or all Karachi.
							</p>
						)}
					</details>
					<div className="row">
						<strong>
							<Users /> Group size, including you
						</strong>
						<People
							value={s.expected}
							change={(expected) => update({ expected })}
						/>
					</div>
					<div className="grid">
						<DateField
							title="First date"
							required
							min={day()}
							max={day(60)}
							value={s.dates[0]}
							onChange={(e) => update({ dates: [e.target.value] })}
						/>
						<DateField
							title="Last date"
							required
							min={s.dates[0]}
							max={lastDate}
							value={s.dates.at(-1)}
							onChange={(e) => {
								const n =
									(Date.parse(e.target.value) - Date.parse(s.dates[0])) /
									86400000;
								if (n >= 0 && n <= 6 && e.target.value <= lastDate)
									update({
										dates: Array.from({ length: n + 1 }, (_, i) =>
											new Date(Date.parse(s.dates[0]) + i * 86400000)
												.toISOString()
												.slice(0, 10),
										),
									});
							}}
						/>
					</div>
					<label>
						Main activity
						<select
							value={s.anchor}
							onChange={(e) =>
								update({
									anchor: e.target.value as Activity,
									optional: s.optional.filter((x) => x !== e.target.value),
									...clear,
								})
							}
						>
							{activities.map((a) => (
								<option key={a}>{a}</option>
							))}
						</select>
					</label>
					<fieldset>
						<legend>Afterwards · choose up to two</legend>
						<div className="chips">
							{activities
								.filter((a) => a !== s.anchor)
								.map((a) => (
									<button
										key={a}
										type="button"
										disabled={
											s.optional.length === 2 && !s.optional.includes(a)
										}
										aria-pressed={s.optional.includes(a)}
										onClick={() =>
											update({
												optional: opposite(a),
											})
										}
									>
										{s.optional.includes(a) && <Check />}
										{a}
									</button>
								))}
						</div>
					</fieldset>
				</>
			)}
			<div className="grid">
				<label>
					Preferred start
					<input
						type="time"
						required
						value={clock(s.start)}
						onChange={(e) => update({ start: numeric(e.target.value) })}
					/>
				</label>
				<Area value={s.area} change={(area) => update({ area, ...clear })} />
			</div>
			{unavailable && (
				<p role="alert">
					We don’t have a {s.anchor.toLowerCase()} listing here yet. Choose
					another area or All Karachi.
				</p>
			)}
			<details open={!!branch || !!existing}>
				<summary>Choose a branch or add a quote</summary>
				<label>
					Branch
					<select
						value={s.branchId || ""}
						onChange={(e) =>
							update({ ...clear, branchId: e.target.value || undefined })
						}
					>
						<option value="">Find the best match</option>
						{branches.map((v) => (
							<option key={v.id} value={v.id}>
								{v.name} · {v.area}
							</option>
						))}
					</select>
				</label>
				{branch && (
					<>
						{branch.items.length > 0 && (
							<label>
								Listed choice
								<select
									value={listedIndex}
									onChange={(e) =>
										update({
											itemIndex: +e.target.value,
											quoteRupees: undefined,
										})
									}
								>
									{branch.items.map((i, n) => (
										<option key={i.name} value={n}>
											{i.name} · Rs {format(i.rupees)}
										</option>
									))}
								</select>
							</label>
						)}
						{branch.items.length > 0 && (
							<MenuLines v={branch} index={listedIndex} count={s.expected} />
						)}
						<label>
							All-in price per person (Rs) · optional
							<input
								type="number"
								min="1"
								max="100000"
								step="0.01"
								placeholder="Only if confirmed with the venue"
								value={s.quoteRupees || ""}
								onChange={(e) =>
									update({ quoteRupees: +e.target.value || undefined })
								}
							/>
						</label>
						<p>
							Include tax and mandatory fees. A quote replaces the listed price
							and is visible to the group.
						</p>
						<label className="check">
							<input
								type="checkbox"
								checked={!!s.quoteHours}
								onChange={(e) =>
									update({
										quoteHours: e.target.checked ? [1080, 1380] : undefined,
									})
								}
							/>{" "}
							I checked opening hours for these dates
						</label>
						{s.quoteHours && (
							<div className="grid">
								{["Opens", "Closes"].map((a, i) => (
									<label key={a}>
										{a}
										<input
											type="time"
											required
											value={clock(s.quoteHours![i])}
											onChange={(e) =>
												update({
													quoteHours: s.quoteHours!.map((v, j) =>
														i === j ? numeric(e.target.value) : v,
													),
												})
											}
										/>
									</label>
								))}
							</div>
						)}
					</>
				)}
			</details>
			{s.optional.map((a) => {
				const q = quoteFor(a);
				return (
					<details key={a}>
						<summary>Optional · {a.toLowerCase()} quote</summary>
						<label>
							Confirmed venue
							<select
								value={q?.branchId || ""}
								onChange={(e) =>
									addQuote(a, { branchId: e.target.value, quoteRupees: 0 })
								}
							>
								<option value="">No confirmed quote</option>
								{venues
									.filter((v) => v.activity === a)
									.map((v) => (
										<option value={v.id} key={v.id}>
											{v.name}
										</option>
									))}
							</select>
						</label>
						{q && (
							<>
								<label>
									All-in quote per person (Rs)
									<input
										required
										type="number"
										min="1"
										max="100000"
										step="0.01"
										value={q.quoteRupees || ""}
										onChange={(e) =>
											addQuote(a, { ...q, quoteRupees: +e.target.value })
										}
									/>
								</label>
								<label className="check">
									<input
										type="checkbox"
										checked={!!q.quoteHours}
										onChange={(e) =>
											addQuote(a, {
												...q,
												quoteHours: e.target.checked ? [1080, 1380] : undefined,
											})
										}
									/>{" "}
									I checked hours for these dates
								</label>
								{q.quoteHours && (
									<div className="grid">
										{["Opens", "Closes"].map((l, i) => (
											<label key={l}>
												{l}
												<input
													type="time"
													required
													value={clock(q.quoteHours![i])}
													onChange={(e) =>
														addQuote(a, {
															...q,
															quoteHours: q.quoteHours!.map((v, j) =>
																i === j ? numeric(e.target.value) : v,
															),
														})
													}
												/>
											</label>
										))}
									</div>
								)}
							</>
						)}
					</details>
				);
			})}
			<button
				type="submit"
				className="primary wide"
				data-testid="create-submit"
				disabled={unavailable}
			>
				<CalendarDays />
				{existing ? "Update plan" : "Create invite"}
			</button>
		</form>
	);
}

export function ResponseForm({ g, act }: { g: State; act: Act }) {
	const s = g.setup;
	const [r, set] = useState<Omit<Reply, "id">>(() => {
		if (g.reply) {
			const { id, ...rest } = g.reply;
			return rest;
		}
		return {
			name: g.demo ? "Guest" : "",
			budget: 2000,
			interests: Object.fromEntries(
				[s.anchor, ...s.optional].map((a) => [a, "yes"]),
			),
			windows: (s.dates.length === 1 ? s.dates : []).map((date) => ({
				date,
				start: Math.max(0, s.start - 60),
				end: Math.min(1740, Math.max(1410, s.start + 180)),
			})),
		};
	});
	const update = (patch: Partial<typeof r>) => set({ ...r, ...patch });
	const [mode, choose] = useState(
		r.max === r.budget ? "Strict" : r.max ? "Custom" : "Flexible",
	);
	const [declined, decline] = useState(!!g.reply && !g.reply.windows.length);
	const [nameError, nameIssue] = useState("");
	const [timeError, timeIssue] = useState("");
	const products: Record<string, string[]> = {
		"Bank AL Habib": [
			"Visa Signature Debit",
			"Mastercard Platinum Credit",
			"Visa Platinum Debit",
		],
		Meezan: [
			"Visa Classic Debit",
			"Visa Gold Debit",
			"Visa Platinum Debit",
			"Visa Infinite Debit",
		],
		"Bank Alfalah": [
			"Visa Classic Credit",
			"Visa Gold Credit",
			"Visa Platinum Credit",
		],
		HBL: ["Visa Gold Credit", "Visa Platinum Credit", "Mastercard World Debit"],
		UBL: ["Visa Classic Debit", "Visa Signature Debit", "Visa Platinum Debit"],
		"Standard Chartered": [
			"Visa Platinum Credit",
			"Mastercard World Credit",
			"Visa Infinite Credit",
		],
	};
	const matchingOffer = offers.find(
		(o) =>
			o.status === "potential" &&
			r.card?.bank === o.bank &&
			r.card.product === o.product &&
			s.dates.some((d) => d <= o.through) &&
			[s.anchor, ...s.optional].includes("Dinner") &&
			(s.anchor !== "Dinner" ||
				((!s.branchId || o.branches.includes(s.branchId)) &&
					s.quoteRupees === undefined)),
	);
	const [card, toggle] = useState(!!r.card);
	const changeBudget = (budget: number) =>
		update({
			budget,
			max:
				mode === "Strict"
					? budget
					: mode === "Custom"
						? Math.max(r.max || 0, budget)
						: undefined,
		});
	return (
		<form
			className="panel stack"
			onSubmit={(e) => {
				e.preventDefault();
				const msg = !r.name.trim()
					? "Enter a nickname."
					: !/^[a-zA-Z]+$/.test(r.name.trim())
						? "Use letters A–Z only. Remove spaces, numbers or symbols."
						: "";
				nameIssue(msg);
				timeIssue(
					!r.windows.length && !declined
						? "Choose a date or select Can’t make it."
						: "",
				);
				if (msg) {
					e.currentTarget
						.querySelector<HTMLInputElement>('[data-testid="name"]')
						?.focus();
					return;
				}
				if (!r.windows.length && !declined) return;
				act("save", { ...r, name: r.name.trim() });
			}}
		>
			<div>
				<small data-testid="count">
					<Users />
					{g.names.length} of {s.expected} replies · Karachi
				</small>
				<h1>{g.demo ? "Join four friends in DHA." : "What works for you?"}</h1>
				{g.demo && (
					<p>
						Dinner at Kababjees Do Darya, an hour at Panda Gaming Zone and
						dessert at Soft Swirl. Choose which stops you’ll join.
					</p>
				)}
				<p>
					<LockKeyhole /> Only your nickname, reply status and group results are
					shared.
				</p>
			</div>
			{!g.demo && (
				<label>
					Nickname
					<input
						aria-required="true"
						aria-invalid={!!nameError}
						value={r.name}
						placeholder="What should friends call you?"
						data-testid="name"
						autoComplete="off"
						onChange={(e) => {
							nameIssue("");
							update({ name: e.target.value });
						}}
					/>
				</label>
			)}
			{nameError && <p role="alert">{nameError}</p>}
			<fieldset className="availability">
				<legend>When are you free? · PKT</legend>
				<div className="chips">
					{s.dates.map((d) => {
						const w = r.windows.find((w) => w.date === d);
						return (
							<button
								key={d}
								type="button"
								aria-pressed={!!w}
								onClick={() => {
									decline(false);
									timeIssue("");
									update({
										windows: w
											? r.windows.filter((x) => x.date !== d)
											: [
													...r.windows,
													{
														date: d,
														start: Math.max(0, s.start - 60),
														end: Math.min(1740, Math.max(1410, s.start + 180)),
													},
												].sort((a, b) => a.date.localeCompare(b.date)),
									});
								}}
							>
								<Check style={{ visibility: w ? "visible" : "hidden" }} />
								{dateText(d)}
							</button>
						);
					})}
					<button
						type="button"
						aria-pressed={declined}
						onClick={() => {
							decline(!declined);
							timeIssue("");
							update({ windows: [] });
						}}
					>
						Can’t make it
					</button>
				</div>
				{timeError && <p role="alert">{timeError}</p>}
				{r.windows.map((w, i) => (
					<div className="grid" key={w.date}>
						{(["start", "end"] as const).map((k) => (
							<label key={k}>
								{r.windows.length > 1 ? dateText(w.date) + " · " : ""}
								{k === "start" ? "Arrive from" : "Leave by"}
								<input
									required
									type="time"
									value={clock(w[k])}
									onChange={(e) => {
										const list = [...r.windows];
										const a = { ...w, [k]: numeric(e.target.value) };
										a.end =
											(a.end % 1440) + (a.end % 1440 < a.start ? 1440 : 0);
										list[i] = a;
										update({ windows: list });
									}}
								/>
							</label>
						))}
					</div>
				))}
			</fieldset>
			{!!r.windows.length && (
				<>
					<fieldset>
						<div className="row">
							<label htmlFor="budget">Preferred spend (Rs)</label>
							<input
								id="budget"
								className="amount"
								type="number"
								required
								min="1"
								max="100000"
								value={r.budget || ""}
								onChange={(e) => changeBudget(+e.target.value)}
							/>
						</div>
						<input
							aria-label="Budget slider"
							type="range"
							min="500"
							max="10000"
							step="100"
							value={r.budget}
							onChange={(e) => changeBudget(+e.target.value)}
						/>
						<div className="chips">
							{[1500, 2000, 2600, 3500].map((n) => (
								<button
									type="button"
									key={n}
									aria-pressed={n === r.budget}
									onClick={() => changeBudget(n)}
								>
									Rs {format(n)}
								</button>
							))}
						</div>
						<div className="chips">
							{["Strict", "Custom", "Flexible"].map((m) => (
								<button
									key={m}
									type="button"
									aria-pressed={mode === m}
									onClick={() => {
										choose(m);
										update({
											max:
												m === "Strict"
													? r.budget
													: m === "Custom"
														? Math.round(r.budget * 1.2)
														: undefined,
										});
									}}
								>
									{m}
								</button>
							))}
						</div>
						<p className="mode-hint">
							{mode === "Strict"
								? "Strict keeps the estimate within your preferred spend."
								: mode === "Custom"
									? "Custom lets you set a higher maximum that the plan can’t exceed."
									: "Flexible lets you review higher estimates. You decide before agreeing."}
						</p>
						{mode === "Custom" && (
							<div className="chips">
								<input
									aria-label="Custom maximum"
									type="number"
									className="amount"
									min={r.budget}
									max={200000}
									required
									value={r.max || ""}
									onChange={(e) => update({ max: +e.target.value })}
								/>
								{[20, 50].map((n) => (
									<button
										type="button"
										key={n}
										onClick={() =>
											update({ max: Math.round(r.budget * (1 + n / 100)) })
										}
									>
										+{n}%
									</button>
								))}
							</div>
						)}
						<p>
							{r.max
								? "Hard ceiling · Rs " + format(r.max)
								: "No hard ceiling. You’ll confirm any overrun privately."}
						</p>
					</fieldset>
					<div>
						{[s.anchor, ...s.optional].map((a) => (
							<fieldset className="row intent" key={a}>
								<strong>{a}</strong>
								<fieldset className="chips" aria-label={a}>
									{(["yes", "maybe", "skip"] as const).map((k, i) => (
										<button
											type="button"
											key={k}
											aria-pressed={r.interests[a] === k}
											onClick={() =>
												update({ interests: { ...r.interests, [a]: k } })
											}
										>
											{["Interested", "Maybe", "Skip"][i]}
										</button>
									))}
								</fieldset>
							</fieldset>
						))}
					</div>
					{!g.demo && (
						<details>
							<summary>Any card discounts we can use?</summary>
							<div className="chips">
								{["Skip", "Add a card type"].map((x, i) => (
									<button
										key={x}
										type="button"
										aria-pressed={card === !!i}
										onClick={() => {
											toggle(!!i);
											update({
												card: i
													? {
															bank: "Bank AL Habib",
															product: "",
															willing: false,
														}
													: undefined,
											});
										}}
									>
										{x}
									</button>
								))}
							</div>
							{r.card && (
								<>
									<p>
										Only bank and product names. No card numbers or credentials.
										Add your product to check possible deals privately. Only
										confirmed matches affect the estimate.
									</p>
									<label>
										Bank
										<select
											value={r.card.bank}
											onChange={(e) =>
												update({
													card: {
														...r.card!,
														bank: e.target.value,
														product: "",
														confirmed: false,
													},
												})
											}
										>
											{[
												"Meezan",
												"Bank Alfalah",
												"HBL",
												"UBL",
												"Standard Chartered",
												"Bank AL Habib",
											].map((b) => (
												<option key={b}>{b}</option>
											))}
										</select>
									</label>
									<label>
										Product and tier
										<select
											required
											value={r.card.product}
											onChange={(e) =>
												update({
													card: {
														...r.card!,
														product: e.target.value,
														confirmed: false,
													},
												})
											}
										>
											<option value="">Choose product and tier</option>
											{(products[r.card.bank] ?? []).map((x) => (
												<option key={x}>{x}</option>
											))}
										</select>
									</label>
									<label className="check">
										<input
											type="checkbox"
											checked={r.card.willing}
											onChange={(e) =>
												update({
													card: { ...r.card!, willing: e.target.checked },
												})
											}
										/>{" "}
										I could cover the entire eligible payment
									</label>
									{r.card.product && (
										<>
											<BankListings card={r.card} dates={s.dates} />
											{matchingOffer ? (
												<>
													<p>
														Kababjees · {Number(matchingOffer.issuerBps) / 100}%
														up to Rs{" "}
														{format(matchingOffer.issuerCapPaisa / 100)} at
														participating branches through{" "}
														{dateText(matchingOffer.through)}.{" "}
														<a
															href={matchingOffer.issuerUrl}
															target="_blank"
															rel="noreferrer"
														>
															Check terms
														</a>
													</p>
													{r.card.willing && (
														<label className="check">
															<input
																type="checkbox"
																checked={!!r.card.confirmed}
																onChange={(e) =>
																	update({
																		card: {
																			...r.card!,
																			confirmed: e.target.checked,
																		},
																	})
																}
															/>
															I confirmed this offer covers the whole listed
															order for our date and group. Apply it to the
															estimate.
														</label>
													)}
												</>
											) : (
												<p>
													No confirmed discount for this selection. Regular
													prices apply.
												</p>
											)}
										</>
									)}
								</>
							)}
						</details>
					)}
					<Area
						origin
						value={r.origin}
						change={(origin) => update({ origin })}
					/>
					<label>
						Home by · optional
						<input
							type="time"
							value={r.homeBy ? clock(r.homeBy) : ""}
							onChange={(e) =>
								update({
									homeBy: e.target.value
										? numeric(e.target.value) || 1440
										: undefined,
								})
							}
						/>
					</label>
				</>
			)}
			<button type="submit" className="primary wide" data-testid="save">
				<LockKeyhole />
				{declined ? "Send my regrets" : "Save privately & see plan"}
			</button>
		</form>
	);
}
