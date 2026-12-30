// Acknowledgement letter generator. The recorded complaint is reproduced
// VERBATIM — that is the whole point of the copy duty — never summarised.
import { assessComplaint } from "./core.mjs";
import { t } from "./i18n.mjs";

export function formatInZone(instant, timeZone, locale = "en") {
  return new Intl.DateTimeFormat(locale === "en" ? "en-IN" : `${locale}-IN`, {
    timeZone, dateStyle: "medium", timeStyle: "short",
  }).format(instant);
}

export function acknowledgementLetter(input, options = {}) {
  const locale = options.locale || "en";
  const a = assessComplaint(input, options);
  if (!input.ticket) throw new Error("ticket is required for the letter");
  if (!input.complaintText) throw new Error("complaintText is required — the copy must be verbatim");
  const vars = {
    ticket: input.ticket,
    received: formatInZone(a.receivedAt, a.timeZone, locale),
    resolveBy: formatInZone(a.resolveDue, a.timeZone, locale),
    complaint: input.complaintText,
  };
  return {
    subject: t(locale, "ackSubject", vars),
    body: t(locale, "ackBody", vars),
    assessment: a,
  };
}
