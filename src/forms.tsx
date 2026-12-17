import { useState } from "react";
import {
	CalendarDays,
	Check,
	LockKeyhole,
	Minus,
	Plus,
	Users,
	MessagesSquare,
	MapPin,
} from "lucide-react";
import type { Activity, Reply, Venue } from "../core/types.ts";
import { MenuLines } from "./prices.tsx";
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
	const n = t.match(
		/\b([3-8]|three|four|five|six|seven|eight)\b(?!\s*(?:[ap]m|:))/,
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
	s.area =
		t.includes("dha") && !t.includes("clifton")
			? "DHA"
			: t.includes("clifton") && !t.includes("dha")
				? "Clifton"
				: undefined;
	const time = t.match(/\b(1[0-2]|[1-9])(?::([0-5]\d))?\s*(am|pm)\b/);
	if (time)
		s.start =
			((Number(time[1]) % 12) + (time[3] === "pm" ? 12 : 0)) * 60 +
			Number(time[2] || 0);
	return {
		...s,
		branchId: undefined,
		itemIndex: undefined,
		additionalQuotes: undefined,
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
			: [...s.optional, a].slice(-2);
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
				act(existing ? "setup" : "create", s);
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
						<div className="chips">
							<button
								type="button"
								aria-label="One fewer"
								disabled={s.expected === 3}
								onClick={() => update({ expected: s.expected - 1 })}
							>
								<Minus />
							</button>
							<b>{s.expected}</b>
							<button
								type="button"
								aria-label="One more"
								disabled={s.expected === 8}
								onClick={() => update({ expected: s.expected + 1 })}
							>
								<Plus />
							</button>
						</div>
					</div>
					<div className="grid">
						<label>
							First date
							<input
								required
								type="date"
								min={day()}
								max={day(60)}
								value={s.dates[0]}
								onChange={(e) => update({ dates: [e.target.value] })}
							/>
						</label>
						<label>
							Last date
							<input
								required
								type="date"
								min={s.dates[0]}
								max={
									s.dates[0]
										? new Date(Date.parse(s.dates[0]) + 518400000)
												.toISOString()
												.slice(0, 10)
										: day(60)
								}
								value={s.dates.at(-1)}
								onChange={(e) => {
									const n =
										(Date.parse(e.target.value) - Date.parse(s.dates[0])) /
										86400000;
									if (n >= 0 && n <= 6)
										update({
											dates: Array.from({ length: n + 1 }, (_, i) =>
												new Date(Date.parse(s.dates[0]) + i * 86400000)
													.toISOString()
													.slice(0, 10),
											),
										});
								}}
							/>
						</label>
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
										aria-pressed={s.optional.includes(a)}
										onClick={() =>
											update({
												optional: opposite(a),
												additionalQuotes: undefined,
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
				<label>
					Area
					<select
						value={s.area || ""}
						onChange={(e) =>
							update({ area: e.target.value || undefined, ...clear })
						}
					>
						<option value="">All Karachi</option>
						<option>DHA</option>
						<option>Clifton</option>
					</select>
				</label>
			</div>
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
						{venues
							.filter(
								(v) =>
									v.activity === s.anchor &&
									(!s.area ||
										v.area.toLowerCase().includes(s.area.toLowerCase())),
							)
							.map((v) => (
								<option key={v.id} value={v.id}>
									{v.name} · {v.area}
								</option>
							))}
					</select>
				</label>
				{branch && (
					<>
						<p>{branch.notes}</p>
						{branch.items.length > 0 && (
							<label>
								Listed choice
								<select
									value={s.itemIndex || 0}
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
							<MenuLines
								v={branch}
								index={s.itemIndex ?? 0}
								count={s.expected}
							/>
						)}
						<label>
							Confirmed all-in quote per person (Rs)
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
			name: g.demo ? "Judge" : "",
			budget: g.demo ? 2600 : 2000,
			interests: Object.fromEntries(
				[s.anchor, ...s.optional].map((a) => [a, "yes"]),
			),
			windows: s.dates.map((date) => ({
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
				act("save", r);
			}}
		>
			<div>
				<small data-testid="count">
					<Users />
					{g.names.length} of {s.expected} replies · Karachi
				</small>
				<h1>{g.demo ? "You’re the fifth friend." : "What works for you?"}</h1>
				<p>
					<LockKeyhole /> Only your nickname, reply status and group results are
					shared.
				</p>
			</div>
			{!g.demo && (
				<label>
					Nickname
					<input
						required
						maxLength={24}
						value={r.name}
						placeholder="What should friends call you?"
						data-testid="name"
						autoComplete="off"
						onChange={(e) => update({ name: e.target.value })}
					/>
				</label>
			)}
			<fieldset>
				<legend>When are you free? · PKT</legend>
				<div className="chips">
					{s.dates.map((d) => {
						const w = r.windows.find((w) => w.date === d);
						return (
							<button
								key={d}
								type="button"
								aria-pressed={!!w}
								onClick={() =>
									update({
										windows: w
											? r.windows.filter((w) => w.date !== d)
											: [...r.windows, { date: d, start: 1080, end: 1410 }],
									})
								}
							>
								{w && <Check />}
								{dateText(d)}
							</button>
						);
					})}
					<button
						type="button"
						aria-pressed={!r.windows.length}
						onClick={() => update({ windows: [] })}
					>
						Can’t make it
					</button>
				</div>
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
													? { bank: "Meezan", product: "", willing: false }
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
										Add your product to check possible deals privately.
										Unconfirmed discounts stay out of your total.
									</p>
									<label>
										Bank
										<select
											value={r.card.bank}
											onChange={(e) =>
												update({ card: { ...r.card!, bank: e.target.value } })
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
										<datalist id="products">
											<option value="Visa Signature Debit" />
											<option value="Mastercard Platinum Credit" />
											<option value="Visa Platinum Debit" />
										</datalist>
										<input
											required
											list="products"
											pattern="[^0-9]+"
											maxLength={40}
											placeholder="Visa Gold debit"
											value={r.card.product}
											onChange={(e) =>
												update({
													card: { ...r.card!, product: e.target.value },
												})
											}
										/>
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
								</>
							)}
						</details>
					)}
					<details>
						<summary>Anything we must respect?</summary>
						<label>
							Starting area
							<input
								maxLength={50}
								value={r.origin || ""}
								placeholder="Broad area only, e.g. Clifton"
								onChange={(e) =>
									update({ origin: e.target.value || undefined })
								}
							/>
						</label>
						<div className="grid">
							<label>
								Home by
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
							<label>
								Minutes to home
								<input
									type="number"
									min="0"
									max="180"
									required={!!r.homeBy}
									value={r.homeMinutes ?? ""}
									onChange={(e) =>
										update({
											homeMinutes: e.target.value ? +e.target.value : undefined,
										})
									}
								/>
							</label>
						</div>
						<label>
							Travel buffer between stops (minutes)
							<input
								type="number"
								min="0"
								max="180"
								placeholder="Your estimate if no route is available"
								value={r.transferMinutes ?? ""}
								onChange={(e) =>
									update({
										transferMinutes: e.target.value
											? +e.target.value
											: undefined,
									})
								}
							/>
						</label>
						<label>
							Unresolved dietary, access or travel needs
							<textarea
								value={r.needs || ""}
								maxLength={160}
								onChange={(e) => update({ needs: e.target.value || undefined })}
							/>
						</label>
						<p>
							Unresolved needs prevent locking. Clear this field after
							confirming arrangements yourself.
						</p>
					</details>
				</>
			)}
			<button type="submit" className="primary wide" data-testid="save">
				<LockKeyhole />
				{r.windows.length ? "Save privately & see plan" : "Send my regrets"}
			</button>
		</form>
	);
}
