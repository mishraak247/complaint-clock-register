// Complaint Clock Register — core deadline mathematics.
// Zero dependencies. All calendar arithmetic happens in a NAMED timezone:
// "one month" is a calendar month where the complaint was received,
// never 30 days and never a UTC month.

export const REGIMES = {
  "india-ecommerce": {
    id: "india-ecommerce",
    label: "India e-commerce grievance (Rule 4(5))",
    ackHours: 48,
    resolveMonths: 1,
    copyRequiredFrom: "2027-01-01", // recorded-copy duty, G.S.R. 789(E)
    defaultTimeZone: "Asia/Kolkata",
    source: "Consumer Protection (E-Commerce) Rules, 2020 rule 4(5), as substituted by G.S.R. 789(E) (9 Sep 2026), in force 1 Jan 2027",
    checkedOn: "2026-12-30",
  },
  "gdpr-dsar": {
    id: "gdpr-dsar",
    label: "GDPR data-subject request (Art. 12(3))",
    ackHours: null, // no separate acknowledgement clock in the article
    resolveMonths: 1,
    copyRequiredFrom: null,
    defaultTimeZone: "Europe/Berlin",
    source: "Regulation (EU) 2016/679, Article 12(3): respond without undue delay, in any event within one month of receipt",
    checkedOn: "2026-12-30",
  },
  custom: {
    id: "custom",
    label: "Custom clocks",
    ackHours: 48,
    resolveMonths: 1,
    copyRequiredFrom: null,
    defaultTimeZone: "UTC",
    source: "User-defined",
    checkedOn: "2026-12-30",
  },
};

const dtfCache = new Map();
function formatter(timeZone) {
  if (!dtfCache.has(timeZone)) {
    dtfCache.set(timeZone, new Intl.DateTimeFormat("en-CA", {
      timeZone, hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }));
  }
  return dtfCache.get(timeZone);
}

export function wallParts(instant, timeZone) {
  const parts = {};
  for (const p of formatter(timeZone).formatToParts(instant)) {
    if (p.type !== "literal") parts[p.type] = Number(p.value);
  }
  return parts; // {year, month, day, hour, minute, second} in timeZone
}

export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

// Convert wall-clock parts in timeZone back to an instant (offset iteration).
export function instantFromWall(parts, timeZone) {
  const target = Date.UTC(parts.year, parts.month - 1, parts.day,
    parts.hour || 0, parts.minute || 0, parts.second || 0);
  let guess = target;
  for (let i = 0; i < 3; i++) {
    const w = wallParts(new Date(guess), timeZone);
    const wallAsUtc = Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second);
    const diff = target - wallAsUtc;
    if (diff === 0) break;
    guess += diff;
  }
  return new Date(guess);
}

// Add calendar months in a named timezone, clamping at month end:
// 31 Jan + 1 month = 28 Feb (29 in a leap year), never 3 Mar.
// Wall-clock time of day is preserved in that timezone.
export function addCalendarMonths(instant, months, timeZone) {
  const w = wallParts(instant, timeZone);
  const total = (w.year * 12 + (w.month - 1)) + months;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  const day = Math.min(w.day, daysInMonth(year, month));
  return instantFromWall({ ...w, year, month, day }, timeZone);
}

export function addHours(instant, hours) {
  return new Date(instant.getTime() + hours * 3600_000);
}

