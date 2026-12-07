import { hrefOf } from "../demo/route";

/** The words of the module (English; Arabic is parked by the owner). */
export const DEMO_LINE = "Demo: the commission comes from sample " +
  "insurer statements. Nothing is paid or sent from here.";

export const splitHref = (slot: string): string =>
  hrefOf("broker-commissions", "splits", slot);

export const W = {
  cardTitle: "Commission from October statements",
  cardLede: "The producers' and account handlers' shares of the " +
    "commission the insurers paid, worked out on the commission " +
    "splits. Adding them puts one Commission line on each person's " +
    "October pay.",
  people: "people",
  add: "Add to this pay run",
  undo: "Undo",
  addedBy: "Added to the October pay run by",
  why: "Why this figure",
  lines: "Their split lines",
  closed: "The October file is issued, so commission cannot be added " +
    "to this run.",
  notYours: "HR or the principal broker adds commission to the pay run.",
  fileNote: "The Demo salary file now carries each person's commission " +
    "on their own line, and its total moves by the same amount.",
  slipTitle: "Commission on this payslip",
  slipLede: "From the insurers' October statements, added to this " +
    "month's pay by HR. It is part of the gross pay and net pay shown " +
    "for the run.",
  slipNet: "Net pay with commission",
  perfTitle: "Producer performance",
  perfPeriod: "October 2026",
  perfFigure: "Premium written this month",
  perfInk: "Ink bars reached their month target.",
  perfChart: "Premium written this month, by producer and handler",
  colPerson: "Person",
  colMonth: "Premium this month",
  colTarget: "Against target",
  colYear: "Premium this year",
  colSold: "Sold",
  colKept: "Renewals kept",
  colEarned: "Commission earned",
  colPaid: "Commission paid",
  commission: "Commission",
  perfNote: "Demo: sample policies and sample targets. A producer is " +
    "counted on the policies they placed and an account handler on the " +
    "policies they service; premium is net of VAT.",
} as const;

export const peopleWord = (n: number): string =>
  `${n} ${n === 1 ? "person" : W.people}`;
