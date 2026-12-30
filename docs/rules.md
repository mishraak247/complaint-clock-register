# Encoded rules — sources and counting conventions
Checked 2026-12-30. Workflow aid, not legal advice.

## india-ecommerce
- Consumer Protection (E-Commerce) Rules, 2020, rule 4(5): acknowledge within 48 hours, redress within one month from receipt. Marketplace sellers: rule 6(4)(b), same clocks.
- Consumer Protection (E-Commerce) (Amendment) Rules, 2026, G.S.R. 789(E) notified 9 Sep 2026, in force 1 Jan 2027: adds "provides the complainant with a copy of the complaint as recorded"; National Consumer Helpline convergence becomes mandatory.
- Counting convention used here: 48 hours is exact elapsed hours (weekends included); one month is a calendar month in Asia/Kolkata with month-end clamping (31 Jan -> 28 Feb). The rule text does not define month counting; this reading is stated openly.
- Copy clock deadline: modelled with the acknowledgement deadline (send the copy with the acknowledgement). The rule sets no separate copy deadline.

## gdpr-dsar
- Regulation (EU) 2016/679 Art. 12(3): respond without undue delay and in any event within one month of receipt (extension rules not modelled in v0.1).
- No acknowledgement clock is encoded because the article sets none.

## Rejected / not encoded
- Prior-price (30-day lowest) calculator: EU Omnibus tools already shipped Dec 2026 (eu-omnibus-pricing, eu-check, goingstellar calculator) — me-too.
- Auto-sending letters / scraping marketplaces: out of scope, local-first only.
