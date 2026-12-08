/** Broker premiums (W9b): the page words. */
export const bkPrem = {
  demoNote: "Demo: payment links. Payment links are simulated: they lead " +
    "nowhere and nothing is charged. Clients pay by card, wallet or " +
    "instalments.",
  title: "Premiums",
  lede: "Premium invoices per policy, what has been paid and what is " +
    "still owed.",
  pastDueTitle: "Overdue premiums",
  pastDueLede: "The rule: an invoice is overdue when its state is " +
    "overdue, or it is unpaid or part paid past its due day; on an " +
    "instalment plan only the missed instalments count. Home, " +
    "Insights, Client 360 and renewals read this same list.",
  cashTitle: "Cash flow by line of business",
  cashPeriod: "To 27 October 2026",
  cashNote: "Demo figures from the sample broker book. Cash is what " +
    "clients paid on invoices; credit notes are the unused days of " +
    "cancelled policies. Broker records only.",
  colInvoice: "Invoice",
  colClient: "Client",
  colPolicy: "Policy",
  colLine: "Line",
  colKind: "Kind",
  colTotal: "Total",
  colPaid: "Paid",
  colOwed: "Owed",
  colDue: "Due",
  colStatus: "Status",
  colLate: "Days late",
  colBilled: "Billed",
  colCollected: "Collected",
  colCredited: "Credit notes",
  colOutstanding: "Outstanding",
  colNet: "Net cash",
  lineMotor: "Motor",
  lineMedical: "Medical",
  lineHome: "Home",
  lineProperty: "Company property",
  kindPremium: "Premium",
  kindEndorsement: "Endorsement",
  kindFee: "Broker fee",
  stInvoiced: "Invoiced",
  stLinkSent: "Link sent",
  stPaid: "Paid",
  stPart: "Part paid",
  stOverdue: "Overdue",
  stCredited: "Credited",
  stRefunded: "Refunded",
  segAll: "All",
  total: "Total",
  none: "None",
  noRows: "No invoices match.",
  noPastDue: "Nothing is past due.",
  summaryOwed: "Owed in total",
  summaryPastDue: "Past due",
  summaryHeld: "Premium held",
  heldNote: "Premium held is money collected online while the insurer " +
    "reviews a health declaration with a yes. It becomes an invoice " +
    "when the insurer issues the policy. If the insurer declines, it is " +
    "refunded in full.",
  summaryCount: "Invoices",
  receiptsTitle: "Receipts from payment links",
  noReceipts: "No payment link has been paid yet.",
  // Invoice actions
  makeLink: "Make a payment link",
  linkMade: "Payment link made.",
  paidBy: "Pay by",
  payCard: "Card",
  payWallet: "Wallet",
  payInstalment: "Instalments",
  recordPaid: "Record payment on the link",
  receiptRaised: "Payment recorded. Receipt {no} raised.",
  planTitle: "Instalments",
  planOwn: "Plan set up in this demo",
  planNew: "Set up {n} instalments",
  instDue: "Due {date}",
  instPaid: "Paid",
  instOpen: "Open",
  linkFor: "Link for {what}",
  linkWhole: "the balance",
  linkInst: "instalment {n}",
  back: "Back to premiums",
  notFound: "This invoice is not in the premium book.",
  creditNotes: "Credit notes",
  creditNote: "Credit note {no}",
  openInvoice: "Open invoice {no}",
} as const;

declare module "../types" {
  interface EnCatalogParts { bkPrem: typeof bkPrem }
}
