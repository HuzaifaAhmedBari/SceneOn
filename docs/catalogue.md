# Karachi source and review ledger

See the December 18 reviews of [27 food locations](food.md), [16 activity listings](activities.md) and [five bank offers](offers.md). Check times, branch links, line amounts, hours and uncertainty notes are in [catalogue.json](../data/catalogue.json) and [offers.json](../data/offers.json). Publisher rates may change. The data was checked against published material without branch calls, personal visits or receipt verification.

Revision for the December 18 catalogue and offer batch is `c77a5beabbf82e02f57e3d9e8742ff7d73c41f4245f2355ec2bbf5d8f567de5a`. Earlier evidence remains in Git at 5d7d0c6.

## Review and versioning

Run `npm run audit:data` with Node 24 from the repository root. It validates local evidence, prints a SHA-256 revision and compares prices against [the frozen calculations](pricing.md). It makes no network requests. On December 17, malformed URL, duplicate ID and incorrect amount candidates were rejected in local checks. An edited note produced an explicit before/after preview. No test batch was promoted.

1. Copy a complete candidate array into a private ignored folder. Never include customer data, access tokens or restricted source scans. Preserve the original evidence in Git. Do not import the demo namespace.
2. Run `npm run audit:data -- catalogue .tmp/candidate.json` or use `offers` for the separate research ledger. Inspect the differences and the new revision. Review every numeric field and check dates, venue, dine-in status and payment terms against each original. Pricing changes in the validation set need fresh independent references and a preserved record of the retired set.
3. After a responsible reviewer has resolved discrepancies, run `npm run audit:data -- catalogue .tmp/candidate.json DIGEST REVIEWER` with the displayed revision and a nonpersonal reviewer ID. The command archives the previous snapshot and receipt under ignored `.tmp/catalogue-history` and replaces the target JSON. A reviewer ID records a decision, with no identity verification. Limit write access at the repository level.
4. Rerun verification. Commit the reviewed public facts and preserve the Git history. For reconstruction, use the original deployed commit, date and input snapshot. The offer import only accepts potential or conflicting records. Enabling a real offer also needs a reviewed integration and tests.
5. Recheck all featured records on submission day. Revisit menu and activity sources within 14 days and card terms within seven. Expiry, contradictions and price changes override those windows immediately. Audit warnings identify aging content. Withdraw questionable records from pricing until reviewed. Use branch calls with consent for unresolved questions and keep private evidence outside Git.
