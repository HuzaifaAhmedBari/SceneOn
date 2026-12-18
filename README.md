# SceneOn

[Open SceneOn](https://sceneon-ten.vercel.app) · [Try the 60-second demo](https://sceneon-ten.vercel.app/demo) · [Split a bill](https://sceneon-ten.vercel.app/split) · [Karachi sources](docs/catalogue.md) · [Test and release log](docs/release.md)

Five friends can agree on dinner without telling the group how much each of them can spend. SceneOn collects private replies, compares times and costs in Karachi, and gives each person a bill for the stops they choose.

![SceneOn demo with a personal estimate and two stops](docs/sceneon.png)

## Try it

**Demo.** Save the prefilled Saturday response. The example card cuts five dinners from Rs 9,750 to Rs 7,250 because a Rs 2,500 cap limits the 30% discount. Your dinner share is Rs 1,450. Add gaming for Rs 600, then skip it or withdraw the offer. Approve, copy a safe summary or export just your stops. The names, venues and card are simulated.

**Real outing.** Choose Plan with friends, send the invitation and add your own reply. Each friend must use their own browser. Choose a branch and enter the confirmed all-in price and hours if needed. The organizer can update the quote later. Add travel buffers if joining another activity. Unresolved charges, travel and requirements prevent a lock. Everyone included approves the same revision, with private acknowledgement for flexible overruns. A new proposal preserves the previous agreement while the group reconsiders it.

**Split a bill.** Start with [five friends](https://sceneon-ten.vercel.app/split) or a blank receipt. Five burger meals at Rs 1,189 plus a three-controller hour at Rs 750 come to Rs 6,695 before unconfirmed charges. Two people owe Rs 1,189 each and three owe Rs 1,439 each. Change the participants at any stop or add separate orders. Enter each final receipt after tax, service and discounts to settle the exact amount. This calculator runs in your tab. Sharing the copied list reveals the names and amounts you entered.

**[Karachi catalogue](https://sceneon-ten.vercel.app/venues).** The December 18 source check covers 43 listings at 42 addresses. Thirty-three include per-person examples. Explore [food](docs/food.md), [activities](docs/activities.md) and [card terms](docs/offers.md). Only free museum admission met the complete-price threshold. For paid outings, listed prices are leads. Use the contact and question provided, then enter the branch's confirmed all-in quote. Two matching issuer and merchant rate/cap pairs can appear privately as potential savings for a willing attendee with the corresponding product. The five researched offers remain excluded from automatic real checkout. [Coverage](docs/coverage.md) · [Price checks](docs/pricing.md) · [Scoring and constraints](docs/optimizer.md)

## Run locally

Use Node 24 and a Git checkout. Install Chrome for browser tests. There is no account or paid integration requirement for the default flow.

```sh
npm ci
npm run verify
npm start
```

Open http://localhost:4173. The server creates an ignored SQLite file and applies [the migration](drizzle/0000_groups.sql) on startup. Set DB_FILE for a separate database. The catalogue is a build-time seed and demo records are created per session. Rebuild after edits. In a second terminal run the following checks.

```sh
npm run test:e2e
npm run audit:data
```

Use CHROME_CHANNEL to change the test browser. For deployed checks set BASE_URL to the HTTPS origin without a trailing slash. Run npm run test:live to check the deployed commit and catalogue. Its second part intentionally fails closed until LIVE_MAPS=1, MAPS_SERVER_KEY and MAPS_REQUEST_LIMIT are set. This separate server-side diagnostic accepts 1–12 calls including retries. A full two-branch probe needs at least five requests. Configure billing, quotas, key restrictions and alerts before enabling it. No Maps credentials are shipped. [Google Text Search](https://developers.google.com/maps/documentation/places/web-service/text-search), [Place Details](https://developers.google.com/maps/documentation/places/web-service/place-details), [route matrix](https://developers.google.com/maps/documentation/routes/compute_route_matrix) and [data policies](https://developers.google.com/maps/documentation/places/web-service/policies) govern that experiment. The app opens [Google directions links](https://developers.google.com/maps/documentation/urls/get-started) and labels the fictional route illustration.

## Privacy and deployment

```text
Anonymous browser → HttpOnly cookie → membership check
                                     ↓
                   private group document in D1
                                     ↓
                     server scheduling and splits
                                     ↓
   shared stops, counts and totals + this session's reply and share
```

React and Vite build the interface. A Worker serves the app and same-origin API. Only server code has the D1 binding. D1 stores one private document per group with atomic compare-and-swap updates. The API checks the hashed browser session and group membership on every read and write. Clients poll every 3.5 seconds while visible. There are no client database credentials, public change feeds or third-party analytics. Invite secrets travel in the fragment and are removed from the address after joining. Never share your browser profile. Group totals and small attendance changes can still reveal information by inference.

Real groups expire after 65 days, demos after two hours. Reads deny expired rows and incoming traffic cleans them up. The organizer can delete the group. Friends can leave and remove their response. The browser keeps a last-group ID for convenience. Server logs should never record API bodies, invite fragments, cookies or private evidence.

### Vercel

Import this repository from GitHub using the root directory and leave the build settings in vercel.json. A single npm ci installs the locked dependencies. Run npm run build:vercel to generate the static site and three dependency-free edge handlers in .vercel/output. Direct links to /demo, /venues and /split load the app.

The functions built from server/vercel.js connect to the existing SceneOn Worker over HTTPS. Keep the Worker running. It owns the catalogue, limits, group data and calculations. No database key is needed on Vercel. Each domain has its own browser sessions. Continue existing outings on the domain where you joined. Only the SceneOn session cookie is forwarded. The Worker may see multiple visitors sharing a Vercel egress IP for rate limiting.

After deployment, /api/health returns the Vercel Git SHA in revision and the Worker SHA in backendRevision. Check both releases when changing the API. Set BASE_URL to the Vercel production origin and run npm run test:e2e to verify group access and pricing.

### Worker and D1

For publishing, build a clean, pushed SHA and verify it locally. The deployment package contains the self-contained ES module at dist/server/index.js, the ordered drizzle migration and a Sites hosting manifest with the D1 binding DB. The private .hosting checkout is separate from this repo. Run node scripts/stage.mjs after a passing test report, package with scripts/package-site.mjs in that checkout, validate the Worker and publish. Confirm /api/health reports the exact GitHub SHA and rerun browser tests against the public origin. Roll back to a compatible previously verified Worker if necessary. Never roll back by deleting active group data. See [release notes](docs/release.md).

## Design and credits

The main interface uses deep plum (#261832) for text and primary actions, red-orange (#C63B18) for emphasis, and lime (#D4F376) for selected states and savings. Warm paper and white provide neutral surfaces. A Karachi rooftop illustration and itemized receipt connect the outing to its cost.

Codex implemented the interface, planner, tests and source checks with AI assistance. The rooftop illustration was generated for SceneOn. DM Sans and Bricolage Grotesque are bundled via Fontsource. Icons are from Lucide. No pilot, receipt, human review or merchant partnership is implied.
