/**
 * The words of "Assign to" and "New leads to assign" (broker edition,
 * OB1). English only for now (the Arabic is parked by the owner, as for
 * the other broker pages). Never the word "approved".
 */
export const W = {
  assignTo: "Assign to",
  producer: "Producer",
  handler: "Account handler",
  person: "Salesperson",
  keep: "No change",
  reason: "Reason",
  reasonHint: "A short reason, for example: covers Sharjah",
  assign: "Assign",
  queueTitle: "New leads to assign",
  queueLede: "Leads nobody owns yet, from the online quote journeys and " +
    "campaigns. Give each one to a salesperson, or share them out evenly.",
  queueNone: "No new leads are waiting.",
  share: "Share out evenly",
  shareNote: "Each lead goes to the next salesperson in turn, oldest " +
    "lead first.",
  givenTo: (name: string): string => `Given to ${name}.`,
  shared: (n: number): string =>
    n === 1 ? "1 lead shared out." : `${n} leads shared out.`,
  pickOne: "Pick a salesperson.",
  needReason: "Give a short reason.",
  heldBy: (names: string): string => `Now with ${names}.`,
  nobody: "Not given to anyone yet.",
  sourceOnline: "Online quote",
  quickReason: "New lead given out",
  teamTitle: "Brokerage sales team",
  teamLede: "Each salesperson sees only their own leads and clients. " +
    "The sales team manager and the principal broker see everything.",
  notInBook: "Not in your book",
  quoteNotInBook: "This quotation is in another salesperson's book. Ask " +
    "the sales team manager to reassign it.",
} as const;
