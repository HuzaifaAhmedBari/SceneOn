# SceneOn

[Open SceneOn](https://sceneon-ten.vercel.app) · [Try the 60-second demo](https://sceneon-ten.vercel.app/demo) · [Split a bill](https://sceneon-ten.vercel.app/split) · [Karachi sources](docs/catalogue.md) · [Test and release log](docs/release.md)

Five friends can agree on dinner without telling the group how much each of them can spend. SceneOn collects private replies, compares times and costs in Karachi, and gives each person a bill for the stops they choose.


## Try it

**Demo.** Join four sample friends for Kababjees Do Darya, Panda Gaming Zone and Soft Swirl in DHA. Before card savings the listed order is Rs 1,729 per participant joining all three stops. The demo assumes one guest confirms the Bank AL Habib Visa Signature Debit offer for the dinner order. Toggle it off to compare. Maps, menu sources and estimates use real listings. Replies and card eligibility are simulated.

**Real outing.** Plan for 1–25 people. Choose a time, area and activity. Share the short invite privately. Each friend joins from a separate browser. Prices start with listed amounts, with optional all-in quotes. Strict caps use the full amount before discounts. Eligible Bank AL Habib cardholders can confirm a matching Kababjees offer before applying it to an estimate. Review the bill, itinerary and sharing tools separately. Check final charges and timing with each venue.

**Split a bill.** Start with [five friends](https://sceneon-ten.vercel.app/split) or a blank receipt. Five burger meals at Rs 1,189 plus a three-controller hour at Rs 750 come to Rs 6,695 before unconfirmed charges. Two people owe Rs 1,189 each and three owe Rs 1,439 each. Change the participants at any stop or add separate orders. Enter each final receipt after tax, service and discounts to settle the exact amount. This calculator runs in your tab. Sharing the copied list reveals the names and amounts you entered.

**[Karachi catalogue](https://sceneon-ten.vercel.app/venues).** The December 18 source check covers 96 priced listings in 31 areas, with 396 orders and activities. Chain and delivery menus are estimates. Check local prices and branch availability before leaving. Explore [food](docs/food.md), [activities](docs/activities.md) and [card terms](docs/offers.md). Only free museum admission met the complete-price threshold. For paid outings, listed prices are leads. Use the contact and question provided, then enter the branch's confirmed all-in quote. Two matching issuer and merchant rate/cap pairs can appear privately as potential savings for a willing attendee with the corresponding product. Additional bank listings for Xander’s, Del Frio, Espresso and Nando’s show caps and expiry dates without reducing estimates. No payment is processed. [Coverage](docs/coverage.md) · [Price checks](docs/pricing.md) · [Scoring and constraints](docs/optimizer.md)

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

Vercel builds the Vite frontend and bundles the server API with npm run build:vercel. Only production functions use DATABASE_URL. Use a dedicated Supabase transaction pooler login with the permissions in [supabase.sql](supabase.sql) and the public Supabase root certificate. Keep credentials in Vercel Secrets. The app does not use the Supabase Data API. Local development uses SQLite.

Membership is checked against a hashed, HttpOnly browser session. Invite tokens are kept in URL fragments. The group row is updated atomically against its revision. Groups expire after 65 days, demos after two hours. Owners can delete groups. Participants can remove their own responses. Shared totals can reveal individual amounts in small groups.

The health endpoint checks database access and reports the Git revision. Verify a new release by creating, reading and deleting an isolated test plan. Set BASE_URL to the production origin for deployed browser checks.

## Design and credits

The main interface uses deep plum (#261832) for text and primary actions, red-orange (#C63B18) for emphasis, and lime (#D4F376) for selected states and savings. Warm paper and white provide neutral surfaces. A Karachi rooftop illustration and itemized receipt connect the outing to its cost.

Codex implemented the interface, planner, tests and source checks with AI assistance. The rooftop illustration was generated for SceneOn. DM Sans and Bricolage Grotesque are bundled via Fontsource. Icons are from Lucide. No pilot, receipt, human review or merchant partnership is implied.

Your plans lists active outings in this browser after a membership check. Only group IDs are stored in the local list. The session cookie is required to reopen them. Leaving a group removes its entry. There is no account sync.

The host can change an individual stop from the itinerary. Nearby options show menu prices and estimated driving times. Changing a stop recalculates everyone’s share. Approval is automatic by default. Participants still confirm spending above their preferred budget, tentative attendance or covering a card payment. Changes that cannot fit the current time or hard spending limits are rejected.
