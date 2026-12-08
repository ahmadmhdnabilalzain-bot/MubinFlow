/** The words of the broker's aged receivables (English; Arabic parked). */
export const AW = {
  title: "Aged receivables",
  crumb: "Sales",
  figure: "Premium owed by clients",
  client: "Client",
  current: "Not yet due",
  d30: "1 to 30 days",
  d60: "31 to 60 days",
  d90: "61 to 90 days",
  over90: "Over 90 days",
  total: "Total",
  all: "All clients",
  period: "As at the Demo's date. Days past each invoice's due date.",
  note: "These are the premium invoices of the premium book: the same " +
    "rows as Premiums and Past due. The total is the book's " +
    "Outstanding on Cash flow by line.",
  pastDue: "Overdue now, as on the Past due list",
  pastDueCount: "invoices",
  pastDueLink: "Open the past due list",
  bridgeTitle: "From the premium book to account 1310",
  bridgeLede: "Account 1310 (trade receivables) holds more than the " +
    "premium owed, and credit notes already come off it.",
  outstanding: "Premium owed by clients (the aging total)",
  credits: "Less: credit notes for cancelled policies and deleted members",
  commission: "Plus: commission and VAT invoiced to insurers, not yet " +
    "paid (on the statements)",
  opening: "Plus: opening balance of the old sales ledger (two Demo " +
    "clients)",
  other: "Plus: anything else posted to 1310",
  ledger: "Account 1310 in the ledger",
  trial: "Open the trial balance",
  none: "No client owes any premium.",
  demo: "Demo: sample clients and sample invoices.",
} as const;