function parseInstant(value, field) {
  if (value == null || value === "") return null;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid ${field}: ${value}`);
  return d;
}

function clockStatus(due, doneAt, now) {
  if (doneAt) return doneAt <= due ? "DONE_ON_TIME" : "DONE_LATE";
  if (now > due) return "BREACHED";
  const remainingMs = due - now;
  return remainingMs <= 12 * 3600_000 ? "AT_RISK" : "OPEN";
}

// Assess one complaint against a regime. Returns every clock with its
// exact deadline instant; nothing is rounded to a day.
export function assessComplaint(input, options = {}) {
  const regime = REGIMES[options.regime || input.regime || "india-ecommerce"];
  if (!regime) throw new Error(`Unknown regime: ${options.regime || input.regime}`);
  const timeZone = options.timeZone || input.timeZone || regime.defaultTimeZone;
  const ackHours = options.ackHours ?? regime.ackHours;
  const resolveMonths = options.resolveMonths ?? regime.resolveMonths;
  const receivedAt = parseInstant(input.receivedAt, "receivedAt");
  if (!receivedAt) throw new Error("receivedAt is required");
  const acknowledgedAt = parseInstant(input.acknowledgedAt, "acknowledgedAt");
  const copySentAt = parseInstant(input.copySentAt, "copySentAt");
  const resolvedAt = parseInstant(input.resolvedAt, "resolvedAt");
  const now = parseInstant(options.now, "now") || new Date();

  const ackDue = ackHours == null ? null : addHours(receivedAt, ackHours);
  const resolveDue = addCalendarMonths(receivedAt, resolveMonths, timeZone);

  // Recorded-copy duty applies to complaints received on/after the
  // in-force date IN THE REGIME'S TIMEZONE (31 Dec 23:30 IST is not
  // 1 Jan just because UTC rolled over, and vice versa).
  let copyRequired = false;
  if (regime.copyRequiredFrom) {
    const w = wallParts(receivedAt, timeZone);
    const receivedDate = `${w.year}-${String(w.month).padStart(2, "0")}-${String(w.day).padStart(2, "0")}`;
    copyRequired = receivedDate >= regime.copyRequiredFrom;
  }

  const clocks = [];
  if (ackDue) clocks.push({ name: "acknowledge", due: ackDue, doneAt: acknowledgedAt, status: clockStatus(ackDue, acknowledgedAt, now) });
  if (copyRequired) clocks.push({ name: "recordedCopy", due: ackDue, doneAt: copySentAt, status: clockStatus(ackDue, copySentAt, now) });
  clocks.push({ name: "resolve", due: resolveDue, doneAt: resolvedAt, status: clockStatus(resolveDue, resolvedAt, now) });

  const worst = ["BREACHED", "DONE_LATE", "AT_RISK", "OPEN", "DONE_ON_TIME"]
    .find((s) => clocks.some((c) => c.status === s));
  return {
    ticket: input.ticket || null,
    regime: regime.id,
    timeZone,
    receivedAt, ackDue, resolveDue, copyRequired,
    clocks, status: worst,
    resolveWindowDays: Math.round((resolveDue - receivedAt) / 86400_000),
  };
}

// Whole-register summary: counts, breached/at-risk first, next deadline.
export function summarizeRegister(rows, options = {}) {
  const assessed = rows.map((r) => assessComplaint(r, options));
  const counts = {};
  for (const a of assessed) counts[a.status] = (counts[a.status] || 0) + 1;
  const order = { BREACHED: 0, AT_RISK: 1, DONE_LATE: 2, OPEN: 3, DONE_ON_TIME: 4 };
  const sorted = [...assessed].sort((a, b) =>
    (order[a.status] - order[b.status]) || (a.resolveDue - b.resolveDue));
  const open = assessed.flatMap((a) => a.clocks
    .filter((c) => c.status === "OPEN" || c.status === "AT_RISK")
    .map((c) => ({ ticket: a.ticket, clock: c.name, due: c.due })))
    .sort((a, b) => a.due - b.due);
  return { assessed: sorted, counts, nextDeadline: open[0] || null, total: assessed.length };
}

// Minimal CSV: ticket,receivedAt,acknowledgedAt,copySentAt,resolvedAt
// Header row required; empty cells mean "not done yet". No quoted commas
// in timestamps, so a strict split is honest here — and tested.
export function parseRegisterCsv(text) {
  const lines = text.trim().split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length < 1) return [];
  const header = lines[0].split(",").map((h) => h.trim());
  const need = ["ticket", "receivedAt"];
  for (const n of need) if (!header.includes(n)) throw new Error(`CSV header missing ${n}`);
  return lines.slice(1).map((line, i) => {
    const cells = line.split(",").map((c) => c.trim());
    if (cells.length !== header.length) throw new Error(`CSV row ${i + 2}: expected ${header.length} cells, got ${cells.length}`);
    const row = {};
    header.forEach((h, j) => { row[h] = cells[j] === "" ? null : cells[j]; });
    return row;
  });
}
