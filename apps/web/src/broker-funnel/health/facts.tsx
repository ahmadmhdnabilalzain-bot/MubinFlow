import type { Fils } from "@payroll/engine";
import type { ReactNode } from "react";
import { formatMoney } from "../../i18n/format";
import { Money } from "../../ui/Money";
import {
  AREA_WORD, administratorOf, insurerName, networkOf, type Offer,
} from "./plans";
import { perMember } from "./pricing";
import { say } from "./words";

/** One labelled fact of a plan, for the card and the side-by-side. */
export interface Fact {
  key: string;
  label: string;
  value: ReactNode;
}

const aed = (f: Fils): string => formatMoney(f, "en");
const pct = (bp: number): string => bp === 0 ? say("plan.nonePct")
  : `${bp / 100}%`;

/** "1 clinic", "3 clinics". */
const count = (n: number, one: string, many: string): string =>
  `${n} ${n === 1 ? one : many}`;

/** The facts a buyer compares, in one fixed order. */
export function factRows(o: Offer): Fact[] {
  const p = o.plan;
  const n = networkOf(p);
  const copay = (b: number, cap: Fils): string =>
    cap > 0n ? `${pct(b)}, ${say("plan.medicineCap", { amount: aed(cap) })}`
      : pct(b);
  const money = (v: Fils): string => v === 0n ? say("plan.none")
    : say("plan.upTo", { amount: aed(v) });
  return [
    { key: "limit", label: say("plan.limit"),
      value: <Money value={p.annualLimitFils} size="sm" /> },
    { key: "network", label: say("plan.network"),
      value: `${n.name}: ${say("plan.networkCounts", {
        h: count(n.hospitals, "hospital", "hospitals"),
        c: count(n.clinics, "clinic", "clinics"),
        p: count(n.pharmacies, "pharmacy", "pharmacies") })}` },
    { key: "area", label: say("plan.area"), value: AREA_WORD[p.area] },
    { key: "consult", label: say("plan.consult"),
      value: pct(p.consultCopayBp) },
    { key: "medicine", label: say("plan.medicine"),
      value: copay(p.medicineCopayBp, p.medicineCap) },
    { key: "deductible", label: say("plan.deductible"),
      value: p.deductibleFils === 0n ? say("plan.none")
        : <Money value={p.deductibleFils} size="sm" /> },
    { key: "maternity", label: say("plan.maternity"),
      value: p.maternityLimitFils === null ? say("plan.none")
        : say("plan.maternityOn", { amount: aed(p.maternityLimitFils),
          n: p.waitingPeriods.maternityMonths }) },
    { key: "dental", label: say("plan.dental"),
      value: money(p.dentalLimitFils) },
    { key: "optical", label: say("plan.optical"),
      value: money(p.opticalLimitFils) },
    { key: "wellness", label: say("plan.wellness"),
      value: money(p.wellnessFils) },
    { key: "pre", label: say("plan.preexisting"),
      value: say("plan.preexistingOn",
        { n: p.waitingPeriods.preExistingMonths }) },
  ];
}

export const planTitle = (o: Offer): string => o.plan.name;

export const insurerLine = (o: Offer): string => {
  const admin = administratorOf(o.plan.insurerId);
  return admin === "" ? insurerName(o.plan.insurerId)
    : `${insurerName(o.plan.insurerId)}. ${say("plan.admin",
      { name: admin })}`;
};

export const perMemberText = (o: Offer): string =>
  say("plan.perMember", { amount: aed(perMember(o.price)) });
