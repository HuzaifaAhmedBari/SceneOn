# SceneOn release ledger

Times are Karachi local time, UTC+5, December 17, 2026. [Public app](https://sceneon.shibi-4474.chatgpt.site) · [Live identifier](https://sceneon.shibi-4474.chatgpt.site/api/health) · [Repository](https://github.com/HuzaifaAhmedBari/SceneOn)

| Evidence | Observed result |
|---|---|
| 22:08 kickoff check | Build window open. Team dashboard later confirmed three daily slots due Dec 18, 19 and 20 at 22:00 and results Dec 22 at 22:00. |
| 22:10 initial history | Owner's first plan commit 2c0665c retained. |
| 22:21 first planner push | GitHub main matched 90a1c8d. Seventeen initial planner tests passed. |
| 22:30 group flow | GitHub matched 48098c6 after a9345e2. Local verification passed 22 tests, browser checks and the catalogue audit. |
| 22:32–22:34 first public build | Worker published. Database writes, returning sessions, real invitation between isolated browsers, offline retry, 320 px layout, budget sentinel, optional stops, offer changes, approval, export and reset passed against 48098c6. Browser opening recorded. |
| 22:39 clean install | npm ci installed 39 packages, audit reported zero known vulnerabilities. Expanded to 27 automated tests. |
| 23:15 SceneOn identity | New site label and URL confirmed. Old browser sessions and links can break. Recreate any test invites. Interface review found that unselected controls also looked pressed. Changed the selector to require true and added a visual-state assertion. |

The runtime SHA is embedded at build time. A working-tree run before committing is preliminary. The release pipeline repeats local and signed-out public browser checks after the push. Media manifests hold full SHA, capture time, browser, scenario and export hashes separately. No YouTube or dashboard success is inferred from rendered files.

## Evidence boundaries

- **Validated arithmetic.** The five-person example is Rs 9,050 after the capped discount. Without the visitor's gaming ticket the total is Rs 8,450. With the card withdrawn it is Rs 10,950. The test suite covers mixed eligible spend, unequal allocation, exact residual paisa, caps, tax order, disqualification, overnight scheduling and alternative selection. [Pricing validation](pricing.md) reports 10 separate listed-subtotal checks, no receipts and no actual-bill accuracy claim.
- **Service limits.** A live run checked the deployed version and 21-record catalogue, then returned a blocked status for credentials and budget. No paid calls. Authentication failures, malformed responses, timeout, throttling and routing errors were simulated. The provider diagnostic is separate from the interactive app. No live route map, booking, card payment or issuer validation is claimed.
- **Privacy.** Local database tests include three seats and an outsider, a revoked invitation, impersonation attempt, private response sentinel, stale edit, duplicate write, approval, lock, proposed change and deletion. Polling supplies updates. Record isolation is enforced by Worker authorization. D1 has no browser-facing SQL API in this project. A shared device can resume the same seat. Local tests do not establish independent security certification.
- **Pilot status.** No consenting groups or verified phone recordings were counted at this checkpoint. Browser captures remain backups. No external participants have been contacted. [Pilot procedure](pilot.md).
- **Operations.** Check health, create and remove an isolated test group, inspect the catalogue revision and run npm run test:e2e with BASE_URL. Verify fresh page load and the demo. Before rollback, match the database schema and API header to the chosen build. Rebuild the last known-good commit and rerun the same checks. Review any provider usage before enabling paid features. No unattended monitor is configured.
- **Submission.** Draft only. Keep the required URL out of saved dashboard fields to avoid automatic submission. Keep the complete local entry private for owner review. A fresh source check and real phone evidence remain necessary before the deadline.
