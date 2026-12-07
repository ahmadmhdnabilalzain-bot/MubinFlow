import { hrefOf } from "../demo/route";
import { salaryFile } from "../tenant/say";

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
  linesCaption: "Split lines, read only",
  colPolicy: "Policy",
  colKind: "Kind",
  colShare: "Share",
  closed: "The October file is issued, so commission cannot be added " +
    "to this run.",
  notYours: "HR or the principal broker adds commission to the pay run.",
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
  inRun: "In the pay run",
  notInRun: "Not in a pay run",
  commission: "Commission",
  perfNote: "Demo: sample policies and sample targets. A producer is " +
    "counted on the policies they placed and an account handler on the " +
    "policies they service; premium is net of VAT.",
} as const;

/** Said once commission is in: the file follows the run (Demo). */
export function fileNote(): string {
  return `The Demo ${salaryFile()} now carries each person's commission ` +
    "on their own line, and its total moves by the same amount.";
}

/** Why Commission paid may read In the pay run (the file word per
 * company, through say.ts). */
export const paidNote = (): string => `Commission paid fills once the ` +
  `October ${salaryFile()} is marked paid; until then it reads ` +
  `${W.inRun}.`;

export const peopleWord = (n: number): string =>
  `${n} ${n === 1 ? "person" : W.people}`;
