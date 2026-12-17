import leads from "../data/offers.json" with { type: "json" };
import type { Reply, Plan } from "../core/types.ts";
import { rate } from "../core/money.ts";

// A private counterfactual, outside the planner and approval calculation.
export function potential(p: Plan, me?: Reply, now = Date.now()) {
	const stop = p.stops[0];
	if (
		!me?.card?.willing ||
		!stop.ids.includes(me.id) ||
		stop.venue.activity !== "Dinner"
	)
		return;
	const card = me.card;
	const lead = leads.find(
		(l) =>
			l.status === "potential" &&
			l.branches.includes(stop.venue.id) &&
			l.bank === card.bank &&
			l.product.toLowerCase() === card.product.trim().toLowerCase() &&
			l.issuerBps &&
			l.issuerBps === l.merchantBps &&
			l.issuerCapPaisa === l.merchantCapPaisa &&
			Date.parse(l.checkedAt) <= now &&
			now - Date.parse(l.checkedAt) <= 7 * 86400000 &&
			Date.parse(l.through) + 86400000 > now + 18000000 &&
			Date.parse(p.date) + stop.end * 60000 <= Date.parse(l.through) + 86400000,
	);
	if (!lead?.issuerBps) return;
	const amount = stop.full;
	return {
		percent: lead.issuerBps / 100,
		cap: lead.issuerCapPaisa,
		bank: lead.bank,
		product: lead.product,
		source: lead.issuerUrl,
		merchant: lead.merchantUrl,
		checked: lead.checkedAt.slice(0, 10),
		through: lead.through,
		scope: lead.scope,
		issues: lead.issues,
		advance: amount,
		ceiling:
			amount === null
				? null
				: Math.min(lead.issuerCapPaisa, rate(amount, lead.issuerBps)),
	};
}
