# Karachi coverage

[Browse venues](https://sceneon-ten.vercel.app/venues) · [Source ledger](catalogue.md) · [Pricing checks](pricing.md)

The catalogue dated **18 December 2026** has **96 listings**, **84 distinct address strings**, **31 venue areas** and **396 priced choices**. All 96 listings have at least one price, including free admission. The published catalogue matched the [repository data](../data/catalogue.json) at app revision `b9cc96c`.

| Category | Listings | Priced choices | Listings with regular hours |
| --- | ---: | ---: | ---: |
| Dinner | 31 | 126 | 21 |
| Coffee | 20 | 126 | 11 |
| Dessert | 33 | 124 | 6 |
| Gaming | 9 | 17 | 7 |
| Other activities | 3 | 3 | 1 |
| **Total** | **96** | **396** | **46** |

## How to read these figures

- A **listing** is one catalogue ID. Café Nu, for instance, has dinner, coffee and dessert listings at the same address. Nando’s has separate dinner and dessert listings for five branches. Several businesses may also share a broad address.
- A **priced choice** is one entry in a listing’s `items` array. A meal with a burger and drink counts once. A chain order repeated at five locations counts five times. The 22 additional shared, conditional or alternative activity rates in `rates` are counted separately.
- **Regular hours** count records with a stored `hours` interval. Two further listings have date-specific schedules for December 2026. Hours can be unknown, out of date or overridden by holiday exceptions. Check with the branch.
- The [area picker](../src/controls.tsx) offers 90 starting or search areas. Only 31 distinct `area` values occur in the venue catalogue. Being able to choose a starting area does not guarantee a venue there.

## What the app can estimate

**Prices.** The [food and drink guide](food.md) covers 376 orders across 84 listings. The [activities guide](activities.md) covers 20 choices across 12 listings. Free admission to the State Bank Museum is the only record marked as including every charge. Paid outings can use listed estimates or optional all-in quotes.

**Card savings.** Five comparisons include two matching rate and cap pairs. Seven additional bank listings offer information only. See [card terms](offers.md) for confirmation requirements and expiry dates.

**Travel.** The planner estimates time between stops using local coordinates. Google Maps opens the route on request. The app does not fetch live traffic, ratings or branch inventory. An unknown connection gets a 30-minute planning allowance.

## Evidence limits

The audit checks listed amounts and simulated discounts. There are no comparable customer receipts in the dataset, so final-bill accuracy remains unmeasured. A proposed [pilot](pilot.md) describes how to collect evidence with consent.

The initial provider experiment made zero paid requests. No live Places or route-matrix quality metrics are available. The separate [provider diagnostic](release.md#optional-maps-diagnostic) is unnecessary for normal planning.
