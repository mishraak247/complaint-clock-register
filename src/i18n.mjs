// EN / HI / MR strings. Key parity across locales is asserted in tests.
export const STRINGS = {
  en: {
    title: "Complaint Clock Register",
    tagline: "Every complaint clock, exact to the hour — acknowledge in 48 hours, send the recorded copy, resolve in one calendar month.",
    received: "Complaint received",
    acknowledgeBy: "Acknowledge by",
    copyBy: "Send recorded copy by",
    resolveBy: "Resolve by",
    status_BREACHED: "BREACHED",
    status_AT_RISK: "AT RISK",
    status_OPEN: "OPEN",
    status_DONE_ON_TIME: "DONE ON TIME",
    status_DONE_LATE: "DONE LATE",
    copyNotRequired: "Recorded copy not required for this receipt date",
    ackSubject: "Your complaint {ticket} — received",
    ackBody: "Dear customer,\n\nWe have received your complaint {ticket} on {received}. We will resolve it by {resolveBy}.\n\nA copy of your complaint exactly as recorded:\n---\n{complaint}\n---\n\nIf anything above is wrong, reply to this message and quote {ticket}.",
    notLegalAdvice: "Workflow aid, not legal advice. Verify deadlines against the official rule text for your business.",
  },
  hi: {
    title: "शिकायत घड़ी रजिस्टर",
    tagline: "हर शिकायत की समय-सीमा, घंटे तक सटीक — 48 घंटे में पावती, दर्ज प्रति भेजें, एक कैलेंडर माह में समाधान।",
    received: "शिकायत प्राप्त हुई",
    acknowledgeBy: "पावती की अंतिम समय-सीमा",
    copyBy: "दर्ज प्रति भेजने की अंतिम समय-सीमा",
    resolveBy: "समाधान की अंतिम तिथि",
    status_BREACHED: "समय-सीमा टूटी",
    status_AT_RISK: "जोखिम में",
    status_OPEN: "खुली",
    status_DONE_ON_TIME: "समय पर पूर्ण",
    status_DONE_LATE: "देर से पूर्ण",
    copyNotRequired: "इस प्राप्ति तिथि के लिए दर्ज प्रति आवश्यक नहीं",
    ackSubject: "आपकी शिकायत {ticket} — प्राप्त हुई",
    ackBody: "प्रिय ग्राहक,\n\nआपकी शिकायत {ticket} हमें {received} को प्राप्त हुई। हम {resolveBy} तक इसका समाधान करेंगे।\n\nआपकी शिकायत की प्रति, ठीक जैसी दर्ज है:\n---\n{complaint}\n---\n\nऊपर कुछ गलत हो तो इस संदेश का उत्तर दें और {ticket} लिखें।",
    notLegalAdvice: "यह कार्य-प्रवाह सहायक है, कानूनी सलाह नहीं। अपनी समय-सीमाएँ आधिकारिक नियम पाठ से जाँचें।",
  },
  mr: {
    title: "तक्रार घड्याळ नोंदवही",
    tagline: "प्रत्येक तक्रारीची मुदत, तासापर्यंत अचूक — 48 तासांत पोचपावती, नोंदवलेली प्रत पाठवा, एका कॅलेंडर महिन्यात निराकरण.",
    received: "तक्रार मिळाली",
    acknowledgeBy: "पोचपावतीची अंतिम मुदत",
    copyBy: "नोंदवलेली प्रत पाठवण्याची अंतिम मुदत",
    resolveBy: "निराकरणाची अंतिम तारीख",
    status_BREACHED: "मुदत चुकली",
    status_AT_RISK: "धोक्यात",
    status_OPEN: "खुली",
    status_DONE_ON_TIME: "वेळेत पूर्ण",
    status_DONE_LATE: "उशिरा पूर्ण",
    copyNotRequired: "या प्राप्ती तारखेसाठी नोंदवलेली प्रत आवश्यक नाही",
    ackSubject: "तुमची तक्रार {ticket} — मिळाली",
    ackBody: "प्रिय ग्राहक,\n\nतुमची तक्रार {ticket} आम्हाला {received} रोजी मिळाली. आम्ही {resolveBy} पर्यंत तिचे निराकरण करू.\n\nतुमच्या तक्रारीची प्रत, जशी नोंदवली आहे तशीच:\n---\n{complaint}\n---\n\nवर काही चूक असल्यास या संदेशाला उत्तर द्या आणि {ticket} लिहा.",
    notLegalAdvice: "हे कामकाजासाठीचे साधन आहे, कायदेशीर सल्ला नाही. तुमच्या मुदती अधिकृत नियम मजकुराशी तपासा.",
  },
};

export function t(locale, key, vars = {}) {
  const pack = STRINGS[locale] || STRINGS.en;
  let s = pack[key] ?? STRINGS.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}
