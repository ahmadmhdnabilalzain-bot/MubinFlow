import type { Crumb } from "../ui/templates";

/** The words every page of the module carries (English; Arabic parked). */
export const DEMO_LINE = "Demo: premiums, insurers and the payment file " +
  "are sample data. Nothing is sent to a bank or an insurer.";

export const HOME_CRUMB: Crumb = { label: "Insurer accounts",
  href: "#/broker-insurers/overview" };

export const href = (...rest: string[]): string =>
  `#/broker-insurers/${rest.map(encodeURIComponent).join("/")}`;

export const MONTHS = ["January", "February", "March", "April", "May",
  "June", "July", "August", "September", "October", "November",
  "December"];

/** "2026-10" as "October 2026". */
export const monthWords = (m: string): string =>
  `${MONTHS[Number(m.slice(5, 7)) - 1] ?? m} ${m.slice(0, 4)}`;

export const W = {
  title: "Insurer accounts",
  lede: "Premium the broker collected for each insurer, and what is " +
    "still to remit. " + "The premium is remitted in full. The insurer " +
    "pays our commission on its statement.",
  fullNote: "The premium is remitted in full. The insurer pays our " +
    "commission on its statement.",
  insurer: "Insurer",
  collected: "Collected",
  ref: "Commission the insurer pays on its statement",
  refNote: "Reference only, with the 5% VAT on it. It is not deducted " +
    "from what is remitted.",
  statementsLink: "Insurer statements",
  statementsHref: "#/broker-commissions/statements",
  remitted: "Remitted",
  /** The simulated history, plainly: not in the ledger. */
  historyCol: "Remitted before October: Demo history, not in these books",
  inBooksCol: "Remitted in these books",
  inBooksNote: "Released remittances are journals in the ledger " +
    "(Dr 2010 premium payable, Cr 1010 bank). The history before " +
    "October is Demo history and is not in these books.",
  toRemit: "Still to remit",
  waiting: "Prepared, waiting for release",
  prepare: "Prepare a remittance",
  prepareBtn: "Prepare remittance (back office prepares, the principal " +
    "broker releases)",
  release: "Release (principal broker only)",
  takeBack: "Take back",
  takeBackRelease: "Take back the release",
  statement: "Statement of account",
  policies: "Policies",
  receipts: "Receipts and credit notes",
  remittances: "Remittances",
  whyNet: "Why this figure",
  noneToRemit: "Nothing is open to remit for this insurer.",
  creditNote: "Credit note",
  receipt: "Receipt",
  policyWord: "policy",
  noRemittance: "No remittance yet.",
  waitingRelease: "Waiting for release",
  about: "About",
  terms: "Commission terms",
  period: "Period",
  prepareNote: "receipt and credit lines. The back office prepares it; " +
    "the principal broker releases it.",
  lines: "Lines",
  paymentFile: "Payment file (Demo)",
  downloadFile: "Download the Demo file",
  journal: "Journal",
  postedWhenReleased: "Posted to the ledger when released.",
  postedOnRelease: "Posted to the ledger when the principal broker " +
    "releases.",
  print: "Print or save as PDF",
  date: "Date",
  policyCol: "Policy",
  reference: "Reference",
  earlier: "Remitted before October: Demo history, not in these books",
  balance: "Balance still to remit",
  remittedWord: "Remitted",
} as const;
