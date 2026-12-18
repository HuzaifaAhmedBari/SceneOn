import ca from "./supabase-ca.js";
import postgres from "postgres";

let pool;
export function database() {
	if (!process.env.DATABASE_URL) throw new Error("Missing Supabase connection");
	if (!pool)
		pool = postgres(process.env.DATABASE_URL, {
			prepare: false,
			max: 2,
			ssl: { ca, rejectUnauthorized: true },
			idle_timeout: 15,
			connect_timeout: 7,
			onnotice: () => {},
		});
	return pool;
}

// The statements come exclusively from the server. Bind all request data as values.
export const storage = {
	prepare(statement) {
		let n = 0;
		const query =
			statement
				.replace(
					"json_extract(payload,'$.invite')",
					"(payload::jsonb->>'invite')",
				)
				.replace("INSERT OR IGNORE", "INSERT")
				.replace("count=count+1", "count=limits.count+1")
				.replace(/\b(outings|limits)\b(?!\.)/g, "sceneon.$1")
				.replace(/\?/g, () => "$" + ++n) +
			(statement.startsWith("INSERT OR IGNORE")
				? " ON CONFLICT DO NOTHING"
				: "");
		return {
			bind(...values) {
				const run = () => database().unsafe(query, values);
				return {
					first: async () => (await run())[0],
					run: async () => ({ meta: { changes: (await run()).count } }),
				};
			},
		};
	},
};
