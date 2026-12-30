import { test } from "node:test";
import assert from "node:assert/strict";
import { addCalendarMonths, assessComplaint, summarizeRegister, parseRegisterCsv, wallParts } from "../src/core.mjs";
import { acknowledgementLetter } from "../src/letter.mjs";
import { STRINGS } from "../src/i18n.mjs";

const IST = "Asia/Kolkata";
const iso = (d) => d.toISOString();

test("known value: 31 Jan + 1 month clamps to 28 Feb (2027), 29 Feb in leap 2024", () => {
  assert.equal(iso(addCalendarMonths(new Date("2027-01-31T11:00:00+05:30"), 1, IST)), "2027-02-28T05:30:00.000Z");
  assert.equal(iso(addCalendarMonths(new Date("2024-01-31T11:00:00+05:30"), 1, IST)), "2024-02-29T05:30:00.000Z");
});

test("known value: one month is not 30 days — 3 Jan is due 3 Feb (31 days)", () => {
  const a = assessComplaint({ ticket: "T1", receivedAt: "2027-01-03T10:00:00+05:30" }, { now: "2027-01-04T10:00:00+05:30" });
  assert.equal(iso(a.resolveDue), "2027-02-03T04:30:00.000Z");
  assert.equal(a.resolveWindowDays, 31);
});

test("UTC trap: 01:30 IST on 1 Mar resolves 1 Apr IST, not 29 Mar", () => {
  const a = assessComplaint({ ticket: "T2", receivedAt: "2027-03-01T01:30:00+05:30" }, { now: "2027-03-02T01:30:00+05:30" });
  const w = wallParts(a.resolveDue, IST);
  assert.deepEqual([w.year, w.month, w.day, w.hour, w.minute], [2027, 4, 1, 1, 30]);
});

test("48-hour acknowledgement clock is exact to the hour, weekends included", () => {
  const a = assessComplaint({ ticket: "T3", receivedAt: "2027-01-01T23:00:00+05:30" }, { now: "2027-01-02T00:00:00+05:30" });
  assert.equal(iso(a.ackDue), "2027-01-03T17:30:00.000Z"); // 3 Jan 23:00 IST
});

test("recorded-copy duty gates on receipt date in IST: 31 Dec no, 1 Jan yes", () => {
  const before = assessComplaint({ ticket: "T4", receivedAt: "2026-12-31T23:30:00+05:30" }, { now: "2027-01-01T00:30:00+05:30" });
  const after = assessComplaint({ ticket: "T5", receivedAt: "2027-01-01T00:30:00+05:30" }, { now: "2027-01-01T01:30:00+05:30" });
  assert.equal(before.copyRequired, false);
  assert.equal(after.copyRequired, true);
  assert.ok(after.clocks.some((c) => c.name === "recordedCopy"));
});

test("statuses: breached, at-risk, done late, done on time", () => {
  const base = { ticket: "T6", receivedAt: "2027-01-01T10:00:00+05:30" };
  assert.equal(assessComplaint(base, { now: "2027-01-05T10:00:00+05:30" }).status, "BREACHED");
  assert.equal(assessComplaint(base, { now: "2027-01-03T00:00:00+05:30" }).status, "AT_RISK");
  const late = assessComplaint({ ...base, acknowledgedAt: "2027-01-04T10:00:00+05:30", copySentAt: "2027-01-04T10:00:00+05:30", resolvedAt: "2027-01-20T10:00:00+05:30" }, { now: "2027-01-21T10:00:00+05:30" });
  assert.equal(late.status, "DONE_LATE");
  const ok = assessComplaint({ ...base, acknowledgedAt: "2027-01-01T12:00:00+05:30", copySentAt: "2027-01-01T12:00:00+05:30", resolvedAt: "2027-01-20T10:00:00+05:30" }, { now: "2027-01-21T10:00:00+05:30" });
  assert.equal(ok.status, "DONE_ON_TIME");
});

test("GDPR regime has no invented acknowledgement clock", () => {
  const a = assessComplaint({ ticket: "T7", receivedAt: "2027-01-15T10:00:00+01:00" }, { regime: "gdpr-dsar", now: "2027-01-16T10:00:00+01:00" });
  assert.equal(a.ackDue, null);
  assert.equal(a.clocks.length, 1);
});

test("letter reproduces the complaint verbatim in EN/HI/MR", () => {
  const text = "Order #42 arrived broken!! Refund please — राम";
  for (const locale of ["en", "hi", "mr"]) {
    const { subject, body } = acknowledgementLetter(
      { ticket: "T8", receivedAt: "2027-01-02T10:00:00+05:30", complaintText: text }, { locale });
    assert.ok(body.includes(text), locale);
    assert.ok(subject.includes("T8"), locale);
  }
});

test("CSV register parses and summary sorts breached first", () => {
  const rows = parseRegisterCsv([
    "ticket,receivedAt,acknowledgedAt,copySentAt,resolvedAt",
    "A,2027-01-01T10:00:00+05:30,,,",
    "B,2027-01-09T10:00:00+05:30,2027-01-09T12:00:00+05:30,2027-01-09T12:00:00+05:30,",
  ].join("\n"));
  const s = summarizeRegister(rows, { now: "2027-01-10T10:00:00+05:30" });
  assert.equal(s.assessed[0].ticket, "A");
  assert.equal(s.counts.BREACHED, 1);
  assert.ok(s.nextDeadline);
});

test("i18n key parity EN/HI/MR", () => {
  const en = Object.keys(STRINGS.en).sort();
  assert.deepEqual(Object.keys(STRINGS.hi).sort(), en);
  assert.deepEqual(Object.keys(STRINGS.mr).sort(), en);
});

// Seeded property test: deadlines are monotonic in receipt time and a
// one-calendar-month window is always 28–31 days, in any timezone tried.
test("property: 300 seeded receipts — monotonic deadlines, 28–31 day windows", () => {
  let seed = 42;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const zones = ["Asia/Kolkata", "Europe/Berlin", "America/New_York", "UTC"];
  for (let i = 0; i < 300; i++) {
    const t = Date.UTC(2024 + Math.floor(rnd() * 5), Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 28), Math.floor(rnd() * 24));
    const zone = zones[i % zones.length];
    const due = addCalendarMonths(new Date(t), 1, zone);
    const days = (due - t) / 86400_000;
    assert.ok(days >= 27.9 && days <= 31.1, `${zone} ${new Date(t).toISOString()} -> ${days}`);
    const later = addCalendarMonths(new Date(t + 3600_000), 1, zone);
    assert.ok(later >= due, "monotonic");
  }
});

test("invalid input throws, never guesses", () => {
  assert.throws(() => assessComplaint({ ticket: "X", receivedAt: "not-a-date" }));
  assert.throws(() => assessComplaint({ ticket: "X" }));
  assert.throws(() => parseRegisterCsv("a,b\n1,2"));
});
