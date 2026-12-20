# Pricing and validation

## How a price is chosen

The catalogue, main recommendation and alternatives use the same [menu selection rule](../core/venues.ts). SceneOn sorts each listing’s orders by price, keeps menu order for ties and selects rank `ceil(0.30 × number of choices)`, counting from one. This always selects an actual listed order. With one to three choices, the first rank is the lowest price.

For example, Kababjees Do Darya has eight orders. The three lowest prices are Rs 985, Rs 1,045 and Rs 1,189. The suggested order is the third, a Zinger meal and drink at Rs 1,189. Selecting the Rs 985 tikka order changes the estimate. An all-in organizer quote for that branch takes precedence over either menu price.

The planner uses the same order for everyone attending a stop. The separate bill splitter can use different rows for different orders. Receipt amounts stay fixed when attendance changes. Changing the price source or menu order clears the affected receipt.

## What has been checked

The [data audit](../scripts/audit.ts) checks the line arithmetic across 396 listed choices, then compares 15 selected subtotals with saved references. It also runs 25 simulated card checks. No independent human reviewer or comparable receipt was available. **Actual checkout accuracy is unmeasured.**

## Frozen calculations

The first ten rows of the [reference file](../data/validation.json) form the original arithmetic test set. The initial set covers ten unique branch and basket combinations at five venues. The two Kababjees branches share a menu. Those six cases exercise quantities and branch binding, with only three independent recipes.

| Branch and basket | Calculation in Rs | Reference | Observed |
|---|---:|---:|---:|
| Do Darya, tikka | (790 + 95 + 100) × 5 | 4,925 | 4,925 |
| Do Darya, burger | (999 + 190) × 3 | 3,567 | 3,567 |
| Do Darya, malai boti | (1,550 + 195 + 280) × 4 | 8,100 | 8,100 |
| Shaheed-e-Millat, tikka | (790 + 95 + 100) × 6 | 5,910 | 5,910 |
| Shaheed-e-Millat, burger | (999 + 190) × 7 | 8,323 | 8,323 |
| Shaheed-e-Millat, malai boti | (1,550 + 195 + 280) × 2 | 4,050 | 4,050 |
| DriveHaus, 30-minute static | 1,500 × 3 | 4,500 | 4,500 |
| DriveHaus, 30-minute motion | 2,000 × 2 | 4,000 | 4,000 |
| LalQila, adult dinner | 3,890 × 5 | 19,450 | 19,450 |
| Rangoli, adult dinner | 3,513.89 × 4 | 14,055.56 | 14,055.56 |

Five December 18 regression cases were added after the source review. A repeated LalQila test was rejected by the validator and replaced with a distinct gaming branch.

| Branch | Calculation in Rs | Expected and observed |
|---|---:|---:|
| Bar.B.Q Tonight Boat Basin, tikka order | 770 × 5 | 3,850 |
| Bar.B.Q Tonight Dolmen, tikka order | 760 × 5 | 3,800 |
| Coffee Wagera Bahadurabad, black coffee | 400 × 3 | 1,200 |
| Man Cave, standard PC hour | 230 × 5 | 1,150 |
| TDF Ghar, single entry | 150 × 7 | 1,050 |

Run `npm run audit:data` to check individual integer-paisa lines, sums and the frozen totals. Every example assumes one order or ticket per person without discounts. Estimates omit transport, optional tips, upgrades and extras. Where tax or a required fee is unresolved, values in this table are **subtotals only**. No arithmetic discrepancies appeared on the first run. Preserve the original evidence and record failures before modifying any expectations.

- [Kababjees restaurant menu](https://kababjees.com/Layout-karachi-%28Do-Darya-Millat-Falcon.pdf) PDF pages 4, 8, 11 and 12. The lighter basket uses a quarter chicken tikka, plain naan and small water. The burger example uses a Zinger burger with its included fries and slaw plus a soft drink. The higher basket uses Karachi malai boti, garlic naan and fresh lime. Each side is individual. The [separate Highway menu](https://kababjees.com/Layout-karachi-Highway.pdf) was visually checked on the same pages. These are order alternatives, with no statistical range implied.
- [DriveHaus](https://drivehaus.pk/) lists 15 static and three motion machines. A simulator is reserved for each player in the 30-minute calculation. The example uses two motion machines. Confirm simultaneous inventory, hours and fees.
- [LalQila](https://lalqila.com/karachi/dinner-menu/) includes taxes. Drinks and service policy still need a check for the selected sitting. [Rangoli](https://arena.net.pk/rangolibuffet/) lists tax separately. The listed price excludes any value from conditional game coupons.
- [Cheese O’Clock](https://www.cheeseoclock.net/menu) shows a tax-inclusive Rs 900 Nashville combo. Counter pickup, limited duration and unverified seating prevent a dine-in claim. The [State Bank Museum](https://www.sbp.org.pk/museum/) explicitly offers free admission, with advance group reservations. Its zero admission has no meaningful percentage-error denominator.

## Offer checks

Issuer and merchant links, caps and unresolved terms are in [the review ledger](../data/offers.json). For all five leads the audit runs the checkout function using **simulated eligibility only**. It assumes full eligible spend, no fees and an unused cap. It does not assert actual redemption. Dates are fixed to 17 December for this arithmetic exercise. The debit case with a missing issuer percentage uses the merchant percentage for this test alone. The conflicting cases use the issuer numbers.

| Bank AL Habib card and merchant | Assumed rate | Saving on Rs 4,000 | At Rs 10,000 | At Rs 12,000 | Payer declines | Unchecked terms |
|---|---:|---:|---:|---:|---:|---:|
| Kababjees Visa Signature debit | 20% | 800 | 2,000 | 2,000 | 0 | 0 |
| Kababjees Mastercard Platinum credit | 15% | 600 | 1,500 | 1,500 | 0 | 0 |
| Kababjees Visa Platinum debit | 15% | 600 | 1,500 | 1,500 | 0 | 0 |
| Bar.B.Q Tonight Visa Signature debit | 20% | 800 | 2,000 | 2,000 | 0 | 0 |
| Bar.B.Q Tonight Visa Platinum debit | 15% | 600 | 1,500 | 1,500 | 0 | 0 |

All 25 results matched the table. Only two matching products qualify for a user-confirmed estimate in the app. See [card savings](offers.md). For instance, Rs 12,000 at 20% gives Rs 2,400 before the Rs 2,000 ceiling. These tests provide no evidence about tax order, minimum spend, remaining frequency limits or merchant acceptance.

## What remains unmeasured

The [Sindh Revenue Board notice](https://www.srb.gos.pk/srb/wp-content/uploads/2024/06/Notification-2.pdf) shows why payment method matters. The [board’s current guidance](https://www.srb.gos.pk/srb/other-services/) and [branch-specific permissions](https://www.srb.gos.pk/srb/wp-content/uploads/2026/10/Restaurant-15-6.pdf) must be checked alongside the venue and invoice. No blanket cash or card rate is used.

With zero comparable receipts, median absolute percentage error, largest underquote, share within 15% and range coverage are undefined. For a future opt-in comparison, match date, venue, dine-in channel, quantities, discounts, payment method and tax treatment. Keep the receipt private. Record a redacted outcome for positive references as `100 × abs(estimate − reference) / reference`. Review every underestimate above 15%. The goals are a median at most 10% and at least 80% within 15%. Repeat the whole frozen set after a correction.
