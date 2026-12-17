import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
const db = new DatabaseSync(process.env.DB_FILE || "private.sqlite");
db.exec(readFileSync("drizzle/0000_groups.sql", "utf8"));
const DB = {
	prepare(sql) {
		const st = db.prepare(sql);
		return {
			bind(...args) {
				return {
					first: async () => st.get(...args),
					run: async () => ({ meta: st.run(...args) }),
				};
			},
		};
	},
};
let cached, tag;
createServer(async (req, res) => {
	try {
		const stamp = readFileSync("dist/build-id", "utf8");
		if (tag !== stamp) {
			cached = await import(
				pathToFileURL(resolve("dist/server/index.js")).href + "?v=" + stamp
			);
			tag = stamp;
		}
		const chunks = [];
		for await (const b of req) {
			chunks.push(b);
			if (Buffer.concat(chunks).length > 16384) {
				res.writeHead(413);
				res.end();
				return;
			}
		}
		const request = new Request("http://" + req.headers.host + req.url, {
			method: req.method,
			headers: req.headers,
			body: chunks.length ? Buffer.concat(chunks) : undefined,
		});
		const reply = await cached.default.fetch(request, { DB, local: true });
		res.writeHead(reply.status, Object.fromEntries(reply.headers));
		res.end(Buffer.from(await reply.arrayBuffer()));
	} catch (e) {
		console.error(e.name);
		res.writeHead(500);
		res.end();
	}
}).listen(Number(process.env.PORT || 4173), "127.0.0.1", () =>
	console.log("Local: http://localhost:" + (process.env.PORT || 4173)),
);
