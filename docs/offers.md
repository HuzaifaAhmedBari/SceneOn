# Card savings in SceneOn

The [comparison file](../data/offers.json) contains five Bank AL Habib comparisons. Two have matching rates and caps. A separate [issuer file](../data/issuer-listings.json) contains seven information-only listings. No card has been charged and no redemption has been verified as part of this dataset.

## When savings appear

1. A guest chooses the bank and exact product in their private reply and indicates whether they can cover the eligible payment. SceneOn never asks for a card number, PIN or banking credentials.
2. A matching dinner offer may be shown privately as a potential saving. This preview checks a seven-day source window and does not affect anyone’s bill.
3. For an eligible guest who confirms that the offer covers the whole order, the planner can apply one matching, unexpired rate and cap to a listed dinner estimate. The person must attend that stop. A group quote already includes charges and does not get another discount.
4. The planner tests hard spending limits against the full price. The person advancing the payment must confirm that commitment. Check the actual receipt before settling up.

For example, five Rs 1,189 Kababjees orders total Rs 5,945. A confirmed 20% estimate saves Rs 1,189, below the Rs 2,000 cap. That brings dinner to Rs 4,756, or Rs 951.20 each. The [demo](https://sceneon-ten.vercel.app/demo) simulates the cardholder’s confirmation.

## Bank and restaurant comparisons

The 18 December 2026 review found two matches at Kababjees. The Visa Platinum Debit entry lacks an issuer percentage, so the app offers no confirmation checkbox for it. The two conflicting Bar.B.Q Tonight records also stay out of estimates.

Restaurant and bank rows below give the percentage and maximum discount in rupees. Dates are issuer-listed end dates. No campaign start date is assumed.

| Branch group and card | Bank | Restaurant | Through | Result |
|---|---|---|---|---|
| Kababjees · [Visa Signature Debit](https://www.bankalhabib.com/signature-discount/kababjees_restaurant_signature) | 20%, Rs 2,000 | [20%, Rs 2,000](https://kababjees.com/images/Restaurant-new-Updated-KHI-HYD.pdf#page=1) | 31 Mar 2027 | Rate and cap match |
| Kababjees · [Mastercard Platinum Credit](https://www.bankalhabib.com/platinum-credit-discount/kababjees_restaurant_platinum_creditcard) | 15%, Rs 1,500 | [15%, Rs 1,500](https://kababjees.com/images/Restaurant-new-Updated-KHI-HYD.pdf#page=1) | 31 May 2027 | Rate and cap match |
| Kababjees · [Visa Platinum Debit](https://www.bankalhabib.com/discounts-platinum/kababjees_restaurant) | Rate omitted, Rs 1,500 | [15%, Rs 1,500](https://kababjees.com/images/Restaurant-new-Updated-KHI-HYD.pdf#page=1) | 31 Mar 2027 | Rate unconfirmed |
| Bar.B.Q Tonight · [Visa Signature Debit](https://www.bankalhabib.com/signature-discount/bar_bq_tonight_signature) | 20%, Rs 2,000 | [40%, Rs 5,000 in 2025](https://bbqtonight.com/wp-content/uploads/2025/01/KARACHI-DISCOUNT-SHEET-WITH-BRANCH-NAME-01-FEB-2025.pdf#page=1) | 31 Jan 2027 | Conflict |
| Bar.B.Q Tonight · [Visa Platinum Debit](https://www.bankalhabib.com/discounts-platinum/bar_bq_tonight) | 15%, Rs 1,500 | [30%, Rs 3,000 in 2025](https://bbqtonight.com/wp-content/uploads/2025/01/KARACHI-DISCOUNT-SHEET-WITH-BRANCH-NAME-01-FEB-2025.pdf#page=1) | 31 Jan 2027 | Conflict |

## What the comparison covers

- The Kababjees issuer listings identify Do Darya, Shaheed-e-Millat and Karachi–Hyderabad Motorway. The restaurant publishes a regional sheet. No automatic extension to other branches, bakeries, takeaway counters or fried chicken outlets.
- Both matching offers require terminal payment, limit the cap per card, transaction and day, allow up to four uses per calendar month, and prohibit combining promotions. The Visa Platinum Debit listing instead mentions four uses across the campaign and a daily card cap.
- Compare the hypothetical saving with the full-price exposure. On Rs 11,000 of entirely eligible spend, 20% reaches Rs 2,200 before the Rs 2,000 cap. A 15% offer gives Rs 1,650 before the Rs 1,500 cap. Actual eligible spend, taxes and service, minimum order, valid days, party size, cardholder history and successful redemption remain unverified. Do not request payment credentials.
- The Bar.B.Q Tonight overlap covers Boat Basin and Dolmen Mall Clifton. The historic restaurant sheet limited those terms to Friday through Sunday. It no longer reliably opens at the original address. Its indexed contents document a historical discrepancy only.
- Some direct requests for the bank's product-specific pages were rejected. The review used indexed issuer publications for those branch lists and the Mastercard offer, and separately checked the bank's [Kababjees Signature page](https://www.bankalhabib.com/discounts/kababjees_restaurant_signature) and [Bar.B.Q Tonight Signature page](https://www.bankalhabib.com/discounts/bar_bq_tonight_signature). The two debit pages and the Kababjees regional PDF opened directly. The card issuer may revise its terms. No venue, bank or customer was contacted.

## Bank-only listings

These terms are stored for reference and do not reduce the estimated bill. Open the issuer link to check eligible branches and restrictions. The app filters by the listed expiry date.

| Brand | Bank AL Habib product | Rate | Cap | Listed through |
| --- | --- | ---: | ---: | --- |
| Xander’s | [Visa Signature Debit](https://www.bankalhabib.com/signature-discount/xander_s_signature) | 30% | Rs 3,000 | 31 Mar 2027 |
| Xander’s | [Visa Platinum Debit](https://www.bankalhabib.com/discounts-platinum/xanders) | 20% | Rs 2,000 | 31 Mar 2027 |
| Del Frio | [Visa Signature Debit](https://www.bankalhabib.com/signature-discount/del_frio_signature) | 30% | Rs 3,000 | 28 Feb 2027 |
| Del Frio | [Visa Platinum Debit](https://www.bankalhabib.com/discounts-platinum/del_frio) | 20% | Rs 2,000 | 28 Feb 2027 |
| Espresso | [Visa Signature Debit](https://www.bankalhabib.com/signature-discount/espresso_signature) | 25% | Rs 2,500 | 28 Feb 2027 |
| Espresso | [Visa Platinum Debit](https://www.bankalhabib.com/discounts-platinum/espresso) | 20% | Rs 2,000 | 28 Feb 2027 |
| Nando’s | [Mastercard Platinum Credit](https://www.bankalhabib.com/discounts/nandos_platinum_creditcard) | 25% | Rs 2,500 | 31 Dec 2026 |

The Nando’s record specifies Monday to Thursday at a point-of-sale terminal, one transaction per card per day, excluding government taxes.

## Other leads excluded

- [MCB's Nayab list from 2024](https://www.mcb.com.pk/assets/documents/Nayab-Card-Alliances.pdf#page=2) differs from the Kababjees sheet. The [Faysal priority overview](https://www.faysalbank.com/priority/) uses an upper bound without a binding branch and card combination.
- [Bank Alfalah's Amex campaign](https://www.bankalfalah.com/wp-content/uploads/2025/04/AMEX-Discount-Details.pdf#page=1) ended in August 2025. [BankIslami's October 2025 newsletter](https://bankislami.com.pk/wp-content/uploads/2025/10/October-Newsletter.pdf#page=4) does not establish December 2026 validity. [HBL's PayPak promotion](https://www.hbl.com/assets/downloads/HBL_PayPak_eCommerce_Campaign_%28Kababjees_Fried_Chicken%29.pdf#page=1) is for a different brand and channel.
- [Arena's offer page](https://arena.net.pk/offers/) lists tier percentages but does not establish a complete issuer match, validity window and cap for the chosen session. None of these leads enters the pricing calculation.
