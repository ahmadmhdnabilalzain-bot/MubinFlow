import type { Crumb } from "../ui/templates";

/** The words every page of the module carries (English; Arabic parked). */
export const MONTH_TEXT = "October 2026";

/** The one plain line that says the data is simulated. */
export const DEMO_LINE = "Demo: the insurers' statements are sample " +
  "data. Nothing is sent to an insurer and nothing is paid from here.";

export const HOME_CRUMB: Crumb = { label: "Commission from insurers",
  href: "#/broker-commissions/overview" };

export const href = (...rest: string[]): string =>
  `#/broker-commissions/${rest.map(encodeURIComponent).join("/")}`;

/** The page words, in one place (English; Arabic is parked). */
export const W = {
  expectedTitle: "Expected commission",
  all: "All",
  october: "October",
  toLook: "To look at",
  policy: "Policy",
  insurer: "Insurer",
  line: "Line",
  rate: "Rate",
  expected: "Expected",
  /** What the insurer's statement lists. The cash is "received". */
  received: "On the statement",
  status: "Status",
  about: "About",
  month: "Month",
  netPremium: "Net premium",
  rateOnFile: "Rate on file",
  overviewTitle: "Commission from insurers",
  receivedThisMonth: "Commission on the statements",
  difference: "Difference",
  openLines: "Open lines",
  splitsTitle: "Producer commission",
  paidOnBook: "Commission paid on the broker's policies",
  payee: "Payee",
  lines: "Lines",
  share: "Share",
  commissionPaid: "Commission paid",
  amount: "Amount",
  statementsTitle: "Insurer statements",
  takeBack: "Take back the sign-off",
  markReceived: "Mark commission as received",
  takeBackReceived: "Take back the mark as received",
  houseShare: "Agency share (the remainder)",
  peopleShare: "Producers and account handlers",
  heldLine: "Paid on a policy not in our book: nobody is paid from it",
  noGap: "The shares add up to all the commission on the statements.",
  gapStart: "The shares are lower than the commission on the statements by",
  gapBecause: "because",
  gapHeld: "was paid on a policy that is not in our book, and nobody is " +
    "paid from it",
  gapAnd: ", and ",
  gapOther: "is not yet shared",
  tieHead: "How the shares add up to the commission",
  signOff: "Sign off",
  toResolve: "To resolve",
  allLines: "All lines",
  statement: "Statement",
  receivedOn: "Received on",
  matchedLines: "Matched lines",
  onStatement: "On the statement",
  undo: "Undo",
  matched: "Matched",
  notOnStatement: "not on the statement",
  allMatch: "Every line matches what we expected.",
  vatTitle: "Brokerage income and VAT",
  vatOn: "VAT on brokerage income",
  invoice: "Invoice",
  commission: "Commission",
  invoiceTotal: "Invoice total",
  commissionNet: "Commission earned, net of VAT",
  feeNet: "Broker fees charged to clients, net of VAT",
  feeLine: "Fee, net of VAT",
  incomeNet: "Brokerage income, net",
  vatAt5: "VAT at 5% on that income",
  incomeWithVat: "Income with VAT",
  journalHead: "Journal for the month",
  debit: "Debit",
  credit: "Credit",
  chartHead: "The accounts these journals use (the ledger's chart)",
  feeInvoicesHead: "Fee invoices this month",
  journalLede: "The same journals are posted in the ledger.",
  journalLink: "Open the ledger journals",
} as const;
