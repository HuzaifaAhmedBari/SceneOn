# Release and test guide

[Live app](https://sceneon-ten.vercel.app/) · [Health](https://sceneon-ten.vercel.app/api/health) · [Catalogue](https://sceneon-ten.vercel.app/api/catalogue) · [Setup and deployment](../README.md#deploy-on-vercel-with-supabase)

## Current app baseline

At the documentation review, [app revision b9cc96c](https://github.com/HuzaifaAhmedBari/SceneOn/commit/b9cc96c) served the Vercel frontend and API with Supabase storage. The public catalogue matched [data/catalogue.json](../data/catalogue.json) record for record.

| Check | Result at this revision |
| --- | --- |
| Node.js test suite | 44 passed, none failed or skipped |
| Catalogue audit | 96 priced listings, 84 distinct address strings, 396 choices |
| Listed-price comparisons | 15 arithmetic checks passed |
| Card scenarios | 25 simulated arithmetic and rejection checks passed across five comparisons |
| Chrome checks at release | Local navigation and end-to-end suites passed. The live end-to-end suite passed. Past dates were simulated for the live history layout check. |

These checks cover software behavior and data consistency. Receipt accuracy, real card redemption and live driving times remain unmeasured.

### What changed since launch

- **Planning** supports 1–25 people, private availability and spending limits, one recommendation, nearby stop changes and a full Google Maps route.
- **Pricing** uses actual menu orders at the 30th percentile by default. Manual orders and group quotes override that default. Eligible, confirmed discounts can affect estimates.
- **Agreement** is automatic for ordinary participation, with specific confirmations for tentative stops, spending overruns and card advances. A participant can opt out and rejoin.
- **History** separates current and past dates at Karachi midnight. Past plans are collapsed by default. Plan again makes a new draft. Remove from history affects only the current browser.
- **Hosting** uses Vercel and Supabase PostgreSQL. Local development uses SQLite. See [the database setup](../supabase.sql) and [the server adapter](../server/db.js).

## Local checks

From a Git checkout with Node.js 24 and dependencies installed, run the following in a terminal.

```sh
npm run verify
npm start
```

The verification command builds the app, checks types, runs lint and automated tests, and audits the data. The local server defaults to port 4173. Use a separate `DB_FILE` for test data. Run the following in a second terminal with Chrome installed.

```sh
npm run test:e2e
npm run test:navigation
```

- [End-to-end tests](../scripts/e2e.mjs) cover catalogue fallback, demo totals, attendance, receipts, invitations across browser sessions, offline recovery, quote edits, alternative venues, sharing, route links and calendar export.
- [Navigation tests](../scripts/navigation-e2e.mjs) cover browser Back, saved plans, the Karachi midnight boundary, Plan again and browser-only removal. They create groups and advance the browser clock. Use a disposable local database.
- `CHROME_CHANNEL` selects the Playwright browser channel. `BASE_URL` changes the target origin. The default is `http://localhost:4173`.

## Vercel checks

1. Confirm that the project uses [vercel.json](../vercel.json) and the intended environment’s server-only `DATABASE_URL`. Verify that `npm run build:vercel` produces both `dist/client` and `dist/function`.
2. Request `/api/health`. A successful production response includes the deployed commit and `"storage": "supabase"`. The handler checks access to both database tables. A local SQLite health response reports the revision only.
3. Compare `/api/catalogue` with the deployed revision’s JSON. Open the home page, `/demo`, `/venues` and `/split` in a fresh browser.
4. For an authorized end-to-end run, check out the deployed revision and set `BASE_URL` to the HTTPS origin without a trailing slash. Run `npm run test:e2e`. This suite creates temporary groups, checks the deployed SHA against local HEAD and exercises writes. Use a preview environment for routine changes.

## Optional Maps diagnostic

`npm run test:live` is separate from normal verification. It reads `BASE_URL`, checks the HTTPS deployment revision against `EXPECTED_SHA` or local HEAD, then checks basic catalogue shape. It deliberately stops with a blocked error before any provider requests if the Maps settings are missing.

The [probe](../scripts/live.mjs) requires `LIVE_MAPS=1`, a restricted `MAPS_SERVER_KEY` and a `MAPS_REQUEST_LIMIT` of 1–12 calls including retries. A full two-branch check needs at least five requests. Only run it with an approved spending limit. It checks two branch searches, place details and a directed route. The ordinary app opens Maps links without a provider key.

## Earlier release history

The following entries record checks at the time of each build. The hosting stack, test counts and demonstration data have since changed.

### 18 December 2026 · Menu and split release

At 04:24 PKT, local Chrome checked the five-person split, a player dropping out, receipt changes, copying, invitations across separate sessions, offline recovery, approvals and calendar export. The price tests cover two shares of Rs 1,189 plus three shares of Rs 1,439. Two controllers instead of three change the total from Rs 6,695 to Rs 6,595. The first lint pass flagged two list keys. A later API test sent an invalid attendance value and the server rejected it. After fixing the keys and the test input, 30 tests, 15 listed-price checks and 25 simulated discount checks passed. The [current coverage table](coverage.md) includes subsequent catalogue additions.

### 17 December 2026 · Launch history

Times below are local to Karachi (UTC+5).

| Evidence | Observed result |
|---|---|
| 22:21 first planner push | GitHub main matched 90a1c8d. Seventeen initial planner tests passed. |
| 22:30 group flow | GitHub matched 48098c6 after a9345e2. Local verification passed 22 tests, browser checks and the catalogue audit. |
| 22:32–22:34 first public build | Worker published. Database writes, returning sessions, real invitation between isolated browsers, offline retry, 320 px layout, budget sentinel, optional stops, offer changes, approval, export and reset passed against 48098c6. |
| 22:39 clean install | npm ci installed 39 packages, audit reported zero known vulnerabilities. Expanded to 27 automated tests. |
| 23:15 SceneOn identity | New site label and URL confirmed. Old browser sessions and links can break. Recreate any test invites. Interface review found that unselected controls also looked pressed. Changed the selector to require true and added a visual-state assertion. |
| 23:18–23:24 SceneOn release | GitHub and the production service matched 3387cf7. Live browser checks passed. Maps remained disabled. |
| 23:25–23:27 Additional public checks | Three synthetic seats and an outsider tested revocation, privacy, stale approvals and changing a confirmed Rs 3,600 total to a proposed Rs 3,750. The first direct test lost its cookie. Selecting the named session cookie fixed the test. The second run passed, including deletion. Tested the direct demo URL, keyboard submission, accessible input labels, reduced motion and catalogue at 320, 393 and 640 CSS pixels. |
| 23:33 Quote retest | The preview previously summed listed items even where an organizer had replaced a price. Now each incomplete bill separates the listed amount from each quote. The host can enter a confirmed quote in place. A 360 px local test preserved a synthetic Rs 700 gaming quote alongside the Rs 1,189 dinner listing, then verified Rs 1,900 after entering a synthetic Rs 1,200 dinner quote and reloading. |

The Rs 9,050 capped-discount example belongs to the [synthetic test fixtures](../core/demo.ts). The [current public demo](../core/outingDemo.ts) uses Karachi catalogue venues with simulated replies. See the [five-friend walkthrough](../README.md#try-it-with-five-friends).
