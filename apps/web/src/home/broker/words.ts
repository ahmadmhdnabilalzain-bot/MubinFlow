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
  foot: "Each figure opens the page it is worked out on.",
  demo: "Demo: every figure is worked out from the sample book.",
};

export const STAGE_WORD: Record<string, string> = {
  lead_intake: "Lead intake", risk_assessment: "Risk assessment",
  insurer_submission: "Insurer submission",
  quote_comparison: "Quote comparison", binding: "Binding",
  issued: "Issued",
};
