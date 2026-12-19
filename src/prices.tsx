import listings from "../data/issuer-listings.json";
import offers from "../data/offers.json";
import { People } from "./controls.tsx";
import { useState } from "react";
import {
	Plus,
	ReceiptText,
	Gamepad2,
	Utensils,
	ExternalLink,
	Copy,
	Trash2,
} from "lucide-react";
import type { Venue } from "../core/types.ts";
import { paisa, splitReceipt } from "../core/split.ts";
import { rate } from "../core/money.ts";
import { money, dateText } from "./types.ts";

export const eligibleOffers = offers.filter(
	(o) =>
		o.status === "potential" &&
		o.issuerBps != null &&
		o.issuerBps > 0 &&
		o.issuerBps === o.merchantBps &&
		o.issuerCapPaisa === o.merchantCapPaisa,
);

export function BankListings({
	branch,
	card,
	dates,
}: {
	branch?: string;
	card?: { bank: string; product: string };
	dates?: string[];
}) {
	const today = new Date(Date.now() + 18000000).toISOString().slice(0, 10);
	const active = listings.filter(
		(o) =>
			o.through >= today &&
			(!dates || dates.some((d) => d <= o.through)) &&
			(branch
				? o.branches.includes(branch)
				: o.bank === card?.bank && o.product === card.product),
	);
	const matched = branch
		? eligibleOffers.filter(
				(o) => o.branches.includes(branch) && o.through >= today,
			)
		: [];
	if (!active.length && !matched.length) return null;
	return (
		<div className="bank-list">
			<strong>Bank AL Habib · card offers</strong>
			{active.map((o) => (
				<a key={o.url} href={o.url} target="_blank" rel="noreferrer">
					{branch ? o.product : o.name} · {o.percent}% up to{" "}
					{money(o.cap * 100)} · through {dateText(o.through)}{" "}
					{"scope" in o && String(o.scope)} <ExternalLink />
				</a>
			))}
			{matched.map((o) => (
				<a key={o.id} href={o.issuerUrl} target="_blank" rel="noreferrer">
					{o.product} · {Number(o.issuerBps) / 100}% up to{" "}
					{money(o.issuerCapPaisa)} · through {dateText(o.through)}{" "}
					<ExternalLink />
				</a>
			))}
			<small>
				{active.length
					? "Bank listing only. Confirm branch eligibility before paying. No savings deducted."
					: "Confirm your card and eligibility in your reply to estimate savings."}
			</small>
		</div>
	);
}
export function MenuLines({
	v,
	index,
	count = 1,
}: {
	v: Venue;
	index: number;
	count?: number;
}) {
	const choice = v.items[index];
	if (!choice) return null;
	const per = Math.round(choice.rupees * 100);
	return (
		<div className="menu-lines">
			{choice.lines?.map((l) => (
				<div className="row" key={l.name}>
					<span>{l.name}</span>
					<b>{money(l.paisa)}</b>
				</div>
			))}
			<div className="row tally">
				<strong>Per person</strong>
				<strong>{money(per)}</strong>
			</div>
			{count > 1 && (
				<div className="row">
					<span>Listed for {count}</span>
					<b>{money(per * count)}</b>
				</div>
			)}
			{v.taxBps && (
				<p>
					If GST is extra, one order would cost{" "}
					{money(per + rate(per, v.taxBps.card))} by card or{" "}
					{money(per + rate(per, v.taxBps.cash))} in cash, before other fees.
				</p>
			)}
			{(v.locationUrl ||
				v.id.startsWith("sweet-creme-") ||
				v.id === "marios-teen-hatti") && <p>{v.notes}</p>}
			<p className="source-note">
				<a target="_blank" rel="noreferrer" href={v.url}>
					View source <ExternalLink />
				</a>{" "}
				· Checked {dateText(v.checkedAt.slice(0, 10))}
			</p>
		</div>
	);
}

