import { fils, mulDiv, type Fils } from "@payroll/engine";
import { seededRng, type Rng } from "../rng";
import { addDays, diffDays } from "./dates";
import type {
  Channel, Endorsement, Instalment, InstalmentPlan, Payment,
  PaymentLink, PaymentMethod, Policy, PremiumInvoice,
} from "./types";
import { BROKER_TODAY, IN_FORCE } from "./types";
import { aed, pad, pickWeighted, SEED, vatOf } from "./util";

/**
 * Premium billing: one invoice per policy term, endorsement invoices,
 * payments, instalment plans and simulated payment links. Past due is
 * left to `pastDueByClient`; the stored status follows
 * BROKER-STATES.md (invoiced, link-sent, paid, part-paid, overdue,
 * credited).
 */

export interface PremiumBlock {
  invoices: PremiumInvoice[];
  payments: Payment[];
  instalmentPlans: InstalmentPlan[];
  paymentLinks: PaymentLink[];
}

const METHODS: readonly (readonly [PaymentMethod, number])[] =
  [["card", 40], ["wallet", 20], ["transfer", 40]];
const LINK_CHANNELS: readonly Channel[] = ["whatsapp", "sms", "email"];

const clampDay = (d: string): string => (d > BROKER_TODAY ? BROKER_TODAY : d);
// Today's stamps are held before the demo clock (BROKER_NOW, 10:00).
const stamp = (rng: Rng, d: string): string => {
  const day = clampDay(d);
  return `${day}T${pad(rng.int(8, day >= BROKER_TODAY ? 9 : 19), 2)}:${pad(
    rng.int(0, 59), 2)}`;
};

