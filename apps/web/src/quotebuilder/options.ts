import type { Fils } from "@payroll/engine";
import { QuoteBuilderError } from "./errors";
import type { MedicalRating } from "./medical";
import type { MotorRating } from "./motor";
import type { AddOnCode } from "./rating-types";
import { sumFils } from "./types";

/** One add-on on an option: included, or chosen at a price. */
export interface OptionAddOn {
  code: AddOnCode;
  included: boolean;
  price: Fils;
}

/** One thing a producer may present: an insurer and a plan or cover. */
export interface QuoteOption {
  id: string;
  line: "motor" | "medical";
  insurerId: string;
  insurerName: string;
  /** "Comprehensive", "Third party" or the plan name. */
  product: string;
  /** Premium before add-ons and VAT. */
  premium: Fils;
  addOns: readonly OptionAddOn[];
  excess: Fils;
  /** Benefit lines (medical) shown in the comparison. */
  terms: readonly string[];
  /** Why the figure is what it is (explain drawer). */
  why: readonly string[];
}

/** Premium plus chosen add-ons, before VAT. */
export const optionNet = (o: QuoteOption): Fils =>
  sumFils([o.premium, ...o.addOns.map((a) => a.price)]);

function need(r: MotorRating | MedicalRating): void {
  if (!r.eligible) {
    throw new QuoteBuilderError("INELIGIBLE",
      `${r.insurerName} cannot quote this risk: ${r.reasons.join(" ")}`);
  }
}

/** Makes an option from a motor rating. The rating must be eligible. */
export function motorOption(id: string, r: MotorRating): QuoteOption {
  need(r);
  if (!r.eligible) throw new Error("unreachable");
  return { id, line: "motor", insurerId: r.insurerId,
    insurerName: r.insurerName,
    product: r.cover === "comprehensive" ? "Comprehensive" : "Third party",
    premium: r.premium,
    addOns: r.addOns.filter((a) => a.selected).map((a) => ({ code: a.code,
      included: a.status === "included", price: a.price })),
    excess: r.excess, terms: [], why: r.why };
}

/** Makes an option from a medical rating. The rating must be eligible. */
export function medicalOption(id: string, r: MedicalRating): QuoteOption {
  need(r);
  if (!r.eligible) throw new Error("unreachable");
  return { id, line: "medical", insurerId: r.insurerId,
    insurerName: r.insurerName, product: r.planName, premium: r.premium,
    addOns: [], excess: r.excess, terms: r.terms, why: r.why };
}