export function MenuChooser({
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
	const [i, set] = useState(initial);
	return (
		<div>
			{v.items.length > 0 && (
				<>
					<label>
						Listed order
						<select
							value={i}
							onChange={(e) => {
								set(+e.target.value);
								onOrder?.(+e.target.value);
							}}
						>
							{v.items.map((x, j) => (
								<option key={x.name} value={j}>
									{x.name} · {money(Math.round(x.rupees * 100))}
								</option>
							))}
						</select>
					</label>
					<MenuLines v={v} index={i} count={count} />
					<BankListings branch={v.id} />
				</>
			)}
			{v.rates?.length ? (
				<details>
					<summary>Other rates & units</summary>
					{v.rates.map((x) => (
						<div className="row" key={x.name}>
							<span>{x.name}</span>
							<b>{money(x.paisa)}</b>
						</div>
					))}
					<p>Check the billing unit and conditions with this branch.</p>
				</details>
			) : null}
		</div>
	);
}

type Entry = {
	key: number;
	title: string;
	branch: string;
	item: number;
	seats: number[];
	paid: string;
};
const seats = (count: number) => Array.from({ length: count }, (_, i) => i);
const seatId = (seat: number) => "seat-" + seat;
const example: Entry[] = [
	{
		key: 1,
		title: "Dinner",
		branch: "kababjees-do-darya",
		item: 0,
		seats: seats(5),
		paid: "",
	},
	{
		key: 2,
		title: "Gaming",
		branch: "console",
		item: 0,
		seats: [2, 3, 4],
		paid: "",
	},
];
const blank = (key: number, n: number): Entry => ({
	key,
	title: "",
	branch: "",
	item: 0,
	seats: seats(n),
	paid: "",
});
function cost(row: Entry, venues: Venue[]) {
	const shared = row.branch === "console";
	const v = venues.find((x) => x.id === (shared ? "zaib-gaming" : row.branch));
	const n = row.seats.length;
	const item = v?.items[row.item];
	const price = shared
		? n === 1
			? v?.items.find((x) => x.name.startsWith("PS5"))?.lines?.[0].paisa
			: v?.rates?.find((x) => x.name.startsWith("PS5 · " + n + " controllers"))
					?.paisa
		: item
			? Math.round(item.rupees * 100) * n
			: undefined;
	const manual = row.paid !== "";
	const amount = manual ? paisa(row.paid) : price;
	const final = manual || !!v?.chargesIncluded;
	return { v, amount, final, shared, price, manual };
}

export function Split({
	venues,
	initial,
	order = 0,
	copy,
}: {
	venues: Venue[];
	initial?: Venue;
	order?: number;
	copy: (s: string) => void;
}) {
	const [n, setN] = useState(5);
	const [names, label] = useState<string[]>([]);
	const [rows, set] = useState<Entry[]>(
		initial
			? [
					{
						...blank(1, 5),
						item: order,
						branch: initial.items.length ? initial.id : "",
						title: initial.items.length ? initial.activity : initial.name,
					},
				]
			: example,
	);
	const choices = venues.filter((v) => v.items.length);
	const change = (key: number, patch: Partial<Entry>) =>
		set(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
	const resize = (size: number) => {
		if (size === n) return;
		setN(size);
		set(
			rows.map((r) => ({
				...r,
				seats:
					r.seats.length === n && r.branch !== "console"
						? seats(size)
						: r.seats.filter((i) => i < size),
			})),
		);
	};
	const costs = rows.map((r) => cost(r, venues));
	const complete = costs.every((c) => c.final);
	const bill = costs.every((c, i) => c.amount != null && rows[i].seats.length)
		? splitReceipt(
				n,
				rows.map((r, i) => ({ amount: costs[i].amount ?? 0, seats: r.seats })),
			)
		: null;
	const person = (i: number) => names[i]?.trim() || "Friend " + (i + 1);
	const title = (r: Entry) => r.title.trim() || "Bill " + (rows.indexOf(r) + 1);
	const description = complete ? "Bill total" : "Listed estimate";
	const message = bill
		? [
				"SceneOn · " + description + " · " + money(bill.total),
				...bill.totals.map((t, i) => person(i) + " · " + money(t)),
				...(complete ? [] : ["Check missing charges before paying."]),
			].join("\n")
		: "";
	return (
		<div className="split-page stack">
			<div className="row">
				<div>
					<small>
						<ReceiptText /> Karachi · Bill splitter
					</small>
					<h1>Who pays what?</h1>
				</div>
				<div className="chips">
					<button
						type="button"
						onClick={() => {
							setN(5);
							label([]);
							set(example);
						}}
					>
						Try five friends
					</button>
					<button
						type="button"
						onClick={() => {
							set([blank(1, n)]);
							label([]);
						}}
					>
						Start blank
					</button>
				</div>
			</div>
			<p>
				Browse listed prices or enter final receipts. Only people joining a stop
				share its cost. Edits stay on this screen.
			</p>
			<div className="plan-layout">
				<div className="stack">
					<section className="panel compact stack">
						<div className="row">
							<strong>Friends</strong>
							<People
								key={rows[0]?.branch + "-size"}
								value={n}
								change={resize}
							/>
						</div>
						<details>
							<summary>Use nicknames</summary>
							<div className="grid">
								{seats(n).map((i) => (
									<label key={seatId(i)}>
										Friend {i + 1}
										<input
											pattern="[A-Za-z]+"
											title="Use letters only"
											value={names[i] ?? ""}
											autoComplete="off"
											onChange={(e) => {
												const a = [...names];
												a[i] = e.target.value;
												label(a);
											}}
										/>
									</label>
								))}
							</div>
						</details>
					</section>
					{rows.map((r, i) => {
						const { v, amount, shared, price, manual } = costs[i];
						return (
							<section
								className="panel stack order-card"
								data-testid={"entry-" + i}
								key={r.key}
							>
								<div className="row">
									<strong className="order-label">
										{shared ? <Gamepad2 /> : <Utensils />}
										{title(r)}
									</strong>
									{rows.length > 1 && (
										<button
											aria-label={"Remove " + title(r)}
											type="button"
											className="text"
											onClick={() =>
												set(rows.filter((item) => r.key !== item.key))
											}
										>
											<Trash2 /> Remove
										</button>
									)}
								</div>
								<label>
									Price source
									<select
										value={r.branch}
										onChange={(e) => {
											const id = e.target.value;
											change(r.key, {
												branch: id,
												item: 0,
												title:
													id === "console"
														? "Gaming"
														: choices.find((v) => v.id === id)?.activity || "",
												paid: "",
											});
										}}
									>
										<option value="">Enter a receipt</option>
										<option value="console">Zaib Gaming · Shared PS5</option>
										{choices.map((v) => (
											<option key={v.id} value={v.id}>
												{v.name}
											</option>
										))}
									</select>
								</label>
								{!r.branch && (
									<label>
										Bill name
										<input
											placeholder="Dinner, taxi, dessert…"
											maxLength={30}
											value={r.title}
											onChange={(e) => change(r.key, { title: e.target.value })}
										/>
									</label>
								)}
								{v && !shared && (
									<div data-testid="menu-order">
										<label>
											Order per person
											<select
												value={r.item}
												onChange={(e) =>
													change(r.key, { item: +e.target.value, paid: "" })
												}
											>
												{v.items.map((a, j) => (
													<option key={a.name} value={j}>
														{a.name}
													</option>
												))}
											</select>
										</label>
										<MenuLines v={v} index={r.item} count={r.seats.length} />
										<p>{v.notes}</p>
									</div>
								)}
								<fieldset>
									<legend>
										Who’s in? · {r.seats.length} of {n}
									</legend>
									<div className="chips">
										{seats(n).map((j) => (
											<button
												type="button"
												key={seatId(j)}
												aria-pressed={r.seats.includes(j)}
												onClick={() =>
													change(r.key, {
														seats: r.seats.includes(j)
															? r.seats.filter((k) => k !== j)
															: [...r.seats, j],
													})
												}
											>
												{person(j)}
											</button>
										))}
									</div>
								</fieldset>
								{!r.seats.length && (
									<p role="alert">
										Choose at least one friend or remove this bill.
									</p>
								)}
								{shared && v && (
									<div className="menu-lines" data-testid="console-charge">
										<strong>One PS5 · 1 hour</strong>
										{price != null && r.seats.length > 0 ? (
											<>
												<div className="row">
													<span>
														{r.seats.length} controller
														{r.seats.length !== 1 ? "s" : ""}
													</span>
													<b>{money(price)}</b>
												</div>
												<div className="row tally">
													<span>Per player</span>
													<b>
														{price % r.seats.length ? "≈ " : ""}
														{money(Math.round(price / r.seats.length))}
													</b>
												</div>
											</>
										) : (
											<p>
												Choose 1–4 players for a listed console rate or enter a
												final total below.
											</p>
										)}
										<p>Standard games only. Check fees and availability.</p>
										<p className="source-note">
											<a target="_blank" rel="noreferrer" href={v.url}>
												View rates <ExternalLink />
											</a>{" "}
											· Checked {dateText(v.checkedAt.slice(0, 10))}
										</p>
									</div>
								)}
								<label>
									Final bill for this stop (Rs)
									<input
										type="text"
										inputMode="decimal"
										value={r.paid}
										placeholder={
											r.branch
												? "Replace estimate with receipt"
												: "After tax, service and discounts"
										}
										onChange={(e) => change(r.key, { paid: e.target.value })}
									/>
								</label>
								{manual && amount == null && (
									<p role="alert">
										Use rupees with up to two decimal places, without commas.
									</p>
								)}
							</section>
						);
					})}
					{rows.length < 8 && (
						<button
							type="button"
							onClick={() =>
								set([
									...rows,
									blank(Math.max(...rows.map((r) => r.key)) + 1, n),
								])
							}
						>
							<Plus /> Add a shared bill
						</button>
					)}
				</div>
				<div className="stack split-aside">
					<section
						className="panel bill stack"
						aria-live="polite"
						data-testid="receipt"
					>
						<small>{bill ? description : "Waiting for amounts"}</small>
						<h2 className="grand">
							{bill ? money(bill.total) : "Check each stop"}
						</h2>
						{bill && (
							<>
								{rows.map((r, i) => (
									<div className="row" key={r.key}>
										<span>
											{title(r)} · {r.seats.length} in
										</span>
										<b>{money(costs[i].amount)}</b>
									</div>
								))}
								<div className="line">
									<strong>Each friend’s share</strong>
									{bill.totals.map((t, j) => (
										<div key={seatId(j)} className="share-row">
											<div>
												<b>{person(j)}</b>
												<p>
													{rows
														.flatMap((r, i) =>
															r.seats.includes(j)
																? [title(r) + " " + money(bill.parts[i][j])]
																: [],
														)
														.join(" + ") || "No stops"}
												</p>
											</div>
											<strong>{money(t)}</strong>
										</div>
									))}
								</div>
								<p className="saving">
									{complete
										? "Shares add up to the bill."
										: "Before unconfirmed charges. Enter the receipts to settle."}
								</p>
								<button
									className="secondary"
									type="button"
									onClick={() => copy(message)}
								>
									<Copy /> Copy {complete ? "split" : "estimate"}
								</button>
							</>
						)}
						{!bill && (
							<p>Enter a total and choose who shares it for every stop.</p>
						)}
					</section>
					<p>
						Changing attendance keeps the receipt and recalculates each share.
						Changing the source or order clears that receipt. Any spare paisa go
						to the first participating friends in order.
					</p>
				</div>
			</div>
			{bill && (
				<button
					type="button"
					className="jump-bill"
					onClick={() =>
						document
							.querySelector('[data-testid="receipt"]')
							?.scrollIntoView({ block: "center" })
					}
				>
					{description} · {money(bill.total)} <span>See split</span>
				</button>
			)}
		</div>
	);
}
