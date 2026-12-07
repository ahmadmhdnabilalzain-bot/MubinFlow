/**
 * CRM words for binding and issue (broker edition). Arabic is parked by
 * the owner: the Arabic record repeats the English (the project's
 * fallback) until a native review writes it. Same keys, same
 * placeholders.
 */
export const EN_BRK = {
  "brk.title": "Bind and issue",
  "brk.demo": "Demo: a placement is recorded here and no insurer " +
    "system is called. Certificates and invoices are samples.",
  "brk.na": "This page is not available for your seat.",
  "brk.f.ready": "Accepted, ready to place",
  "brk.f.placed": "Sent to the insurer",
  "brk.f.confirmed": "Cover confirmed, to issue",
  "brk.f.issued": "Issued, premium due",
  "brk.f.paid": "Premium paid",
  "brk.ready": "Ready to place",
  "brk.ready.none": "No accepted quotation is waiting to be placed. " +
    "Mark a quotation accepted first.",
  "brk.placements": "Placements",
  "brk.placements.none": "Nothing has been placed yet.",
  "brk.premium": "Premium and fee",
  "brk.vat": "VAT {pct}% on the quotation total",
  "brk.with": "Placed with",
  "brk.place": "Place with insurer",
  "brk.placed.on": "Placed {day}",
  "brk.policy": "Policy {no}",
  "brk.issue": "Issue policy number",
  "brk.pay": "Record premium paid (demo)",
  "brk.cert": "Certificate (sample)",
  "brk.inv": "Invoice (sample)",
  "brk.step.placing": "Sent to the insurer, waiting for their reply",
  "brk.step.cover-confirmed": "Cover confirmed by the insurer",
  "brk.step.issued": "Policy issued",
  "brk.paid": "Premium paid",
  "brk.unpaid": "Premium not yet paid",
  "brk.issueNotYours": "Only {owner}, who owns this opportunity, or a " +
    "manager can issue the policy number.",
  "brk.confirm": "Record the insurer's cover note (demo)",
} as const;
export const AR_BRK: Record<keyof typeof EN_BRK, string> = { ...EN_BRK };
