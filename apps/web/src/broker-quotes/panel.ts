import { fils } from "@payroll/engine";
import {
  medicalOption, motorOption, rateMedical, rateMotor,
  type AddOnCode, type MedicalPlan, type MedicalRating, type MedicalRisk,
  type MotorInsurerTable, type MotorRating, type MotorRisk, type QuoteOption,
} from "../quotebuilder";
import { allMedicalPlans, motorTables } from "./adapter";
import { brokerBook, MEDICAL_EXTRAS, MOTOR_EXTRAS } from "./source";
import type { BqTemplate } from "./state";

/**
 * The sample insurer panel: the data set's rating facts through the
 * adapter, rated by the builder's pure logic. "Demo: quotes come from
 * the sample insurer panel."
 */
export interface Panel {
  motor: MotorInsurerTable[];
  medical: MedicalPlan[];
}

const built = (() => {
  let cache: Panel | null = null;
  return (): Panel => {
    if (cache === null) {
      const b = brokerBook();
      cache = { motor: motorTables(b.rating, b.insurers, MOTOR_EXTRAS),
        medical: allMedicalPlans(b.rating, b.insurers, MEDICAL_EXTRAS) };
    }
    return cache;
  };
})();

export const panel = (): Panel => built();

export type Chosen = Readonly<Record<string, readonly AddOnCode[]>>;

export function motorResults(risk: MotorRisk, asOfYear: number,
  chosen: Chosen): MotorRating[] {
  return panel().motor.map((t) => rateMotor(risk, t,
    { asOfYear, addOns: chosen[t.insurerId] ?? [] }));
}

/** Plans for the risk's kind (individual or group), each rated. */
export function medicalResults(risk: MedicalRisk): MedicalRating[] {
  return panel().medical.filter((p) => p.segment === risk.kind)
    .map((p) => rateMedical(risk, p));
}

/** The option a template pick or a button makes (null if ineligible). */
export function optionFor(quoteId: string, risk: MotorRisk | MedicalRisk,
  pick: string, asOfYear: number): QuoteOption | null {
  if (risk.line === "motor") {
    const t = panel().motor.find((x) => x.insurerId === pick);
    if (t === undefined) return null;
    const r = rateMotor(risk, t, { asOfYear });
    return r.eligible ? motorOption(`${quoteId}-${pick}`, r) : null;
  }
  const id = risk.kind === "group" ? `${pick}-group` : pick;
  const p = panel().medical.find((x) => x.planId === id);
  if (p === undefined) return null;
  const r = rateMedical(risk, p);
  return r.eligible ? medicalOption(`${quoteId}-${id}`, r) : null;
}

const members = (...bands: MedicalRisk["members"][number]["ageBand"][]):
  MedicalRisk["members"] => bands.map((ageBand, i) => ({ ageBand,
  relation: i === 0 ? "self" : i === 1 ? "spouse" : "child" }));

/** The two templates every company starts with. */
export const BUILT_IN_TEMPLATES: readonly BqTemplate[] = [
  { id: "tpl-family-medical", name: "Family medical", line: "medical",
    builtIn: true, picks: ["plan-najma-enhanced", "plan-sadaf-enhanced",
      "plan-hayat-enhanced"],
    risk: { line: "medical", emirate: "dubai", kind: "individual",
      members: members("36-45", "36-45", "0-17", "0-17") } },
  { id: "tpl-sme-fleet-motor", name: "SME fleet motor", line: "motor",
    builtIn: true, picks: ["ins-najma", "ins-wahat", "ins-mizan"],
    risk: { line: "motor", vehicleClass: "van", valueFils: fils(8_500_000n),
      year: 2023, use: "business", driverAge: 38, yearsNoClaim: 3,
      cover: "comprehensive", emirate: "dubai" } },
];