export function buildPremiums(policies: readonly Policy[],
  endorsements: readonly Endorsement[]): PremiumBlock {
  const rng = seededRng(SEED.premiums);
  const invoices: PremiumInvoice[] = [];
  const payments: Payment[] = [];
  const plans: InstalmentPlan[] = [];
  const links: PaymentLink[] = [];
  const inv = (p: Policy, kind: PremiumInvoice["kind"], issued: string,
    net: Fils, extra: Partial<PremiumInvoice> = {}): PremiumInvoice => {
    const vat = vatOf(net);
    const i: PremiumInvoice = { id: `inv-${pad(invoices.length + 1, 4)}`,
      invoiceNo: `INV-2026-${pad(invoices.length + 1, 5)}`,
      clientId: p.clientId, policyId: p.id, kind, issuedOn: issued,
      dueOn: addDays(issued, 30), netFils: net, vatFils: vat,
      totalFils: fils(net + vat), status: "invoiced", ...extra };
    invoices.push(i);
    return i;
  };
  const pay = (i: PremiumInvoice, amount: Fils, day: string,
    method: PaymentMethod, extra: Partial<Payment> = {}): Payment => {
    const x: Payment = { id: `pay-${pad(payments.length + 1, 4)}`,
      invoiceId: i.id, clientId: i.clientId, at: stamp(rng, day),
      amountFils: amount, method, ...extra };
    payments.push(x);
    return x;
  };
  const link = (i: PremiumInvoice, status: PaymentLink["status"],
    day: string): PaymentLink => {
    const l: PaymentLink = { id: `lnk-${pad(links.length + 1, 3)}`,
      invoiceId: i.id, clientId: i.clientId,
      url: `https://pay.demo.example/p/${pad(links.length + 1, 3)}${
        i.invoiceNo.slice(-5)}`, createdAt: stamp(rng, day),
      expiresOn: addDays(day, 14), sentVia: LINK_CHANNELS[
        rng.int(0, 2)]!, status };
    links.push(l);
    return l;
  };

  const terms = policies.filter((p) => !p.id.endsWith("-prev"));
  for (const p of terms) {
    const i = inv(p, "premium", p.issuedOn, p.premiumFils);
    const age = diffDays(p.issuedOn, BROKER_TODAY);
    const r = rng.int(1, 100);
    const mode = age <= 30 ? (r <= 50 ? "paid" : "open")
      : age <= 180 ? (r <= 35 ? "paid" : r <= 80 ? "open" : "plan")
        : (r <= 88 || age > 240 ? "paid" : "plan");
    if (p.status === "cancelled" || p.status === "lapsed"
      || p.kind === "medical_group") {
      const m = pickWeighted(rng, METHODS);
      pay(i, i.totalFils, addDays(i.issuedOn, rng.int(0, 12)), m);
      i.status = "paid";
      continue;
    }
    if (mode === "paid") {
      const m = pickWeighted(rng, METHODS);
      const day = addDays(i.issuedOn, rng.int(0, 12));
      const useLink = rng.int(1, 100) <= 18;
      const l = useLink ? link(i, "paid", i.issuedOn) : undefined;
      pay(i, i.totalFils, day, m, l ? { paymentLinkId: l.id } : {});
      i.status = "paid";
    } else if (mode === "open") {
      if (rng.int(1, 100) <= 55) {
        link(i, i.dueOn < BROKER_TODAY ? "expired" : "sent", i.issuedOn);
        i.status = "link-sent";
      }
    } else {
      const n = rng.int(0, 1) === 0 ? 4 : 6;
      const each = mulDiv(i.totalFils, 1n, BigInt(n), "DOWN");
      const planId = `ip-${pad(plans.length + 1, 3)}`;
      const insts: Instalment[] = [];
      // The first instalments are paid; a few plans have missed ones.
      const missing = rng.int(1, 100) <= 40 ? rng.int(1, 2) : 0;
      let paidTotal = 0n;
      for (let k = 0; k < n; k++) {
        const due = addDays(i.issuedOn, 30 * k);
        const amount = k === n - 1
          ? fils(i.totalFils - each * BigInt(n - 1)) : each;
        const dueNow = due <= BROKER_TODAY;
        const isMissed = dueNow && k >= 1 && k <= missing
          && diffDays(due, BROKER_TODAY) <= 90;
        if (dueNow && !isMissed) {
          const px = pay(i, amount, due, "instalment",
            { instalmentPlanId: planId });
          paidTotal += amount;
          insts.push({ n: k + 1, dueOn: due, amountFils: amount,
            paymentId: px.id });
        } else insts.push({ n: k + 1, dueOn: due, amountFils: amount });
      }
      plans.push({ id: planId, invoiceId: i.id, clientId: i.clientId,
        instalments: insts });
      i.status = paidTotal === 0n ? "invoiced"
        : paidTotal >= i.totalFils ? "paid" : "part-paid";
    }
  }

  // Endorsement invoices (credit notes for deletions); none until the
  // endorsement is invoiced or credited.
  for (const e of endorsements) {
    if (e.status !== "invoiced" && e.status !== "credited"
      && e.status !== "applied") continue;
    const p = policies.find((x) => x.id === e.policyId)!;
    const i = inv(p, "endorsement", e.requestedOn, e.proRataFils,
      { endorsementId: e.id });
    if (e.proRataFils < 0n) i.status = "credited";
    else if (e.status === "applied") {
      pay(i, i.totalFils, addDays(i.issuedOn, 4), "transfer");
      i.status = "paid";
    }
  }
  const feeFor = terms.filter((p) => p.kind === "medical_individual"
    && IN_FORCE.includes(p.status)).slice(0, 5);
  for (const p of feeFor) {
    const i = inv(p, "broker_fee", p.issuedOn, aed(100));
    pay(i, i.totalFils, addDays(p.issuedOn, 1), "card");
    i.status = "paid";
  }
  // A late invoice is overdue; what is paid so far stays on record.
  for (const i of invoices) {
    if (i.status !== "invoiced" && i.status !== "link-sent"
      && i.status !== "part-paid") continue;
    const plan = plans.find((x) => x.invoiceId === i.id);
    const late = plan
      ? plan.instalments.some((x) => !x.paymentId && x.dueOn < BROKER_TODAY)
      : i.dueOn < BROKER_TODAY;
    if (late) i.status = "overdue";
  }
  return { invoices, payments, instalmentPlans: plans, paymentLinks: links };
}
