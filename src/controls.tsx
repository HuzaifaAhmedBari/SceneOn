import { useState, useId } from "react";
import { Minus, Plus, ChevronDown, CalendarDays, MapPin } from "lucide-react";
import { dateText } from "./types.ts";
import type { Venue } from "../core/types.ts";
export function People({
	value,
	change,
}: {
	value: number;
	change: (n: number) => void;
}) {
	const [draft, set] = useState<string | null>(null);
	const text = draft ?? String(value);
	const valid = /^(?:[1-9]|1\d|2[0-5])$/.test(text);
	const commit = (n: number) => {
		set(null);
		if (n !== value) change(n);
	};
	return (
		<div className="people">
			<div className="counter">
				<button
					aria-label="One fewer"
					type="button"
					disabled={value <= 1}
					onClick={() => commit(value - 1)}
				>
					<Minus />
				</button>
				<input
					aria-label="Number of people"
					aria-invalid={!valid}
					type="text"
					required
					inputMode="numeric"
					pattern="[1-9]|1[0-9]|2[0-5]"
					title="Enter a whole number from 1 to 25"
					value={text}
					onFocus={(e) => e.target.select()}
					onChange={(e) => {
						const t = e.target.value;
						set(t);
						if (/^(?:[1-9]|1\d|2[0-5])$/.test(t)) change(Number(t));
					}}
					onBlur={() => {
						if (valid) set(null);
					}}
					onKeyDown={(e) => {
						if (e.key === "Escape") set(null);
					}}
				/>
				<button
					aria-label="One more"
					type="button"
					disabled={value >= 25}
					onClick={() => commit(value + 1)}
				>
					<Plus />
				</button>
			</div>
			{!valid && <p role="alert">Enter a whole number from 1 to 25.</p>}
		</div>
	);
}
const areas =
	"Abdullah Haroon Road|Abul Hassan Isphahani Road|Aga Khan|Airport|Akhtar Colony|Askari 4|Azizabad|Bahria Town|Bahadurabad|Baldia Town|Banaras|Bin Qasim|Boat Basin|Buffer Zone|Burns Road|Cantonment|City Centre|Clifton|DHA|Defence View|Dhoraji|Do Darya|Faisal Cantonment|Federal B Area|Gadap Town|Garden East|Garden West|Gizri|Gulberg|Gulistan-e-Johar|Gulshan-e-Hadeed|Gulshan-e-Iqbal|Gulshan-e-Maymar|Hawksbay|Hyderi|I.I. Chundrigar Road|Jamshed Quarters|Jauhar Chowrangi|KDA Scheme 1|Karsaz|Keamari|Kharadar|Khokhrapar|Korangi|Landhi|Liaquatabad|Lyari|MACHS|Malir|Malir Cantt|Manora|Memon Goth|Metroville|Model Colony|Mohammad Ali Society|Nazimabad|New Karachi|New Town|North Karachi|North Nazimabad|Nursery|Orangi Town|PECHS|PIB Colony|Port Grand|Port Qasim|Qayyumabad|Railway Quarter|Rashid Minhas|Saddar|Safoora|Scheme 33|Shah Faisal Colony|Shah Latif Town|Sharfabad|Shahrah-e-Faisal|Shaheed-e-Millat|Sher Shah|SITE|SMCHS|Soldier Bazaar|Steel Town|Super Highway|Surjani Town|Tariq Road|Teen Hatti|Tipu Sultan|Tower|University Road|Water Pump".split(
		"|",
	);
export function Area({
	value,
	change,
	origin = false,
}: {
	value?: string;
	change: (v?: string) => void;
	origin?: boolean;
}) {
	const id = useId(),
		[q, set] = useState<string | null>(null),
		[active, focus] = useState(0);
	const matches = areas.filter((a) =>
		a.toLowerCase().includes(q?.trim().toLowerCase() || ""),
	);
	const choices = [
		...(!q ? [origin ? "No preference" : "All Karachi"] : []),
		...matches,
	];
	if (
		q?.trim() &&
		!matches.some((a) => a.toLowerCase() === q.trim().toLowerCase())
	)
		choices.push(q.trim());
	function pick(a: string) {
		change(a === "All Karachi" || a === "No preference" ? undefined : a);
		set(null);
		focus(0);
	}
	const start = () => {
		set("");
		focus(0);
	};
	return (
		<div className="area-field">
			<label htmlFor={id}>{origin ? "Starting area" : "Area"}</label>
			<div className="area-control">
				<input
					type="text"
					id={id}
					role="combobox"
					autoComplete="off"
					aria-expanded={q !== null}
					aria-controls={id + "-list"}
					aria-autocomplete="list"
					aria-activedescendant={q !== null ? id + active : undefined}
					placeholder={
						q !== null
							? "Type to filter…"
							: origin
								? "No preference"
								: "All Karachi"
					}
					maxLength={40}
					value={q ?? value ?? ""}
					onFocus={start}
					onClick={() => {
						if (q === null) start();
					}}
					onChange={(e) => {
						set(e.target.value);
						focus(0);
					}}
					onBlur={() => {
						if (q?.trim()) pick(choices[active] || q.trim());
						else set(null);
					}}
					onKeyDown={(e) => {
						if (e.key === "Escape") {
							set(null);
						} else if (e.key === "Enter" && q !== null) {
							e.preventDefault();
							pick(choices[active]);
						} else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
							e.preventDefault();
							const i = Math.max(
								0,
								Math.min(
									choices.length - 1,
									active + (e.key === "ArrowDown" ? 1 : -1),
								),
							);
							focus(i);
							document
								.getElementById(id + i)
								?.scrollIntoView({ block: "nearest" });
						}
					}}
				/>
				<ChevronDown />
				{q !== null && (
					<div className="area-list" role="listbox" id={id + "-list"}>
						{choices.map((a, i) => (
							<button
								type="button"
								key={a}
								id={id + i}
								role="option"
								aria-selected={i === active}
								onPointerDown={(e) => e.preventDefault()}
								onClick={() => pick(a)}
							>
								{!areas.includes(a) && q ? "Use " : ""}
								{a}
							</button>
						))}
					</div>
				)}
			</div>
		</div>
	);
}
export function DateField({
	title,
	...props
}: React.InputHTMLAttributes<HTMLInputElement> & { title: string }) {
	return (
		<label>
			{title}
			<span className="date-control">
				<b>{dateText(String(props.value || "")) || "DD Mon 'YY"}</b>
				<CalendarDays />
				<input
					{...props}
					type="date"
					aria-label={title}
					onClick={(e) => {
						try {
							e.currentTarget.showPicker();
						} catch {}
					}}
				/>
			</span>
		</label>
	);
}
export function MapLink({ v }: { v: Venue }) {
	return v.url ? (
		<a
			className="map-link"
			target="_blank"
			rel="noreferrer"
			href={
				"https://www.google.com/maps/search/?api=1&query=" +
				encodeURIComponent(v.name + ", " + v.address + ", Karachi, Pakistan")
			}
		>
			<MapPin />
			Map
		</a>
	) : null;
}
