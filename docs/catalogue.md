# Karachi data and source ledger

[Browse the catalogue](https://sceneon-ten.vercel.app/venues) · [Coverage by category](coverage.md) · [Pricing checks](pricing.md)

SceneOn ships a snapshot of public prices. The live `/api/catalogue` response matched all **96 records** in the repository at app revision `b9cc96c`. The catalogue records carry **18 December 2026** source timestamps. This comparison checks what the app serves. It does not establish what a branch charges today.

| File | What it contains | Guide |
| --- | --- | --- |
| [catalogue.json](../data/catalogue.json) | 84 food and drink listings plus 12 gaming and activity listings. Each has an ID, address, source URL, planned duration, prices and source notes. | [Food and drinks](food.md) · [Games and activities](activities.md) |
| [offers.json](../data/offers.json) | Five comparisons of bank and merchant terms, including conflicts and missing values. | [Card offers](offers.md) |
| [issuer-listings.json](../data/issuer-listings.json) | Seven bank listings for four brands, shown for reference only. | [Bank-only listings](offers.md#bank-only-listings) |
| [validation.json](../data/validation.json) | Fifteen branch, order and quantity examples with expected subtotals in paisa. | [Frozen calculations](pricing.md#frozen-calculations) |

## Reproduce the counts

Run `npm run audit:data` with Node.js 24 from the repository root. The [audit](../scripts/audit.ts) checks local files without contacting venues. Its SHA-256 revision covers the parsed catalogue and offer comparisons together. It excludes the bank-only listings and the validation cases.

```text
f4a635785debd41024b113955d7af95121395f7279d7faff1b54179165a10a95
```

The audit’s “1 complete for planning” counts records marked `chargesIncluded`. All 96 have a price for estimates. “0 active” is a fixed audit label. Two matching offers can affect an estimate after a cardholder confirms eligibility. No redemption has been verified.

## Review a proposed update

1. Copy a complete candidate array into a private ignored folder. Never include customer data, access tokens or restricted source scans. Preserve the original evidence in Git. Do not import the demo namespace.
2. Run `npm run audit:data -- catalogue .tmp/candidate.json` or use `offers` for the separate research ledger. Inspect the differences and the new revision. Review every numeric field and check dates, venue, dine-in status and payment terms against each original. Pricing changes in the validation set need fresh independent references and a preserved record of the retired set.
3. After a responsible reviewer has resolved discrepancies, run `npm run audit:data -- catalogue .tmp/candidate.json DIGEST REVIEWER` with the displayed revision and a nonpersonal reviewer ID. The command archives the previous snapshot and receipt under ignored `.tmp/catalogue-history` and replaces the target JSON. A reviewer ID records a decision, with no identity verification. Limit write access at the repository level.
4. Run `npm run verify` and inspect the changed records in the app. Review changes to the separate bank-only file manually. Preserve source URLs, check dates and Git history alongside the public facts.
5. Revisit menus and activities within 14 days and card comparisons within seven days. The audit warns when records age. Recheck contradictions, expired terms and price changes immediately. Keep private evidence and personal information out of Git.
