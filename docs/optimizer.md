# How SceneOn chooses a plan

The [planner](../core/planner.ts) compares candidate itineraries. The [API](../server/api.ts) returns **one main recommendation** with alternatives for individual stops. It sends each person their own share and reply, with group totals, names and counts. The five-person demo also shows a sample breakdown for all five friends.

## Scheduling and travel

An outing has one main activity and up to two extras. The form accepts 1–25 people and one to seven consecutive dates from today through 60 days ahead. Times are local to Karachi. The planner counts minutes from midnight on the outing date and can handle stops after midnight.

- Candidate times include the requested start, opening time, availability boundaries and half-hour intervals for the main stop. The planner tests whether the entire stop fits. Explicit date exceptions take priority over supplied hours, then regular hours from a source check no more than 14 days old. Unknown hours can produce a warning.
- **Available from** includes the trip from a specified starting area. With no starting area, the person can join at the venue from that time. **Leave by** limits the end of attendance. The current form supplies no separate return-trip duration, so a **Home by** time alone cannot guarantee arrival home.
- **Interested**, **Maybe** and **Skip** affect participation. Maybe counts at half weight and needs confirmation. A person can join later or skip one activity. Their trip to the next stop starts from the last stop they personally attended.
- Driving estimates use approximate venue or neighbourhood points. The model multiplies straight-line distance by 1.3, assumes 18 km/h, adds five minutes for parking and rounds up to the next five minutes. Different sites take at least ten minutes. Matching site IDs allow zero travel. An unknown personal connection reserves 30 minutes.

The main stop must match the chosen area or branch. Later stops can be in nearby areas. The [travel model](../core/travel.ts) uses rounded starting points adapted from [pak-geodata](https://github.com/sohaibbinmohsin/pak-geodata/blob/main/data/areas/sindh/karachi.json), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). A point represents a neighbourhood or landmark. Use Google Maps to check the actual route and traffic.

## How recommendations are ranked

Strict and custom ceilings use the full estimated cost before conditional savings. If a main stop would exceed a hard ceiling for someone ready to attend it, the planner rejects that option. A person may instead skip an unaffordable optional stop. A flexible budget permits a higher proposal with explicit consent.

The planner compares candidates in this order.

1. Maximize the number of people at the main stop, then the number of activities included, then total attendance across stops.
2. Prefer plans that can be agreed after consent and have a numeric total. A numeric total can still be an estimate.
3. Prefer shorter trips. The journey comparison adds up inter-stop minutes and a penalty of up to ten minutes proportional to the share of participants above their preferred spend. It then favors more stops in the main area.
4. Compare the weighted score below. Ties favor a start closer to the requested time, a lower group total, an earlier date and start, then the main venue ID.

| Maximum points | What the score measures |
| ---: | --- |
| 30 | Main-stop attendance as a fraction of expected participants |
| 25 | Mean budget fit. Full credit within budget, half the ratio of budget to cost if over, zero for an unknown cost. |
| 20 | Share of requested activities served, weighting Interested as 1, Maybe as 0.5 and Skip as 0 |
| 15 | Travel score of `max(0, 1 − (median + longest) / 480)` for positive personal travel totals in minutes. Unknown transfers contribute 120 minutes for this score only. |
| 10 | Average stop reliability. A numeric total contributes 0.70, otherwise a fresh listing contributes 0.35. Known hours add 0.30. |

The search is bounded. For a single extra and up to five respondents it explores up to 64 leading routes per stage, otherwise 16, keeping early finishes as well. Larger groups use selected attendance combinations. If two extras do not both fit, the planner also tests their reverse order. A missing stop gets an explanation about venue choice, interest, time, hours or spending. The search can miss a globally optimal combination.

## Changing one stop

The host can select **Change this stop** in the itinerary. The API offers up to 12 other priced venues for the same activity. It sorts by estimated minutes from the old venue and between the surrounding stops, then price. The first and last stops show travel estimates only for neighbours that exist.

The host can select a different order before applying the change. The server checks the revised plan against the chosen date, other stops and participant constraints. If it fits, it recalculates the itinerary, attendance and bill. A changed plan can require specific confirmations again.

## Prices, approval and sharing

- A [branch quote or selected order](pricing.md) takes precedence over the 30th-percentile default. A quote applies to that group and branch only. A [confirmed matching card](offers.md) can reduce an eligible listed dinner estimate. Transport and tips are outside the estimate.
- Amounts are calculated in integer paisa. The planner allocates savings to eligible spend and reconciles rounding remainders. The separate [splitter](../core/split.ts) divides each receipt equally among its selected participants, assigning remaining paisa in seat order.
- A fitting plan includes participants by default. Going over a preferred budget, attending tentative stops or advancing the card payment needs explicit approval. The group reaches **Plan agreed** when all expected replies are in and everyone included has approved. People can opt out of the whole plan and rejoin.
- **View route** opens Google Maps with the first stop as origin, intermediate stops as waypoints and the last stop as destination. A single stop opens directions to that venue. The shared summary includes times, attendance counts, individual Maps links and the group estimate. Private budgets and personal shares are omitted.

## Reproduce the checks

Run `node --test --test-isolation=none tests/planner.test.ts` from the repository root. [Planner tests](../tests/planner.test.ts) exercise synthetic cases as well as catalogue prices. The synthetic fixtures in [core/demo.ts](../core/demo.ts) are separate from the [public outing demo](../core/outingDemo.ts). See [release checks](release.md) for browser coverage.
