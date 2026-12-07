import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word on the client pages. The owner has parked Arabic for the
 * broker edition: the Arabic reader gets the English text through the
 * one fallback below (a missing Arabic entry is the English one), so a
 * later translation changes this file only.
 */
export const EN = {
  "title": "Clients",
  "lede": "Every client of the agency: people, households and " +
    "companies, with their cover. Demo: all data is fictional.",
  "search": "Search by name, phone or email",
  "seg.all": "All clients",
  "seg.motor": "Motor",
  "seg.medical": "Medical",
  "seg.renewal": "Renewal due",
  "seg.pastdue": "Overdue",
  "producer": "Producer",
  "producer.all": "All producers",
  "empty": "No client matches.",
  "col.client": "Client",
  "col.cover": "Cover",
  "col.next": "Next end",
  "col.due": "Overdue",
  "none": "None",
  "no.cover": "No cover with us yet",
  "household.of": "Household of {name}",
  "kind.company": "Company",
  "kind.person": "Person",
  "back": "Clients",
  "pastdue.title": "Premium overdue",
  "pastdue.one": "1 invoice is overdue. Waiting for the client to " +
    "pay: the account handler contacts them before the next renewal.",
  "pastdue.many": "{n} invoices are overdue. Waiting for the client to " +
    "pay: the account handler contacts them before the next renewal.",
  "pastdue.why": "How this is worked out: an invoice is overdue when " +
    "its state is overdue, or it is unpaid or part paid past its due " +
    "day. On an instalment plan only the missed instalments count. " +
    "The amount is what is left to pay. Home, Insights and the past " +
    "due premiums page use the same rule.",
  "cross.title": "Cross-sell",
  "cross.medical": "Has motor cover, no medical cover. Offer medical.",
  "cross.motor": "Has medical cover, no motor cover. Offer motor.",
  "sec.contact": "Contact",
  "sec.household": "Household",
  "sec.company": "Company",
  "sec.vehicles": "Vehicles",
  "sec.policies": "Policies",
  "sec.claims": "Claims",
  "sec.quotes": "Quotations",
  "sec.messages": "Latest messages",
  "sec.consent": "Consent",
  "sec.docs": "Documents",
  "sec.invoices": "Premium invoices",
  "invoice.due": "Due {date}",
  "phone": "Phone",
  "email": "Email",
  "emirate": "Emirate",
  "channel": "Preferred channel",
  "since": "Client since",
  "producer.is": "Producer",
  "handler.is": "Account handler",
  "eid": "Emirates ID",
  "visa": "Visa expires",
  "head": "Head",
  "spouse": "Spouse",
  "children": "Children",
  "beneficiaries": "Beneficiaries",
  "contact.person": "Contact person",
  "employees": "Staff covered",
  "fleet": "Fleet",
  "no.policies": "No policy yet.",
  "no.claims": "No claim.",
  "no.vehicles": "No vehicle on record.",
  "no.quotes": "No quotation.",
  "no.messages": "No message yet.",
  "no.docs": "No document.",
  "sample": "SAMPLE - fictional",
  "all.messages": "All {n} messages",
  // Status words: every policy, claim, invoice and quotation status.
  "st.placing": "Being placed", "st.cover-confirmed": "Cover confirmed",
  "st.issued": "Issued", "st.live": "Live", "st.renewal-due": "Renewal due",
  "st.renewed": "Renewed", "st.lapsed": "Lapsed", "st.cancelled": "Cancelled",
  "st.invoiced": "Invoiced", "st.link-sent": "Payment link sent",
  "st.paid": "Paid", "st.part-paid": "Part paid", "st.overdue": "Overdue",
  "st.credited": "Credited", "st.refunded": "Refunded",
  "st.draft": "Draft", "st.shared": "Shared", "st.accepted": "Accepted",
  "st.declined": "Declined", "st.expired": "Expired",
  "st.started": "Started", "st.submitted": "Submitted",
  "st.received": "Received", "st.sent-to-insurer": "Sent to the insurer",
  "st.registered": "Registered",
  "st.surveyor-inspection": "Surveyor inspection",
  "st.repair-order-issued": "Repair order issued",
  "st.parts-ordered": "Parts ordered", "st.in-repair": "In repair",
  "st.ready-for-collection": "Ready for collection",
  "st.documents-needed": "Documents needed",
  "st.documents-complete": "Documents complete",
  "st.packet-sent": "Packet sent to the insurer",
  "st.insurer-reviewing": "Insurer reviewing",
  "st.valuation": "Valuation", "st.checklist": "Checklist",
  "st.settled": "Settled", "st.closed": "Closed",
  "st.sent-to-tpa": "Sent to the TPA",
  "st.tpa-reviewing": "With the TPA for review",
  "st.more-information-needed": "More information needed",
  "st.authorised": "Authorised",
  "pref.call": "Phone call", "pref.sms": "Text message (SMS)",
  "pref.email": "Email", "pref.whatsapp": "WhatsApp",
  "via.call": "by phone call", "via.sms": "by text message",
  "via.email": "by email", "via.whatsapp": "by WhatsApp",
  "via.in_person": "in person", "via.web_form": "on the web form",
  "tl.call": "Call", "tl.sms": "Text message", "tl.email": "Email",
  "tl.whatsapp": "WhatsApp", "tl.in": "from the client",
  "tl.out": "to the client", "tl.duration": "{m} min {s} s",
  "tl.recorded": ", recorded with consent",
  "tl.consent": ", consent given", "tl.noConsent": ", no recording consent",
  "msg.demo": "Demo: messages are simulated.",
  "consent.marketing": "Marketing messages",
  "consent.call_recording": "Call recording",
  "consent.data_sharing": "Data sharing",
  "consent.given": "Given",
  "consent.withdrawn": "Withdrawn",
  "consent.none": "Not recorded",
  "consent.on": "on {when}, {channel}",
  "ends": "Ends {date}",
  "figure.policies": "Live policies",
  "figure.premium": "Live premium (with VAT)",
  "figure.claims": "Open claims",
  "figure.pastdue": "Overdue",
  "figure.why": "Why this figure",
  "figure.why.premium": "Total with VAT of the live policies below.",
  "figure.why.policies": "Policies whose status is live today.",
  "figure.why.claims": "Claims not yet settled, declined or closed.",
  "figure.why.pastdue": "Invoices past their due day, still unpaid.",
  "vehicle.reg": "{plate}, registration expires {date}",
  "quote.valid": "Valid until {date}",
  "doc.uploaded": "Sample document, added {date}",
  "doc.expires": "Expires {date}",
  "detail.back": "Back to {name}",
  "detail.missing": "This record is not on this client's page.",
  "notfound.title": "Client not found",
  "notfound.body": "No client has this reference.",
} as const;

export type WordKey = keyof typeof EN;
export type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

/** Arabic is parked: every entry falls back to the English one. */
const AR: Partial<Record<WordKey, string>> = {};

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, n: string) =>
    v[n] === undefined ? all : String(v[n]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR[k] : undefined) ?? EN[k], v);

export const useWords = (): Say => sayIn(useLocale().lang);
