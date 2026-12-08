import type {
  Channel, ClaimKind, ClaimState, PaymentMethod,
} from "./source";
import type { KitTone } from "../ui/kit/tone";
import { CLIENT_WORD as C } from "../broker-claim-words";
import { useLocale } from "../i18n/LocaleProvider";
import { AR } from "./words-ar";

/**
 * The client's words for what the data calls things. English only for
 * now (Arabic is parked by the owner). Plain and short: what is
 * happening to my claim, not what the insurer's system calls it.
 */

export const SIMULATED_NOTE =
  "Demo: messages, payment links and documents here are simulated "
  + "with sample data.";
export const PAY_NOTE =
  "Demo: payment links. Pay by card, wallet or instalments.";

export const CLAIM_STATUS: Record<ClaimState,
  { word: string; tone: KitTone; tell: string }> = {
  started: { word: C.started, tone: "neutral",
    tell: "Your claim is started. Send it when you are ready." },
  submitted: { word: C.submitted, tone: "info",
    tell: "Claim submitted. Your handler checks it today." },
  received: { word: C.received, tone: "info",
    tell: "Your handler has your claim and is checking it." },
  "sent-to-insurer": { word: C["sent-to-insurer"], tone: "info",
    tell: "Sent to the insurer. We will tell you when they reply." },
  "sent-to-tpa": { word: C["sent-to-tpa"], tone: "info",
    tell: "Sent to the insurer's health administrator. We will tell "
      + "you when they reply." },
  registered: { word: C.registered, tone: "info",
    tell: "The insurer has registered your claim." },
  "surveyor-inspection": { word: C["surveyor-inspection"], tone: "info",
    tell: "A surveyor is inspecting the damage." },
  "repair-order-issued": { word: C["repair-order-issued"], tone: "info",
    tell: "The repair order is issued to the garage." },
  "parts-ordered": { word: C["parts-ordered"], tone: "info",
    tell: "The garage has ordered the parts." },
  "in-repair": { word: C["in-repair"], tone: "info",
    tell: "Your vehicle is being repaired." },
  "ready-for-collection": { word: C["ready-for-collection"], tone: "positive",
    tell: "Your vehicle is ready to collect." },
  "documents-needed": { word: C["documents-needed"], tone: "attention",
    tell: "We need a few documents from you to send it on." },
  "documents-complete": { word: C["documents-complete"], tone: "info",
    tell: "We have all your documents. Next we send the claim." },
  "packet-sent": { word: C["packet-sent"], tone: "info",
    tell: "Your claim papers are with the insurer." },
  "insurer-reviewing": { word: C["insurer-reviewing"], tone: "info",
    tell: "The insurer is looking at your claim." },
  "tpa-reviewing": { word: C["tpa-reviewing"], tone: "info",
    tell: "The insurer's health administrator is looking at it." },
  accepted: { word: C.accepted, tone: "positive",
    tell: "The insurer has accepted your claim." },
  paid: { word: C.paid, tone: "positive",
    tell: "Your claim is paid." },
  valuation: { word: C.valuation, tone: "info",
    tell: "We are working out the value of your vehicle." },
  checklist: { word: C.checklist, tone: "attention",
    tell: "A few papers are needed to settle your claim." },
  settled: { word: C.settled, tone: "positive",
    tell: "Your claim is settled." },
  declined: { word: C.declined, tone: "critical",
    tell: "The insurer declined it. Your handler can explain why." },
  "more-information-needed": { word: C["more-information-needed"],
    tone: "attention",
    tell: "The insurer asked for more information." },
  authorised: { word: C.authorised, tone: "positive",
    tell: "The insurer has agreed to the treatment." },
  closed: { word: C.closed, tone: "neutral",
    tell: "This claim is closed." },
};

export const CLAIM_KIND: Record<ClaimKind, string> = {
  motor: "Motor claim",
  medical_reimbursement: "Medical reimbursement",
  pre_auth: "Treatment agreement request",
};

