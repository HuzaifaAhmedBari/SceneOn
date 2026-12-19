# How the plan and bill are chosen

The server calculates a fresh recommendation from the supplied date, responses and catalogue. The full result contains private fields. Only the server projection may leave the server. It strips IDs, the payer, the score and everyone else's shares. A private share contains the amount due at each stop, full exposure, transfer estimates and any confirmation needed. Group totals can imply the price of a publicly listed item, so the product makes no claim that attendance or common menu prices are secret.

## Driving estimates

The planner reserves the travel time shown on each leg. Neighbourhood centres approximate the starting and ending areas. The estimator multiplies their straight-line separation by 1.3, uses an assumed speed of 18 km/h, adds five minutes for parking and rounds up to five minutes. It reserves at least ten minutes between venues and zero within a shared site. These are planning assumptions. Check traffic in Google Maps before leaving. After activity and attendance coverage, the planner minimizes driving time with up to ten minutes of penalty in proportion to the share of people over their flexible budget. Strict limits remain mandatory.

## Scheduling

All times are minutes from midnight on the outing date in Asia/Karachi. Times beyond 1440 refer to the following day. Exact availability starts, latest feasible starts, venue opening, preferred time and a 30-minute anchor grid generate candidates. A real plan cannot start in the past. A date-specific closure overrides regular hours. The planner considers overnight service from both the current and preceding business day.

Only people with an explicit window can attend. “Maybe” has half the preference weight of “yes” and stays tentative through the proposal. Approval requires acknowledging that stop. Skipping a stop adds zero to a person's bill. A late participant may join at a later stop, and a returning participant travels from the last stop they personally attended. The planner checks each person's own window, home-by deadline and return allowance. An unresolved private requirement or missing return allowance for a home-by deadline keeps the proposal open.

When someone supplies a starting area, their first availability window includes the journey to the first stop they attend. An explicit directed duration takes precedence over the neighbourhood estimate. Without a starting area, the window begins at the venue. An unknown route or unrecognised starting area reserves 30 minutes and triggers a warning. Personal estimates stay private. Travel and tips are excluded from the budget.

The origin estimates in [core/travel.ts](../core/travel.ts) include rounded neighbourhood and nearby landmark points adapted from [pak-geodata](https://github.com/sohaibbinmohsin/pak-geodata/blob/main/data/areas/sindh/karachi.json). The adapted origin data is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Long roads and large districts use a representative point. The main stop must match the selected area or branch. Later stops may be in nearby areas.

## Search and ranking

The main proposal prioritizes attendance at the first venue, then the number of selected activities and participating guests across stops. When both extras cannot fit in the selected order, the search also tries the reverse order. A missing activity gets a reason based on the remaining time, venue hours, interest and spending limits. A shared venue identifier removes the inter-stop travel allowance.

A strict or custom ceiling applies to the full cost without a conditional discount. If any available anchor guest cannot afford that price, the anchor candidate is rejected for everyone. An optional stop may instead be skipped. A missing price carries no affordability credit. Prices are estimates until the group provides a quote.

Within each date the planner considers all non-empty subsets of up to five available optional attendees for a retained start. It prunes smaller subsets for the last stop when all candidates already attend, every new trip costs the same time, nobody has previous travel, and no affordability score can fall. For larger groups it tries the full set, a set with known connections and no unresolved needs, and single omissions. It drops repeat optional start times when the same people and hours status remain available. Search continues from the best 64 options for a single add-on with up to five respondents, otherwise 16. It also keeps an early finish for each stop count. Each stage retains up to 64 prior and 64 extended options. This bounded search can miss a global optimum, especially across several activities, and prefers the selected order when it fits.

After comparing attendance and activity coverage, compare whether the plan can lock after consent, then price completeness. Within that pool the weighted score uses these components.

| Points | Calculation |
| --- | --- |
| 30 | Count at the anchor divided by the expected group size |
| 25 | Mean over participants of 1 at or below preference, half of preferred spend divided by due if over, or 0 if unknown |
| 20 | Served requests divided by requested activities, with yes worth 1, maybe 0.5 and skip 0 |
| 15 | One minus the average of median and worst positive personal transit divided by 240 minutes, floored at 0. Unknown transfers count as 120 minutes for ranking only. |
| 10 | Mean over stops of 0.70 for all-in prices or 0.35 for fresh menu leads, plus 0.30 for known hours. Unavailable ratings are neutral. |

Ties favor proximity to the requested start, lower total, earlier date, earlier start, then branch ID. Stable input order resolves any remaining ties. Alternatives retain the same anchor count. The list gives priority to a different activity combination and can show another date, a shift of an hour or more, or at least 10% savings for identical attendance. It returns at most three plans. A shorter outing can cost less because it includes fewer stops.

## Money and provenance

The internal unit is one paisa. Basis-point products use integer arithmetic with half-up rounding once per bill component. Card comparisons use each payment method's final charge after tax and service. Eligible spend, excluded spend, service, tax and shared fees remain separate. Discount shares follow eligible spend only. Remainders go to the largest fractional parts, breaking ties in stable input order. The code checks that shares reconcile to the bill. A lane or package helper rounds both required capacity and time blocks up before adding per-person fees. It is tested independently. The planner uses a fixed order per attendee. The separate bill splitter accepts shared charges, including the standard one-hour console rate for one through four controllers. It divides each receipt between its participants in integer paisa, with equal remainders assigned in seat order. Every bill must have an amount and at least one participant. Changing attendance or group size preserves receipt amounts and recalculates the shares. Changing the price source or menu item clears only the affected receipt. Use separate charges for different orders. The split stays in browser memory, outside the private group.

A dated, current menu with explicitly included charges can supply a complete price. The checkout never assumes that an incomplete menu includes tax. A host can provide a private group's all-in per-person quote, tied to its named branch, including for optional stops. This stays marked as a group quote and never updates the catalogue. For this fixed item, the undiscounted amount is also the high case. A variable basket without a defensible all-in amount remains incomplete. No receipt-level estimate accuracy follows from these arithmetic tests.

An eligible Bank AL Habib card can reduce a dinner estimate only with matching bank and venue rates and caps, participation and explicit confirmation. Bank-only listings never reduce the bill.

## Reproduction

Run `node --test --test-isolation=none tests/planner.test.ts` with Node 24. The suite checks the hand-calculated section 7 values, including the Rs 2,500 cap and reversible Rs 2,050 to Rs 1,450 transition. It tests one extra minute of transit and home travel, a Rs 50 versus Rs 800 overrun, exact minimums, a fee reversing the preferred payment, midnight expiry, an all-in group quote against an incomplete menu, and residual paisa. A small independent minute-by-minute and subset search compares maximum feasible attendance and served requests on four three-person windows with generous budgets. This limited reference test does not establish exhaustive optimality for larger groups.
