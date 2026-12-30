#!/usr/bin/env node
// Usage: node src/cli.mjs examples/register.csv [--now 2027-01-10T10:00:00+05:30] [--regime india-ecommerce]
// Exit 0 = nothing breached/at risk, 1 = breached or at-risk clocks, 2 = usage error.
import { readFileSync } from "node:fs";
import { parseRegisterCsv, summarizeRegister, REGIMES } from "./core.mjs";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
if (!file) {
  console.error("Usage: complaint-clock-register <register.csv> [--now ISO] [--regime india-ecommerce|gdpr-dsar|custom]");
  process.exit(2);
}
const regime = opt("--regime") || "india-ecommerce";
if (!REGIMES[regime]) { console.error(`Unknown regime: ${regime}`); process.exit(2); }

const rows = parseRegisterCsv(readFileSync(file, "utf8"));
const { assessed, counts, nextDeadline } = summarizeRegister(rows, { regime, now: opt("--now") });
for (const a of assessed) {
  const clocks = a.clocks.map((c) => `${c.name} ${c.status} (due ${c.due.toISOString()})`).join(" · ");
  console.log(`${a.ticket}  ${a.status}  ${clocks}`);
}
console.log(`\n${assessed.length} complaints: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(", ")}`);
if (nextDeadline) console.log(`Next deadline: ${nextDeadline.ticket} ${nextDeadline.clock} by ${nextDeadline.due.toISOString()}`);
process.exit(assessed.some((a) => a.status === "BREACHED" || a.status === "AT_RISK") ? 1 : 0);
