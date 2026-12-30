# Complaint Clock Register

**Exact grievance deadlines for online sellers — acknowledge in 48 hours, send the recorded copy, resolve in one calendar month.**

Offline register, CLI and letter generator. EN/HI/MR · MIT · zero dependencies.

[![CI](https://github.com/mishraak247/complaint-clock-register/actions/workflows/ci.yml/badge.svg)](https://github.com/mishraak247/complaint-clock-register/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Live demo:** https://mishraak247.github.io/complaint-clock-register/ — enter 31 Jan 11:00 and watch the resolution deadline clamp to 28 Feb.

## Why

From **1 January 2027**, India's Consumer Protection (E-Commerce) (Amendment) Rules, 2026 (G.S.R. 789(E), notified 9 Sep 2026) require the grievance officer to acknowledge a complaint **within 48 hours**, give the complainant **a copy of the complaint as recorded**, and redress it **within one month of receipt** (Rule 4(5); marketplace sellers carry the same clocks under Rule 6(4)(b)).

Three traps break naive implementations:

1. **One month is not 30 days.** Received 3 Jan → due 3 Feb (31 days). Received 31 Jan → due 28 Feb (month-end clamp, never 3 Mar).
2. **The month is reckoned where you are, not in UTC.** Received 01:30 IST on 1 Mar → due 1 Apr IST. A UTC month says 29 Mar — three days early on paper, a breach in real life if you trust the other direction.
3. **The copy duty has a start date.** Complaints received before 1 Jan 2027 (in IST) don't carry it; complaints after do. The register gates the clock on the receipt date in the regime's timezone.

## Quickstart

```bash
node src/cli.mjs examples/register.csv --now 2027-01-10T10:00:00+05:30
```

```text
CMP-102  BREACHED  acknowledge BREACHED (due 2027-01-02T19:00:00.000Z) · recordedCopy BREACHED (due 2027-01-02T19:00:00.000Z) · resolve OPEN (due 2027-01-31T19:00:00.000Z)
CMP-101  OPEN  acknowledge DONE_ON_TIME (due 2027-01-02T18:00:00.000Z) · resolve OPEN (due 2027-01-31T18:00:00.000Z)
CMP-103  OPEN  acknowledge DONE_ON_TIME (due 2027-02-02T05:30:00.000Z) · recordedCopy DONE_ON_TIME (due 2027-02-02T05:30:00.000Z) · resolve OPEN (due 2027-02-28T05:30:00.000Z)

3 complaints: 2 OPEN, 1 BREACHED
Next deadline: CMP-101 resolve by 2027-01-31T18:00:00.000Z
```

Exit code 0 = nothing breached/at risk, 1 = breached or at-risk clocks (cron-friendly), 2 = usage error. CSV columns: `ticket,receivedAt,acknowledgedAt,copySentAt,resolvedAt` (empty = not done yet).

## Library

```js
import { assessComplaint, summarizeRegister } from "complaint-clock-register";
import { acknowledgementLetter } from "complaint-clock-register/letter";

assessComplaint(
  { ticket: "CMP-102", receivedAt: "2027-01-31T11:00:00+05:30" },
  { regime: "india-ecommerce" },
); // ackDue 2 Feb 11:00 IST · copyRequired true · resolveDue 28 Feb 11:00 IST

acknowledgementLetter(
  { ticket: "CMP-102", receivedAt: "2027-01-31T11:00:00+05:30", complaintText: "Order arrived broken." },
  { locale: "hi" },
); // subject + body with the complaint reproduced VERBATIM, never summarised
```

Regimes: `india-ecommerce` (48h + recorded copy from 2027-01-01 + 1 calendar month, Asia/Kolkata), `gdpr-dsar` (GDPR Art. 12(3) one month — deliberately **no invented acknowledgement clock**), `custom`. Every regime carries its source and checked-on date; see [docs/rules.md](docs/rules.md).

## Features

- Calendar-month arithmetic in any named IANA timezone (Intl wall-clock conversion, month-end clamping, leap years) — property-tested over 300 seeded receipts in 4 timezones.
- Per-clock status: DONE_ON_TIME / DONE_LATE / OPEN / AT_RISK (≤12h left) / BREACHED; register summary sorts breached-first and names the next deadline.
- Acknowledgement letter in English, Hindi and Marathi with the recorded complaint verbatim.
- Offline web demo, zero dependencies, uploads nothing.

## Honest limits

Workflow aid, **not legal advice**. The rules text does not spell out how to count a month; this tool takes the calendar month in the regime's timezone and says so. Verify deadlines against the official text for your business, and set internal targets earlier than the legal edge.

## Roadmap

See issues: National Consumer Helpline convergence checklist, holiday-aware internal targets, more regimes (with primary sources), social-preview PNG + v0.1.0 release.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [SECURITY.md](SECURITY.md). Launch drafts in [LAUNCH-DRAFTS.md](LAUNCH-DRAFTS.md) await maintainer approval.

MIT © Harsh Mishra
