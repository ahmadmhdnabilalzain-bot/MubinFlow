/**
 * Words of the broker Homes (J1). Arabic is parked by the owner for the
 * broker edition: the Arabic reading repeats the English until a native
 * review writes it. British spelling; no price, no promised date, no
 * authority named.
 */
export const N = (n: number, one: string, many: string): string =>
  `${n} ${n === 1 ? one : many}`;

export const W = {
  dateLine: "{date} · {company}",
  seatHeading: {
    gm: "Your book at a glance",
    manager: "Your team today",
    handler: "Your clients today",
    "back-office": "Back office today",
  },
  groups: {
    book: "Book of business",
    renewals: "Renewals due",
    money: "Premiums",
    claims: "Claims",
    commission: "Commission",
    cross: "Cross-sell",
    pipeline: "Team pipeline by stage",
    newLeads: "New leads",
    quotes: "Quotations and renewals",
    risk: "Renewals at risk",
    attention: "Needs your attention",
    reconcile: "Reconcile and invoice",
    mine: "My work",
    messages: "Messages",
    collect: "Premiums to collect",
    links: "Payment links",
    statements: "Statements to reconcile",
    group: "Group medical",
  },
  /** The tile labels on the Homes (the words a figure is read by). */
  tiles: {
    newLeads: "New leads to assign",
    policies: "Policies in force",
    expiry: "Client documents expiring",
    premium: "Annual premium in force",
    overdue: "Overdue premiums",
    late: "Past the insurer follow-up target",
    mismatch: "Mismatches waiting for sign-off",
    cross: "Cross-sell chances",
    waitingClient: "Waiting for the client",
    pastValid: "Past their valid-until day",
    toPlace: "Accepted, cover to place",
    noQuote: "Ending within 30 days, no quote yet",
    myQuotes: "My quotations waiting",
    myRenew: "My renewals due in 30 days",
    myClaims: "My clients' open claims",
    myOwed: "My clients' overdue premiums",
    myMessages: "Messages waiting for a reply",
    myEndorse: "Group medical changes for me",
    due: "Premiums due",
    overdueNow: "Overdue",
    links: "Payment links sent",
    statements: "Insurer statements to reconcile",
    endorse: "Group medical changes to invoice",
  },
  foot: "Each figure opens the page it is worked out on.",
  demo: "Demo: every figure is worked out from the sample book.",
};

export const STAGE_WORD: Record<string, string> = {
  lead_intake: "Lead intake", risk_assessment: "Risk assessment",
  insurer_submission: "Insurer submission",
  quote_comparison: "Quote comparison", binding: "Binding",
  issued: "Issued",
};
