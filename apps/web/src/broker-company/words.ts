/**
 * The words of the company contact's pages and the staff list of its
 * requests. English only: Arabic is parked for the broker edition, so
 * the Arabic reader gets these same words. `{name}` marks a value.
 */
const EN = {
  "add.vehicle": "Add vehicle",
  "remove.vehicle": "Remove vehicle",
  "from": "From",
  "claims": "Claims",
  "claims.lede": "Motor claims on your company vehicles.",
  "claims.motor": "Your motor claims",
  "claims.none": "No motor claims yet.",
  "claims.med": "Staff medical claims",
  "claims.med.one": "1 staff medical claim this year.",
  "claims.med.many": "{n} staff medical claims this year.",
  "claims.med.note": "Medical claims are private to each employee, so " +
    "only the number is shown.",
  "claims.start": "Start a motor claim",
  "docs": "Documents",
  "docs.lede": "Your company's documents. Every file here is a sample.",
  "docs.live": "{n} policies in force",
  "docs.issued": "Issued",
  "docs.company": "Company",
  "docs.licence": "Trade licence",
  "docs.sample": "SAMPLE - fictional",
  "docs.open": "Open the sample (PDF)",
  "docs.licence.note": "Demo: made from your company record.",
  "docs.census": "Member census",
  "docs.census.note": "{n} members. Names and categories only.",
  "docs.download": "Download",
  "docs.policy": "Policy documents",
  "docs.none": "No documents yet.",
  "docs.cards": "Vehicle registration cards",
  "docs.cards.note": "{n} sample registration cards, one for each " +
    "vehicle. The insurance certificate of each vehicle is on the " +
    "Fleet page.",
  "fleet": "Fleet",
  "fleet.none": "Your company has no fleet policy in force.",
  "fleet.vehicles": "Vehicles",
  "fleet.ends": "Cover ends",
  "fleet.cost": "Yearly cost",
  "ask": "Ask for a change",
  "fleet.ask.add": "Request to add a vehicle",
  "fleet.ask.remove": "Request to remove a vehicle",
  "choose": "Choose",
  "fleet.note": "Your broker works out the charge or credit for the " +
    "rest of the policy year and asks the insurer. Demo: nothing is " +
    "sent to an insurer.",
  "send": "Send the request",
  "request": "Request a quotation",
  "request.none": "This request form is not available.",
  "fleet.sent": "Requested: {what}. Your account handler takes it up.",
  "reg.ends": "registration ends",
  "certificate": "Certificate",
  "certificate.title": "Insurance certificate",
  "certificate.close": "Close the certificate",
  "certificate.open": "Open the sample certificate (PDF)",
  "reg.expired": "Expired",
  "reg.renew": "Renew registration",
  "cert.sample": "SAMPLE - fictional",
  "cert.demo": "Demo: this stands in for a certificate. It is not a " +
    "cover document.",
  "ask.joiner": "Request a joiner",
  "ask.newborn": "Request a newborn",
  "ask.leaver": "Request a leaver",
  "relation.employee": "Employee",
  "relation.spouse": "Spouse",
  "relation.child": "Child",
  "female": "Female",
  "male": "Male",
  "joiner.note": "The charge for the rest of the policy year is worked " +
    "out by your broker and invoiced after the insurer replies. Demo: " +
    "nothing is sent to an insurer.",
  "gm": "Group medical",
  "gm.none": "Your company has no group medical policy in force.",
  "gm.cover": "Members in cover",
  "gm.employees": "Employees",
  "gm.dependants": "Dependants",
  "gm.members": "Members",
  "gm.find": "Find a member",
  "gm.all": "Show all {n} members",
  "gm.network": "Network and benefits",
  "gm.joined": "Joined",
  "gm.card.close": "Close the card",
  "gm.card.sample": "SAMPLE - fictional",
  "gm.joining.one": "{n} joiner waiting",
  "gm.joining.many": "{n} joiners waiting",
  "ask.sent": "Request sent: {name}. Your account handler checks it " +
    "today.",
  "ask.sent.leaver": "Request sent: {name} leaves. Your account handler " +
    "checks it today.",
  "leaver.kin": "Their dependants leave cover on the same day: {names}.",
  "ov.policies": "Policies in force",
  "ov.due": "Invoices due",
  "ov.requests": "Open requests",
  "ov.yours": "Your policies",
  "ov.none": "No policies in force.",
  "ov.renewal": "Renewal due",
  "ov.inforce": "In force",
  "ov.quote.one": "A quotation is waiting for you",
  "ov.quote.many": "{n} quotations are waiting for you",
  "ov.quote.open": "Open the quotation",
  "ov.property": "{n} property policies (offices, shops, warehouses)",
  "ov.property.open": "Open Property",
  "ov.demo": "Demo: this is a sample client app with fictional data.",
  "ov.asks": "Your open requests",
  "ov.asks.none": "No open requests. Ask for a joiner, a leaver or a " +
    "vehicle change from Group medical or Fleet.",
  "ov.due.item": "Due",
  "ov.pay": "Open payments",
} as const;

export type CoKey = keyof typeof EN;

export const say = (k: CoKey, vars?: Record<string, string | number>)
  : string => EN[k].replace(/\{(\w+)\}/g, (all, n: string) =>
  vars?.[n] === undefined ? all : String(vars[n]));