export const CHANNEL_WORD: Record<Channel, string> = {
  call: "Call", sms: "SMS", email: "Email", whatsapp: "WhatsApp",
};

export const METHOD_WORD: Record<PaymentMethod, string> = {
  card: "Card", wallet: "Wallet", transfer: "Bank transfer",
  instalment: "Instalment",
};

export const POLICY_STATUS: Record<string,
  { word: string; tone: KitTone }> = {
  live: { word: "Active", tone: "positive" },
  placing: { word: "Being arranged", tone: "info" },
  "cover-confirmed": { word: "Cover confirmed", tone: "info" },
  issued: { word: "Policy ready", tone: "positive" },
  "renewal-due": { word: "Renewal due", tone: "attention" },
  lapsed: { word: "Ended", tone: "neutral" },
  cancelled: { word: "Cancelled", tone: "neutral" },
  renewed: { word: "Renewed", tone: "neutral" },
};

export const KIND_WORD: Record<string, string> = {
  motor_comprehensive: "Motor, comprehensive",
  motor_third_party: "Motor, third party",
  medical_individual: "Medical, individual",
  medical_family: "Medical, family",
  medical_group: "Medical, group",
  home: "Home insurance",
};

/** The words on My cover and My network. Arabic is in `words-ar.ts`. */
export const EN = {
  "cover.title": "My cover",
  "cover.lede": "What each policy covers, in plain words.",
  "cover.none": "No policies yet.",
  "cover.policy": "Policy",
  "cover.to": " to ",
  "cover.cost": "Yearly cost with VAT:",
  "cover.benefits": "Benefits and limits",
  "cover.addons": "Add-ons",
  "cover.included": "Included",
  "cover.optional": "Optional, {price} a year",
  "cover.notoffered": "Not offered",
  "cover.cards": "Digital insurance cards",
  "cover.cards.sub": "Show this on your phone.",
  "cover.valid": "Valid until",
  "cover.nocards": "No cards for this policy.",
  "cover.waitingTag": "with the insurer",
  "cover.waiting": "Payment received. Your policy is with the insurer.",
  "cover.waitingCards": "Payment received. Your policy is with the " +
    "insurer; cards come when it is issued.",
  "cover.terms": "Terms and conditions",
  "net.title": "My network",
  "net.sub": "Where to use your cover. Sample places.",
  "net.lede": "Where to use your cover. Sample places for the demo.",
  "net.medical": "Medical network",
  "net.tier": "{tier} network",
  "net.plan": "Plan",
  "net.emirate": "Emirate",
  "net.allEmirates": "All emirates",
  "net.specialty": "Specialty",
  "net.anySpecialty": "Any specialty",
  "net.count.one": "{n} place. Co-pay and limits are under My cover.",
  "net.count.many": "{n} places. Co-pay and limits are under My cover.",
  "net.noplace": "No place matches. Try another emirate or specialty.",
  "net.hospital": "Hospital",
  "net.clinic": "Clinic",
  "net.pharmacy": "Pharmacy",
  "net.garages": "Garages near me",
  "net.repairType": "Repair type:",
  "net.agency": "Agency repair",
  "net.insurerGarages": "The insurer's network garages",
  "net.garage": "Network garage",
  "net.about": "about",
  "net.nogarage": "No garage in this emirate in the sample list.",
  "net.noactive": "No active policy, so no network to show.",
  "claims.title": "Claims",
  "claims.lede": "Start a claim and follow it here.",
  "claims.start": "Start a claim",
  "claims.type": "Claim type",
  "claims.choose": "What happened?",
  "claims.motor": "Motor accident",
  "claims.medical": "Medical bill",
  "claims.home": "Home: water, theft, fire or damage",
  "claims.motorSoon": "The motor claim form (client intake) opens here "
    + "once it is connected. Until then, message your account handler.",
  "claims.needMotor": "You have no motor policy in force to claim on. " +
    "Message your account handler.",
  "claims.motorPolicy": "Policy and vehicle",
  "claims.motorDemo": "Demo: the police report and the photos are " +
    "samples marked SAMPLE - fictional. Nothing is uploaded.",
  "claims.motorDone": "Your claim number is {no}. We will tell you " +
    "when it moves.",
  "claims.another": "Start another claim",
  "claims.mine": "My claims",
  "claims.none": "You have no claims.",
  "claims.filed": "Filed",
  "claims.latest": "Latest: {note}",
  "claims.claimed": "Claimed",
  "claims.noAmount": "Amount not known yet",
  "claims.paid": ". Paid",
  "claims.needPolicy": "You need an active medical policy to claim a "
    + "medical bill.",
  "claims.errAmount": "Enter the bill amount.",
  "claims.errFuture": "The visit cannot be in the future.",
  "claims.errBill": "Attach the bill.",
  "claims.policy": "Policy",
  "claims.who": "Who was treated",
  "claims.visit": "Date of visit",
  "claims.amount": "Amount on the bill (AED)",
  "claims.attach": "Attach the bill (sample file)",
  "claims.send": "Send claim",
  "claims.demo": "Demo: the claim is simulated. Your account handler "
    + "follows it with the insurer.",
  "docs.title": "Documents",
  "docs.lede": "Your certificates and policy papers. Sample files.",
  "docs.certificates": "Certificates",
  "docs.schedules": "Policy schedules",
  "docs.papers": "My papers",
  "docs.cards": "Insurance cards",
  "docs.cardOf": "Digital insurance card, {name}",
  "docs.cardOpen": "Open on My cover",
  "docs.cardSample": "SAMPLE - fictional",
  "docs.add": "Add a paper to your file",
  "docs.certWait": "Your certificate is ready once the premium is paid.",
  "docs.none": "Nothing here yet.",
  "docs.holder": "Holder:",
  "docs.issued": "Issued",
  "docs.valid": "Valid until",
  "home.welcome": "Welcome, {name}",
  "home.lede": "Your cover, payments and claims in one place.",
  "home.inForce": "Policies in force",
  "home.dueCount": "Payments due",
  "home.openClaims": "Open claims",
  "home.attention": "Needs your attention",
  "home.nothing": "Nothing needs you today.",
  "home.paymentDue": "Payment due",
  "home.pastDue": "Past due",
  "home.dueWhen": "Due {when}",
  "home.dueOn": ", due",
  "home.renewal": "Renewal due",
  "home.endsWhen": "Ends {when}",
  "home.ends": "Ends",
  "home.handler": "Your account handler will be in touch.",
  "home.openClaim": "Open claim",
  "home.policies": "My policies",
  "home.noPolicies": "No active policies.",
  "home.until": "Until",
  "when.today": "today",
  "when.in.one": "in 1 day",
  "when.in.many": "in {n} days",
  "when.ago.one": "1 day ago",
  "when.ago.many": "{n} days ago",
  "msg.title": "Messages",
  "msg.lede": "Your conversation with your account handler.",
  "msg.chat": "Conversation",
  "msg.none": "No messages yet.",
  "msg.call": "Phone call",
  "msg.you": "You",
  "msg.app": "App",
  "msg.appNote": "Demo: nothing was sent. Your handler replies within "
    + "one working day.",
  "msg.handler": "Your handler",
  "msg.write": "Write to your account handler",
  "msg.send": "Send",
  "pay.title": "Payments",
  "pay.lede": "What is due, and what you have paid.",
  "pay.card": "Card",
  "pay.wallet": "Wallet",
  "pay.instalments": "Instalments",
  "pay.due": "Due",
  "pay.thanks": "Thank you. Your payment is recorded in this demo.",
  "pay.nothing": "Nothing is due.",
  "pay.fee": "Service fee",
  "pay.change": "Policy change",
  "pay.premium": "Premium",
  "pay.policy": ", policy {no}",
  "pay.dueDot": ". Due",
  "pay.already": "Already paid",
  "pay.link": "Link: {url}",
  "pay.byLink": "Pay by link",
  "pay.instalments.title": "Instalments",
  "pay.instalment": "Instalment {n},",
  "pay.paid": "Paid",
  "pay.history": "Paid",
  "pay.noneYet": "No payments yet.",
  "pay.review": "Review your payment",
  "pay.reviewInvoice": "Invoice {no}",
  "pay.reviewAmount": "Amount to pay",
  "pay.reviewHow": "Paid by",
  "pay.noCharge": "Demo: nothing is charged.",
  "pay.confirm": "Confirm payment",
  "pay.back": "Back",
  "pay.planTitle": "Your instalment plan",
  "pay.planNote": "Nothing is paid yet. This is the plan; you pay one "
    + "instalment at a time.",
  "pay.payNext": "Pay instalment {n}",
  "pay.unpaid": "Not paid yet",
  "pay.stillOwed": "Still to pay",
  "pay.receipt": "Receipt",
  "pay.receiptNo": "Receipt {no}",
  "pay.receiptSample": "SAMPLE - fictional. Demo: nothing was charged.",
  "quotes.title": "Your quotation",
  "quotes.lede": "Compare the options side by side. Totals include 5% VAT.",
  "quotes.none": "You have no quotation waiting for you.",
  "quotes.demo": "Demo: quotes come from the sample insurer panel. "
    + "Nothing is sent to an insurer.",
  "quotes.option": "Option {letter}",
  "quotes.recommended": "Recommended by your handler",
  "quotes.insurer": "Insurer",
  "quotes.cover": "Cover",
  "quotes.excess": "Excess",
  "quotes.addons": "Add-ons",
  "quotes.addonsNone": "None chosen",
  "quotes.benefits": "What is covered",
  "quotes.premium": "Premium",
  "quotes.fee": "Our fee",
  "quotes.vat": "VAT (5%)",
  "quotes.total": "Total",
  "quotes.validUntil": "Valid until {date}",
  "quotes.accept": "Accept this option",
  "quotes.acceptAria": "Accept option {letter}, {insurer}",
  "quotes.expired": "This quotation has expired. Ask your handler for a "
    + "new one.",
  "quotes.chosen": "You chose option {letter} on {date}. We are "
    + "arranging your cover with the insurer.",
  "quotes.chosenAt": "Recorded at {time} through {channel}.",
  "quotes.channel.portal": "the client app",
  "quotes.channel.other": "your handler",
  "quotes.homeOpen": "Your quotation: {n} options, valid until {date}",
  "quotes.homeChosen": "Your quotation: option {letter} chosen",
  "quotes.homeExpired": "Your quotation has expired",
  "quotes.open": "See your quotation",
  "quotes.back": "All quotations",
  "newquote.title": "Get a new quote",
  "newquote.lede": "Choose the cover you want a quote for. We fill in " +
    "your details, so check them and carry on.",
  "newquote.motor": "Motor quote",
  "newquote.motor.line": "A car: your details, the car, then quotes.",
  "newquote.health": "Health quote",
  "newquote.health.line": "Medical cover for you or your family.",
  "newquote.home": "Home quote",
  "newquote.home.line": "Your flat or villa and what is in it.",
  "newquote.demo": "Demo: quotes come from the sample insurer panel. " +
    "Nothing is charged.",
  "quotes.notFound": "We cannot find that quotation in your account.",
  "quotes.error": "We could not record your choice. Message your "
    + "handler.",
  "quotes.line.motor": "Motor",
  "quotes.line.medical": "Medical",
} as const;

export type WordKey = keyof typeof EN;
type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR[k] : undefined) ?? EN[k], v);

/** The page's words in the page's language. */
export const useWords = (): Say => sayIn(useLocale().lang);

/** "in 12 days", "today", "3 days ago". */
export function whenWords(days: number, say: Say = sayIn("en")): string {
  if (days === 0) return say("when.today");
  const n = Math.abs(days);
  return say(`when.${days > 0 ? "in" : "ago"}.${n === 1 ? "one" : "many"}`,
    { n });
}
