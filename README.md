# SceneOn

**Plan a night out in Karachi without asking anyone to post their budget in the group chat.**

SceneOn is a web app for 1–25 people. Friends use one invite link to say when they’re free, what they’d like to do and how much they can spend. SceneOn suggests an itinerary and shows each person an estimate for the stops they’ll join. No account or app installation is required.

[Open SceneOn](https://sceneon-ten.vercel.app/) · [Try the 60-second demo](https://sceneon-ten.vercel.app/demo) · [Browse Karachi venues](https://sceneon-ten.vercel.app/venues) · [Split a bill](https://sceneon-ten.vercel.app/split)

[How it works](#how-it-works) · [Data and privacy](#data-and-privacy) · [Run locally](#run-locally) · [Deploy](#deploy-on-vercel-with-supabase) · [Design and credits](#design-and-credits)

## What SceneOn does for you

- **Organizing the outing?** Propose dates and activities, collect private replies and share one plan with times, a route and a group estimate.
- **Joining friends?** Set a spending limit, choose which stops to join and see your own share. You can sit out the plan, keep viewing it and rejoin later.
- **Settling up?** Enter the final receipt for each stop in the separate bill splitter. Only the people who joined that stop share its cost.

### Try it with five friends

In the [demo](https://sceneon-ten.vercel.app/demo), join four sample friends for dinner at Kababjees Do Darya, gaming at Panda Gaming Zone and dessert at Soft Swirl. Keep the default choices to start, then switch off gaming. Your estimate drops by **Rs 250**. The other players still pay for their own gaming sessions.

| Your stops | Dinner | Gaming | Dessert | Your estimate |
| --- | ---: | ---: | ---: | ---: |
| All three | Rs 951.20 | Rs 250 | Rs 290 | **Rs 1,491.20** |
| Dinner and dessert | Rs 951.20 | — | Rs 290 | **Rs 1,241.20** |

The demo uses listed Karachi prices and simulated replies. It assumes a friend confirms a 20% dinner discount. Switch off the offer and the full three-stop estimate becomes **Rs 1,729**. Final charges depend on the venue.

## How it works

1. **Make a plan.** Choose one main activity and up to two more. Pick a date or a range of up to seven days, a preferred start time and, optionally, an area or branch.
2. **Invite friends.** Share the link privately through WhatsApp, copy it or use your device’s share menu. Each person replies in their own browser and chooses a spending limit.
3. **Review the suggestion.** SceneOn compares attendance, timing, spending limits and travel between stops. It explains when an activity won’t fit. The host can swap a stop, compare nearby prices and travel estimates, or enter a confirmed quote. The schedule and shares update together.
4. **Agree and share.** Participants are included by default when the plan fits. Spending above a preference, tentative attendance and advancing a card payment require confirmation. Review **Bill**, **Itinerary** and **Share** to see the costs, open the full route in Google Maps, copy the plan or export a personal calendar file. Group agreement doesn’t reserve a venue.
5. **Plan again.** Today’s and upcoming outings appear under **Your plans**. After an outing’s date passes in Karachi, find it under **Past plans**. Select **Plan again** for an editable draft on the next occurrence of the same weekday. It reuses the group size, activities, preferred time and available main branch. Friends reply again, and previous quotes and approvals stay with the old plan.

### Choose a spending limit

| Setting | What happens if you prefer to spend Rs 2,000 |
| --- | --- |
| **Strict** | The planner keeps your estimate within Rs 2,000. |
| **Custom** | You can set a higher ceiling, such as Rs 2,400. You still confirm anything over Rs 2,000. |
| **Flexible** | You can review suggestions above Rs 2,000 without setting a maximum. You decide whether to accept. |

### How estimates work

SceneOn uses a confirmed group quote first, then a chosen menu order. Otherwise it sorts the branch’s listed choices by price and picks the **30th percentile**. With eight choices, that means the third cheapest actual order. You can see the order behind the estimate. Strict limits use the price before conditional savings.

The planner estimates driving time from local area and venue coordinates. Check traffic, opening hours and final charges before leaving. For exact splits after the outing, use [the bill splitter](https://sceneon-ten.vercel.app/split). It runs in the current tab and divides each receipt down to the last paisa.

[How plans are ranked](docs/optimizer.md) · [Pricing examples](docs/pricing.md) · [Card eligibility](docs/offers.md)

## Data and privacy

### Karachi catalogue

The [catalogue](data/catalogue.json) contains **96 priced listings** across **31 areas**, with **84 distinct addresses as written** and **396 menu orders, tickets or activity rates**. One place can have several listings, such as dinner and dessert. A chain menu can appear at multiple branches. The area picker offers 90 choices because a trip can start in a neighbourhood that has no listed venue.

| Category | Listings | Priced choices |
| --- | ---: | ---: |
| Dinner | 31 | 126 |
| Coffee | 20 | 126 |
| Dessert | 33 | 124 |
| Gaming | 9 | 17 |
| Other activities | 3 | 3 |
| **Total** | **96** | **396** |

The source records are dated **18 December 2026**. Published menus and delivery prices can differ from a final bill. Only the State Bank Museum’s free admission is marked as including all charges. Paid stops can use listed estimates without a quote.

Of five bank and merchant comparisons, two Kababjees card products have matching rates and caps. A willing cardholder must confirm eligibility before an offer can reduce a group estimate. Seven additional bank listings are informational. SceneOn does not accept payments or verify cards with a bank.

[Coverage and counting rules](docs/coverage.md) · [Source ledger](docs/catalogue.md) · [Food and drinks](docs/food.md) · [Games and activities](docs/activities.md)

### What gets stored

| Where | What it holds |
| --- | --- |
| Your browser | Group IDs, a theme preference and a session cookie that identifies your seat. History is specific to this browser. **Remove from history** forgets the entry here and leaves the group intact. |
| Group database | Setup, participant replies, approvals and plan changes. Real groups expire 65 days after creation. Demo groups expire after two hours. |
| Bill splitter | Names, attendance and receipts in the open tab. Copying the split includes names and amounts. |

Friends can see nicknames, attendance counts, stops and group totals. Each person receives their own budget and share privately. Small groups may still be able to infer individual costs. Keep invite links private. Participants can leave and the host can delete the group.

## Run locally

Use **Node.js 24**, npm and a Git checkout. Local development uses SQLite and needs no Supabase or Google Maps credentials.

```sh
git clone https://github.com/HuzaifaAhmedBari/SceneOn.git
cd SceneOn
npm ci
npm run build
npm start
```

Open [localhost:4173](http://localhost:4173). The server applies the [SQLite schema](drizzle/0000_groups.sql) and creates an ignored `private.sqlite` file. Set `DB_FILE` or `PORT` to change those defaults. Rebuild after edits, or use `npm run dev` to build and start together.

| Check | Command |
| --- | --- |
| Build, type checking, lint, automated tests and data audit | `npm run verify` |
| Catalogue counts and pricing checks only | `npm run audit:data` |
| Chrome checks with the local server running | `npm run test:e2e` and `npm run test:navigation` |

Run browser checks from a second terminal with Chrome installed. Use a disposable local database for navigation tests. See the [release and test guide](docs/release.md) for deployment checks and the optional Maps diagnostic.

## Deploy on Vercel with Supabase

1. Create a Supabase project and a dedicated PostgreSQL login named `sceneon_app` with a generated password. Run [supabase.sql](supabase.sql) once as the database owner to create the schema, tables and access policies.
2. Import the repository into Vercel. Set `DATABASE_URL` in the server environment to the Supabase transaction pooler connection string for that login. Keep credentials out of Git and browser variables. Use a separate database for previews if you enable them.
3. Deploy from the repository root. [vercel.json](vercel.json) runs `npm run build:vercel`, serves `dist/client` and includes the server bundle from `dist/function`. The API connects directly to PostgreSQL over TLS.
4. Check [production health](https://sceneon-ten.vercel.app/api/health) or the equivalent path on your deployment. Look for the deployed Git revision and `"storage": "supabase"`. Check `/api/catalogue` and try the demo in a fresh browser.

## Design and credits

SceneOn uses deep plum (`#261832`) for its primary light-theme controls, red-orange (`#C63B18`) for emphasis and lime (`#D4F376`) for selections and savings. It follows the device theme initially and offers a one-click toggle. The bill, route and sharing controls are separated so friends can check one decision at a time on a phone.

- **Type and icons** — [Bricolage Grotesque](https://fontsource.org/fonts/bricolage-grotesque) and [DM Sans](https://fontsource.org/fonts/dm-sans) via Fontsource, with [Lucide](https://lucide.dev/) icons.
- **Illustration and development** — The rooftop illustration was generated for SceneOn. Codex assisted with research, implementation, interface design, testing and documentation.
- **Location data** — Approximate starting points adapted from [pak-geodata](https://github.com/sohaibbinmohsin/pak-geodata/blob/main/data/areas/sindh/karachi.json), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- **Prices and offers** — Venue, menu and bank sources are credited in the [source ledger](docs/catalogue.md). Listings do not imply a commercial partnership.
