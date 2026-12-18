# SceneOn release ledger

## December 18 · Menu and split release

At 04:24 PKT, local Chrome checked the five-person split, a player dropping out, receipt changes, copying, invitations across separate sessions, offline recovery, approvals and calendar export. The price tests cover two shares of Rs 1,189 plus three shares of Rs 1,439. Two controllers instead of three change the total from Rs 6,695 to Rs 6,595. The first lint pass flagged two list keys. A later API test sent an invalid attendance value and the server rejected it. After fixing the keys and the test input, 30 tests, 15 listed-price checks and 25 simulated discount checks passed. See [coverage](coverage.md) for the limits and [source revision](catalogue.md) for the dataset.

## December 17 · Launch history

Times are Karachi local time, UTC+5, December 17, 2026. [Public app](https://sceneon.shibi-4474.chatgpt.site) · [Live identifier](https://sceneon.shibi-4474.chatgpt.site/api/health) · [Repository](https://github.com/HuzaifaAhmedBari/SceneOn)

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

The runtime SHA is embedded at build time. A working-tree run before committing is preliminary. The release pipeline repeats local and signed-out public browser checks after the push.

## Evidence boundaries

- **Validated arithmetic.** The five-person example is Rs 9,050 after the capped discount. Without the visitor's gaming ticket the total is Rs 8,450. With the card withdrawn it is Rs 10,950. The test suite covers mixed eligible spend, unequal allocation, exact residual paisa, caps, tax order, disqualification, overnight scheduling and alternative selection. [Pricing validation](pricing.md) reports 10 separate listed-subtotal checks, no receipts and no actual-bill accuracy claim.
- **Service limits.** A live run checked the deployed version and 21-record catalogue, then returned a blocked status for credentials and budget. No paid calls. Authentication failures, malformed responses, timeout, throttling and routing errors were simulated. The provider diagnostic is separate from the interactive app. No live route map, booking, card payment or issuer validation is claimed.
- **Privacy.** Local database tests include three seats and an outsider, a revoked invitation, impersonation attempt, private response sentinel, stale edit, duplicate write, approval, lock, proposed change and deletion. Polling supplies updates. Record isolation is enforced by Worker authorization. D1 has no browser-facing SQL API in this project. A shared device can resume the same seat. Local tests do not establish independent security certification.
- **Operations.** Check health, create and remove an isolated test group, inspect the catalogue revision and run npm run test:e2e with BASE_URL. Verify fresh page load and the demo. Before rollback, match the database schema and API header to the chosen build. Rebuild the last known-good commit and rerun the same checks. Review any provider usage before enabling paid features. No unattended monitor is configured.
