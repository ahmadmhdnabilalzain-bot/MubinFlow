import { ONLINE_QUOTE_SEEDS } from "@payroll/demo-data/broker/online-quotes";
import { BLANK_CAR } from "./samples";
import type { Journey } from "./types";

/**
 * The unfinished online quotes the demo starts with (fictional
 * visitors, packages/demo-data broker/online-quotes), as journey rows
 * for the staff list. Read-only: they are never written to the store,
 * so a real journey a presenter makes is numbered after them by the
 * store alone and nothing else (leads, tasks, counts) changes.
 */
export const SEEDED_JOURNEYS: readonly Journey[] =
  ONLINE_QUOTE_SEEDS.map((x) => ({
    id: x.id, link: "motor", leadId: null, campaignId: null,
    step: x.step, status: "saved" as const,
    about: { name: x.name, mobile: x.mobile, email: x.email,
      emirate: x.emirate },
    car: { ...BLANK_CAR, make: x.make, model: x.model,
      year: String(x.year), body: x.body, cylinders: String(x.cylinders),
      value: String(x.valueAed), dob: x.dob,
      yearsNoClaim: String(x.yearsNoClaim),
      plateEmirate: x.emirate },
    addOns: {}, choice: null, payMethod: null, startedOn: x.startedOn,
    savedOn: x.startedOn, paidOn: null, netFils: 0, vatFils: 0,
    totalFils: 0, insurerName: "", clientId: null, policyNo: null,
    receiptNo: null, invoiceNo: null, certificateNo: null,
    linkUrl: null }));
