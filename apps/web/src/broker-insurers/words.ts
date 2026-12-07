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
  lede: "Premium the broker collected for each insurer, the commission " +
    "it keeps, and what is still to remit.",
  insurer: "Insurer",
  collected: "Collected",
  kept: "Commission kept",
  keptNote: "Commission and the 5% VAT on it",
  net: "Net due",
  remitted: "Remitted",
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
  earlier: "Remitted in earlier months (Demo history)",
  balance: "Balance still to remit",
  remittedWord: "Remitted",
} as const;
